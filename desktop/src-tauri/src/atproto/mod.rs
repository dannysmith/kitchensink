//! Signing in with an atproto account, and keeping the session. The app is a public
//! OAuth client: the user signs in through their browser, which comes back to a port
//! the app listens on. Rust holds the one session, so no two windows can refresh it at
//! once, and keeps it between launches. `docs/developer/atproto.md` has how, and why.

mod http;
mod loopback;
mod network;
mod profile;
mod store;
mod suggestions;

use std::{fmt::Display, future::Future, sync::Arc, time::Duration};

use atrium_common::store::Store;
use atrium_oauth::{AuthorizeOptions, CallbackOptions, CallbackParams};
use tauri::{App, AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;
use tauri_specta::Event;
use tokio::sync::{Mutex, oneshot};

use self::{
    http::Http,
    loopback::Loopback,
    network::Client,
    store::{Keep, Sessions},
};
use crate::{
    error::{AppError, ErrorKind},
    events::AccountChanged,
};
pub use profile::Account;
pub use suggestions::Suggestion;

/// How long the browser has to come back before a sign-in gives up
const SIGN_IN_TIME: Duration = Duration::from_secs(10 * 60);

/// How a sign-in opens the authorisation page.
pub enum Via {
    /// In the user's own browser
    Browser,
    /// Through the local PDS's helper, so a dev build signs itself in
    Helper,
}

/// Managed by Tauri, so every command can reach it.
pub struct Atproto {
    http: Http,
    sessions: Sessions,
    /// The one client that refreshes the session. A refresh token works once, so two
    /// clients refreshing would end it
    client: Arc<Client>,
    /// The signed-in account's profile, once it's been read
    account: Mutex<Option<Account>>,
    /// Stops the sign-in under way. Dropping it stops it too
    stop_signing_in: Mutex<Option<oneshot::Sender<()>>>,
}

impl Atproto {
    /// Picks up whoever was signed in when the app last ran.
    pub fn open(app: &App) -> Result<Self, AppError> {
        let keep = if cfg!(debug_assertions) {
            Keep::File(app.path().app_data_dir()?.join("atproto-session.json"))
        } else {
            Keep::Keychain {
                service: app.config().identifier.clone(),
            }
        };
        let http = Http::new();
        let sessions = Sessions::open(keep);
        let client = network::client(network::REDIRECT_URI, sessions.clone(), &http)?;
        Ok(Self {
            http,
            sessions,
            client: Arc::new(client),
            account: Mutex::default(),
            stop_signing_in: Mutex::default(),
        })
    }

    /// Who's signed in, if anyone. If their profile can't be read, as when the
    /// machine's offline, there's only their DID.
    pub async fn account(&self) -> Option<Account> {
        let session = self.sessions.session().await?;
        let did = session.token_set.sub.as_str();
        let mut account = self.account.lock().await;
        if let Some(known) = account.as_ref().filter(|known| known.did == did) {
            return Some(known.clone());
        }
        match profile::read(&self.http, &session.token_set.aud, did).await {
            Ok(read) => Some(account.insert(read).clone()),
            Err(error) => {
                log::warn!("{did}'s profile couldn't be read: {error}");
                Some(Account {
                    did: did.into(),
                    handle: None,
                    display_name: None,
                    avatar: None,
                })
            }
        }
    }

    /// Accounts to suggest as a handle is typed. They're only a help, so when none can
    /// be found, as when the machine's offline, there are none.
    pub async fn suggest(&self, typed: &str) -> Vec<Suggestion> {
        suggestions::suggest(&self.http, typed)
            .await
            .unwrap_or_else(|error| {
                log::warn!("No accounts could be suggested: {error}");
                Vec::new()
            })
    }

    /// Signs in as the account with this handle. It finishes when the browser comes
    /// back, or quietly if the sign-in is stopped or another one starts.
    pub async fn sign_in(&self, app: &AppHandle, typed: &str, via: Via) -> Result<(), AppError> {
        let handle = network::handle_from(typed)?;
        let loopback = Loopback::bind().await?;
        let redirect_uri = loopback.redirect_uri.clone();
        let client = Arc::new(network::client(
            &redirect_uri,
            self.sessions.clone(),
            &self.http,
        )?);

        let options = AuthorizeOptions {
            redirect_uri: Some(redirect_uri.clone()),
            scopes: network::scopes(),
            ..Default::default()
        };
        let page = {
            let (client, handle) = (Arc::clone(&client), handle.clone());
            spawned(async move { client.authorize(handle.as_str(), options).await }).await
        }
        .map_err(|error| could_not_sign_in(handle.as_str(), error))?;

        let (stop, stopped) = oneshot::channel();
        *self.stop_signing_in.lock().await = Some(stop);
        let helped = async {
            match via {
                Via::Browser => {
                    app.opener().open_url(&page, None::<&str>)?;
                    std::future::pending().await
                }
                Via::Helper => ask_helper(&self.http, &page, handle.as_str()).await,
            }
        };
        let query = tokio::select! {
            query = loopback.redirect() => query?,
            Err(error) = helped => return Err(error),
            _ = stopped => return Ok(()),
            () = tokio::time::sleep(SIGN_IN_TIME) => {
                return Err(invalid("Signing in took too long, so it stopped. Try again"));
            }
        };
        self.stop_signing_in.lock().await.take();

        if let Some(error) = query.get("error") {
            let why = query.get("error_description").unwrap_or(error);
            return Err(invalid(format!("Kitchen Sink isn't signed in: {why}")));
        }
        let params = CallbackParams {
            code: query.get("code").cloned().unwrap_or_default(),
            state: query.get("state").cloned(),
            iss: query.get("iss").cloned(),
        };
        // Writes the session to the store, where the app's own client finds it
        spawned(async move {
            let options = CallbackOptions {
                redirect_uri: Some(redirect_uri),
            };
            client.callback(params, options).await.map(|_| ())
        })
        .await
        .map_err(|error| could_not_sign_in(handle.as_str(), error))?;

        self.account.lock().await.take();
        if let Via::Browser = via {
            crate::main_window::bring_back(app);
        }
        AccountChanged.emit(app)?;
        Ok(())
    }

    /// Stops the sign-in under way, if there is one.
    pub async fn stop_signing_in(&self) {
        if let Some(stop) = self.stop_signing_in.lock().await.take() {
            let _ = stop.send(());
        }
    }

    /// Ends the session, on the server too when it can be reached.
    pub async fn sign_out(&self, app: &AppHandle) -> Result<(), AppError> {
        let Some(did) = self.sessions.did().await else {
            return Ok(());
        };
        let client = Arc::clone(&self.client);
        match spawned(async move { client.revoke(&did).await }).await {
            // atrium expects 204, but the reference PDS answers 200, as RFC 7009 says. Its
            // error type isn't public, so this is the only way to tell
            Err(error) if error == "http status: 200 OK" => {}
            Err(error) => log::warn!("The server wasn't told about the sign-out: {error}"),
            Ok(()) => {}
        }
        // Revoking forgets it too, unless it failed first
        self.sessions.clear().await.map_err(|error| AppError {
            kind: ErrorKind::Unexpected,
            message: format!("The sign-in couldn't be forgotten: {error}"),
        })?;
        self.account.lock().await.take();
        AccountChanged.emit(app)?;
        Ok(())
    }
}

/// Signs a dev build in to the local PDS's throwaway account, unless one is signed in.
#[cfg(debug_assertions)]
pub fn sign_in_dev_build(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let atproto = app.state::<Atproto>();
        if atproto.sessions.did().await.is_some() {
            return;
        }
        let account = network::local::ACCOUNT;
        if let Err(error) = atproto.sign_in(&app, account, Via::Helper).await {
            log::warn!(
                "The dev build couldn't sign in to the local PDS as {account}: {}. Is it \
                 running? `bun run local-pds` starts it",
                error.message
            );
        }
    });
}

/// Runs atrium's work as a task of its own, so nothing can stop it part-way. One that's
/// dropped mid-lookup leaves later lookups of that server waiting forever
/// (atrium-rs/atrium#359).
async fn spawned<T: Send + 'static>(
    work: impl Future<Output = atrium_oauth::Result<T>> + Send + 'static,
) -> Result<T, String> {
    match tauri::async_runtime::spawn(work).await {
        Ok(done) => done.map_err(|error| error.to_string()),
        Err(error) => Err(error.to_string()),
    }
}

/// Has the local PDS's helper do the browser's part. It answers once the app has had
/// its redirect.
async fn ask_helper(http: &Http, page: &str, handle: &str) -> Result<(), AppError> {
    let asked = http
        .0
        .post(format!("{}/sign-in", network::local::HELPER))
        .body(serde_json::json!({ "url": page, "handle": handle }).to_string())
        .send()
        .await;
    match asked {
        Ok(answer) if answer.status().is_success() => Ok(()),
        Ok(answer) => Err(network_error(format!(
            "The local PDS couldn't sign in: {}",
            answer.text().await.unwrap_or_default()
        ))),
        Err(error) => Err(network_error(format!(
            "The local PDS's helper didn't answer: {error}"
        ))),
    }
}

fn could_not_sign_in(handle: &str, error: impl Display) -> AppError {
    network_error(format!("Couldn't sign in as {handle}: {error}"))
}

fn network_error(message: String) -> AppError {
    AppError {
        kind: ErrorKind::Network,
        message,
    }
}

fn invalid(message: impl Into<String>) -> AppError {
    AppError {
        kind: ErrorKind::Invalid,
        message: message.into(),
    }
}
