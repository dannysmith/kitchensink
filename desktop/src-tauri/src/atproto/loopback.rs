//! Where the browser comes back to when the user has signed in: a port on 127.0.0.1,
//! listened on only while a sign-in is under way. The client's metadata registers
//! `http://127.0.0.1/oauth/callback` with no port, so the server accepts any.

use std::{collections::HashMap, io};

use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::{TcpListener, TcpStream},
};

const PATH: &str = "/oauth/callback";

pub struct Loopback {
    listener: TcpListener,
    /// Where the browser is sent back to, with this sign-in's port
    pub redirect_uri: String,
}

impl Loopback {
    /// Listens on a free port, on the loopback address only.
    pub async fn bind() -> io::Result<Self> {
        let listener = TcpListener::bind("127.0.0.1:0").await?;
        let port = listener.local_addr()?.port();
        Ok(Self {
            listener,
            redirect_uri: format!("http://127.0.0.1:{port}{PATH}"),
        })
    }

    /// Waits for the browser to come back, tells it whether that worked, and returns
    /// what the server sent with it. Anything else that knocks is turned away.
    pub async fn redirect(self) -> io::Result<HashMap<String, String>> {
        loop {
            let (mut stream, _) = self.listener.accept().await?;
            let Some(query) = read_redirect(&mut stream).await? else {
                respond(&mut stream, "404 Not Found", "Not found").await?;
                continue;
            };
            let page = match query.get("error") {
                None => page("You're signed in", "You can close this tab."),
                Some(error) => {
                    let why = query.get("error_description").unwrap_or(error);
                    page("Kitchen Sink isn't signed in", why)
                }
            };
            respond(&mut stream, "200 OK", &page).await?;
            return Ok(query);
        }
    }
}

/// The query of a request for the callback, or `None` for any other request.
async fn read_redirect(stream: &mut TcpStream) -> io::Result<Option<HashMap<String, String>>> {
    // The request line is all that's needed, and a redirect's fits in this
    let mut buffer = vec![0; 8192];
    let read = stream.read(&mut buffer).await?;
    let request = String::from_utf8_lossy(&buffer[..read]);
    Ok(query_of(request.lines().next().unwrap_or_default()))
}

fn query_of(request_line: &str) -> Option<HashMap<String, String>> {
    let target = request_line.strip_prefix("GET ")?.split(' ').next()?;
    let (path, query) = target.split_once('?').unwrap_or((target, ""));
    (path == PATH).then(|| {
        reqwest::Url::parse(&format!("http://127.0.0.1/?{query}"))
            .map(|url| url.query_pairs().into_owned().collect())
            .unwrap_or_default()
    })
}

async fn respond(stream: &mut TcpStream, status: &str, body: &str) -> io::Result<()> {
    let response = format!(
        "HTTP/1.1 {status}\r\ncontent-type: text/html; charset=utf-8\r\n\
         content-length: {}\r\nconnection: close\r\n\r\n{body}",
        body.len()
    );
    stream.write_all(response.as_bytes()).await?;
    stream.shutdown().await
}

fn page(title: &str, text: &str) -> String {
    format!(
        "<!doctype html><meta charset=utf-8><title>Kitchen Sink</title>\
         <style>body{{font:16px system-ui;margin:20vh auto;max-width:28rem;\
         padding:0 1rem;color-scheme:light dark}}</style>\
         <h1>{}</h1><p>{}</p>",
        escape(title),
        escape(text)
    )
}

fn escape(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_query_of_the_callback_only() {
        let query =
            query_of("GET /oauth/callback?code=c%2B1&state=s&iss=http%3A%2F%2Fpds HTTP/1.1");
        assert_eq!(
            query,
            Some(HashMap::from([
                ("code".into(), "c+1".into()),
                ("state".into(), "s".into()),
                ("iss".into(), "http://pds".into()),
            ]))
        );
        for other in [
            "GET /favicon.ico HTTP/1.1",
            "POST /oauth/callback?code=c HTTP/1.1",
            "GET /oauth/callbackx?code=c HTTP/1.1",
            "",
        ] {
            assert_eq!(query_of(other), None, "{other}");
        }
    }

    #[tokio::test]
    async fn answers_the_browser_and_returns_what_it_brought() {
        let loopback = Loopback::bind().await.unwrap();
        let callback = loopback.redirect_uri.clone();
        assert!(callback.starts_with("http://127.0.0.1:"), "{callback}");
        let waiting = tokio::spawn(loopback.redirect());

        let client = super::super::http::Http::new().0;
        let stray = client.get(callback.replace(PATH, "/favicon.ico")).send();
        assert_eq!(stray.await.unwrap().status(), 404);
        let page = client
            .get(format!(
                "{callback}?error=access_denied&error_description=No%20%3Cthanks%3E"
            ))
            .send()
            .await
            .unwrap()
            .text()
            .await
            .unwrap();
        assert!(page.contains("<p>No &lt;thanks&gt;</p>"), "{page}");

        let query = waiting.await.unwrap().unwrap();
        assert_eq!(
            query.get("error").map(String::as_str),
            Some("access_denied")
        );
    }
}
