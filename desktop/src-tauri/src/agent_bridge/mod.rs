//! Lets coding agents see and drive the running dev app. Debug builds only.
//!
//! It's an HTTP server on 127.0.0.1. Its port and a token are written to
//! `agent-bridge.local` in the checkout the app was built from, and every request has
//! to send the token, which keeps out web pages open in a browser.
//! `bun run app` (`scripts/app/`) is the client.
//!
//! The endpoints know nothing about the app: they run JavaScript in a window, take a
//! picture of it, and size, theme and navigate it. Everything else is JavaScript, in
//! `src/lib/agent-bridge/`.

mod snapshot;

use std::{
    fs,
    path::{Path, PathBuf},
    process,
    sync::mpsc,
    thread,
    time::{Duration, Instant},
};

use serde::Deserialize;
use serde_json::{Value, json};
use tauri::{AppHandle, LogicalSize, Manager, Theme, WebviewWindow};
use tiny_http::{Header, Method, Request, Response, Server};
use uuid::Uuid;

/// Any free port is used if this one's taken
const PREFERRED_PORT: u16 = 1622;
const TOKEN_HEADER: &str = "x-agent-bridge-token";

type Result<T> = std::result::Result<T, String>;

/// Starts the bridge on a thread of its own.
pub fn start(app: &AppHandle) {
    match listen() {
        Ok((server, token)) => {
            let app = app.clone();
            thread::spawn(move || {
                for request in server.incoming_requests() {
                    answer(&app, &token, request);
                }
            });
        }
        Err(error) => log::error!("The agent bridge couldn't start: {error}"),
    }
}

/// Removes the file that says where the bridge is.
pub fn stop() {
    let _ = fs::remove_file(info_path());
}

fn info_path() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../agent-bridge.local")
}

fn listen() -> Result<(Server, String)> {
    let server = Server::http(("127.0.0.1", PREFERRED_PORT))
        .or_else(|_| Server::http(("127.0.0.1", 0)))
        .map_err(to_string)?;
    let port = server.server_addr().to_ip().ok_or("no address")?.port();
    let token = Uuid::new_v4().to_string();

    let info = json!({ "port": port, "token": token, "pid": process::id() });
    fs::write(info_path(), info.to_string()).map_err(to_string)?;
    log::info!("The agent bridge is on port {port}");
    Ok((server, token))
}

fn answer(app: &AppHandle, token: &str, mut request: Request) {
    let authorised = request
        .headers()
        .iter()
        .any(|header| header.field.equiv(TOKEN_HEADER) && header.value.as_str() == token);

    let (status, reply) = if authorised {
        let mut body = String::new();
        let _ = request.as_reader().read_to_string(&mut body);
        match route(app, request.method(), request.url(), &body) {
            Ok(value) => (200, json!({ "ok": true, "value": value })),
            Err(error) => (200, json!({ "ok": false, "error": error })),
        }
    } else {
        (401, json!({ "ok": false, "error": "wrong token" }))
    };

    let json = Header::from_bytes("content-type", "application/json").expect("a valid header");
    let response = Response::from_string(reply.to_string())
        .with_status_code(status)
        .with_header(json);
    let _ = request.respond(response);
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct EvalRequest {
    window: String,
    js: String,
    timeout_ms: u64,
}

#[derive(Deserialize)]
struct SnapshotRequest {
    window: String,
    path: PathBuf,
}

/// Each field that's there is done, in this order
#[derive(Deserialize)]
struct WindowRequest {
    window: String,
    /// Width and height, in points
    size: Option<(f64, f64)>,
    /// `light`, `dark` or `system`
    theme: Option<String>,
    /// A path on the dev server, such as `/styleguide.html`
    url: Option<String>,
    #[serde(default)]
    reload: bool,
}

fn route(app: &AppHandle, method: &Method, url: &str, body: &str) -> Result<Value> {
    match (method, url) {
        (Method::Get, "/app") => {
            let package = app.package_info();
            Ok(json!({
                "name": package.name,
                "version": package.version.to_string(),
                "pid": process::id(),
            }))
        }
        (Method::Get, "/windows") => app.webview_windows().values().map(describe).collect(),
        (Method::Post, "/eval") => {
            let request: EvalRequest = parse(body)?;
            eval(
                &find_window(app, &request.window)?,
                &request.js,
                Duration::from_millis(request.timeout_ms),
            )
        }
        (Method::Post, "/snapshot") => {
            let request: SnapshotRequest = parse(body)?;
            let window = find_window(app, &request.window)?;
            let (width, height) = snapshot::capture(&window, &request.path)?;
            Ok(json!({ "width": width, "height": height }))
        }
        (Method::Post, "/window") => {
            let request: WindowRequest = parse(body)?;
            let window = find_window(app, &request.window)?;
            change(&window, request)?;
            describe(&window)
        }
        _ => Err(format!("there's no {method} {url}")),
    }
}

fn parse<T: for<'de> Deserialize<'de>>(body: &str) -> Result<T> {
    serde_json::from_str(body).map_err(|error| format!("bad request: {error}"))
}

fn find_window(app: &AppHandle, label: &str) -> Result<WebviewWindow> {
    app.get_webview_window(label).ok_or_else(|| {
        let labels: Vec<_> = app.webview_windows().into_keys().collect();
        format!(
            "there's no \"{label}\" window. There is: {}",
            labels.join(", ")
        )
    })
}

fn describe(window: &WebviewWindow) -> Result<Value> {
    let scale = window.scale_factor().map_err(to_string)?;
    let size = window.inner_size().map_err(to_string)?;
    let size = size.to_logical::<f64>(scale);
    Ok(json!({
        "label": window.label(),
        "title": window.title().map_err(to_string)?,
        "width": size.width,
        "height": size.height,
        "scale": scale,
        "theme": window.theme().map_err(to_string)?.to_string(),
        "visible": window.is_visible().map_err(to_string)?,
        "focused": window.is_focused().map_err(to_string)?,
    }))
}

fn change(window: &WebviewWindow, request: WindowRequest) -> Result<()> {
    if let Some((width, height)) = request.size {
        window
            .set_size(LogicalSize::new(width, height))
            .map_err(to_string)?;
    }
    if let Some(theme) = request.theme {
        let theme = match theme.as_str() {
            "light" => Some(Theme::Light),
            "dark" => Some(Theme::Dark),
            "system" => None,
            other => return Err(format!("\"{other}\" isn't a theme")),
        };
        window.set_theme(theme).map_err(to_string)?;
    }
    if let Some(path) = request.url {
        let url = window.url().map_err(to_string)?;
        let url = url.join(&path).map_err(to_string)?;
        window.navigate(url).map_err(to_string)?;
    }
    if request.reload {
        window.reload().map_err(to_string)?;
    }
    Ok(())
}

/// Runs `js` as the body of an async function in the window, and gives back what it
/// returns. Tauri's `eval_with_callback` can't wait for a promise, so the outcome is
/// left on the page and asked for until it's there.
fn eval(window: &WebviewWindow, js: &str, timeout: Duration) -> Result<Value> {
    let id = Uuid::new_v4();
    let start = format!(
        r#"(() => {{
  const results = (window.__agentBridgeResults ??= {{}})
  const settle = result => {{ results["{id}"] = {{ done: true, ...result }} }}
  results["{id}"] = {{ done: false }}
  ;(async () => {{
{js}
  }})().then(
    value => {{
      try {{
        settle({{ ok: true, value: JSON.parse(JSON.stringify(value ?? null)) }})
      }} catch (error) {{
        settle({{ ok: false, error: `the result isn't JSON: ${{error}}` }})
      }}
    }},
    error => settle({{ ok: false, error: error instanceof Error ? error.message : String(error) }})
  )
}})()"#
    );
    window.eval(start).map_err(to_string)?;

    let ask = format!(
        r#"(() => {{
  const result = window.__agentBridgeResults?.["{id}"] ?? null
  if (result?.done) delete window.__agentBridgeResults["{id}"]
  return result
}})()"#
    );
    let deadline = Instant::now() + timeout;
    loop {
        let result = eval_now(window, &ask)?;
        if result.is_null() {
            return Err("the page reloaded, or the JavaScript doesn't parse".into());
        }
        if result["done"] == true {
            return match result["ok"] == true {
                true => Ok(result["value"].clone()),
                false => Err(result["error"].as_str().unwrap_or("unknown").into()),
            };
        }
        if Instant::now() > deadline {
            return Err(format!("no answer after {}ms", timeout.as_millis()));
        }
        thread::sleep(Duration::from_millis(10));
    }
}

/// The value of an expression that doesn't have to be waited for.
fn eval_now(window: &WebviewWindow, js: &str) -> Result<Value> {
    let (sender, receiver) = mpsc::channel();
    window
        .eval_with_callback(js, move |json| {
            let _ = sender.send(json);
        })
        .map_err(to_string)?;
    let json = receiver
        .recv_timeout(Duration::from_secs(5))
        .map_err(|_| "the window didn't answer")?;
    if json.is_empty() {
        return Ok(Value::Null);
    }
    serde_json::from_str(&json).map_err(to_string)
}

fn to_string(error: impl std::fmt::Display) -> String {
    error.to_string()
}
