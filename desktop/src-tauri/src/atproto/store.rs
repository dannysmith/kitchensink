//! Where the signed-in session is kept: in memory while the app runs, and between
//! launches in the system's keychain, or in a file in a dev build. It holds the DPoP key
//! and the tokens.
//!
//! A refresh token works once. So a new session is written down before atrium uses it,
//! and writes go one at a time, so an older one can't land after a newer one.

use std::{fmt, fs, io, path::PathBuf, sync::Arc};

use atrium_api::types::string::Did;
use atrium_common::store::Store;
use atrium_oauth::store::session::{Session, SessionStore};
use tokio::sync::Mutex;

/// Where a session is kept between launches.
#[derive(Clone)]
pub enum Keep {
    /// The keychain on macOS, the Credential Manager on Windows, the Secret Service on
    /// Linux. A secret is limited to 2,560 bytes on Windows: a session is about half that
    Keychain { service: String },
    /// A dev build's. The keychain would ask for a password after every rebuild, and a
    /// dev build only signs in to the throwaway account on the local PDS
    File(PathBuf),
}

const KEYCHAIN_ACCOUNT: &str = "atproto session";

impl Keep {
    fn read(&self) -> Result<Option<String>, StoreError> {
        match self {
            Keep::Keychain { service } => {
                match keyring::Entry::new(service, KEYCHAIN_ACCOUNT)?.get_secret() {
                    Err(keyring::Error::NoEntry) => Ok(None),
                    found => Ok(Some(String::from_utf8(found?).map_err(|error| {
                        StoreError(format!("The saved sign-in isn't text: {error}"))
                    })?)),
                }
            }
            Keep::File(path) => match fs::read_to_string(path) {
                Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
                found => Ok(Some(found?)),
            },
        }
    }

    fn write(&self, json: &str) -> Result<(), StoreError> {
        match self {
            Keep::Keychain { service } => {
                // As bytes: a password is stored as UTF-16 on Windows, which doubles it
                keyring::Entry::new(service, KEYCHAIN_ACCOUNT)?.set_secret(json.as_bytes())?;
            }
            Keep::File(path) => crate::files::write_safely(path, json)?,
        }
        Ok(())
    }

    fn delete(&self) -> Result<(), StoreError> {
        match self {
            Keep::Keychain { service } => {
                match keyring::Entry::new(service, KEYCHAIN_ACCOUNT)?.delete_credential() {
                    Err(keyring::Error::NoEntry) => {}
                    deleted => deleted?,
                }
            }
            Keep::File(path) => match fs::remove_file(path) {
                Err(error) if error.kind() == io::ErrorKind::NotFound => {}
                removed => removed?,
            },
        }
        Ok(())
    }
}

/// The one signed-in session. Cheap to clone: every clone is the same store, which is
/// how a sign-in's own client hands its session to the app's.
#[derive(Clone)]
pub struct Sessions {
    keep: Keep,
    kept: Arc<Mutex<Option<Kept>>>,
}

#[derive(Clone)]
struct Kept {
    did: Did,
    session: Session,
    /// As written, so a write that changes nothing can be skipped
    json: String,
}

impl Sessions {
    /// Reads whatever was kept. One that can't be read is forgotten: it's signed out.
    pub fn open(keep: Keep) -> Self {
        let kept = match keep.read().and_then(|json| json.map(parse).transpose()) {
            Ok(kept) => kept,
            Err(error) => {
                log::warn!("The saved sign-in couldn't be read, so it's signed out: {error}");
                None
            }
        };
        Self {
            keep,
            kept: Arc::new(Mutex::new(kept)),
        }
    }

    /// Who's signed in, if anyone.
    pub async fn did(&self) -> Option<Did> {
        self.kept.lock().await.as_ref().map(|kept| kept.did.clone())
    }

    /// The signed-in session, if anyone is.
    pub async fn session(&self) -> Option<Session> {
        self.kept
            .lock()
            .await
            .as_ref()
            .map(|kept| kept.session.clone())
    }

    /// Runs a write to the keychain or the disk where it can block.
    async fn blocking<T: Send + 'static>(
        &self,
        work: impl FnOnce(Keep) -> Result<T, StoreError> + Send + 'static,
    ) -> Result<T, StoreError> {
        let keep = self.keep.clone();
        tokio::task::spawn_blocking(move || work(keep))
            .await
            .map_err(|error| StoreError(error.to_string()))?
    }
}

fn parse(json: String) -> Result<Kept, StoreError> {
    let session: Session = serde_json::from_str(&json)?;
    Ok(Kept {
        did: session.token_set.sub.clone(),
        session,
        json,
    })
}

impl Store<Did, Session> for Sessions {
    type Error = StoreError;

    async fn get(&self, did: &Did) -> Result<Option<Session>, StoreError> {
        let kept = self.kept.lock().await;
        Ok(kept
            .as_ref()
            .filter(|kept| &kept.did == did)
            .map(|kept| kept.session.clone()))
    }

    async fn set(&self, did: Did, session: Session) -> Result<(), StoreError> {
        // Held while writing, so writes go one at a time
        let mut kept = self.kept.lock().await;
        let json = serde_json::to_string(&session)?;
        if kept.as_ref().is_some_and(|kept| kept.json == json) {
            return Ok(());
        }
        let written = json.clone();
        self.blocking(move |keep| keep.write(&written)).await?;
        *kept = Some(Kept { did, session, json });
        Ok(())
    }

    async fn del(&self, did: &Did) -> Result<(), StoreError> {
        let mut kept = self.kept.lock().await;
        if kept.as_ref().is_some_and(|kept| &kept.did == did) {
            self.blocking(|keep| keep.delete()).await?;
            *kept = None;
        }
        Ok(())
    }

    async fn clear(&self) -> Result<(), StoreError> {
        let mut kept = self.kept.lock().await;
        self.blocking(|keep| keep.delete()).await?;
        *kept = None;
        Ok(())
    }
}

impl SessionStore for Sessions {}

#[derive(Debug)]
pub struct StoreError(String);

impl fmt::Display for StoreError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::error::Error for StoreError {}

impl From<io::Error> for StoreError {
    fn from(error: io::Error) -> Self {
        Self(error.to_string())
    }
}

impl From<keyring::Error> for StoreError {
    fn from(error: keyring::Error) -> Self {
        Self(error.to_string())
    }
}

impl From<serde_json::Error> for StoreError {
    fn from(error: serde_json::Error) -> Self {
        Self(format!("The saved sign-in isn't readable: {error}"))
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    /// A session as atrium keeps one. Its key's numbers are placeholders
    fn session(refresh_token: &str) -> Session {
        let zeros = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
        serde_json::from_value(json!({
            "dpop_key": { "kty": "EC", "crv": "P-256", "x": zeros, "y": zeros, "d": zeros },
            "token_set": {
                "iss": "http://localhost:2583",
                "sub": "did:plc:alice",
                "aud": "http://localhost:2583",
                "scope": "atproto",
                "refresh_token": refresh_token,
                "access_token": "access",
                "token_type": "DPoP",
                "expires_at": "2026-12-22T12:00:00.000Z"
            }
        }))
        .unwrap()
    }

    fn alice() -> Did {
        "did:plc:alice".parse().unwrap()
    }

    #[tokio::test]
    async fn keeps_the_session_between_launches() {
        let dir = tempfile::tempdir().unwrap();
        let keep = Keep::File(dir.path().join("session.json"));

        let sessions = Sessions::open(keep.clone());
        assert_eq!(sessions.did().await, None);
        sessions.set(alice(), session("first")).await.unwrap();
        sessions.set(alice(), session("second")).await.unwrap();

        let relaunched = Sessions::open(keep);
        assert_eq!(relaunched.did().await, Some(alice()));
        assert_eq!(
            relaunched.get(&alice()).await.unwrap(),
            Some(session("second"))
        );
    }

    #[tokio::test]
    async fn forgets_the_session_when_it_ends() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("session.json");
        let sessions = Sessions::open(Keep::File(file.clone()));
        sessions.set(alice(), session("first")).await.unwrap();

        sessions.del(&alice()).await.unwrap();
        assert!(!file.exists());
        assert_eq!(Sessions::open(Keep::File(file)).did().await, None);
    }

    #[tokio::test]
    async fn signs_out_when_the_saved_session_is_unreadable() {
        let dir = tempfile::tempdir().unwrap();
        let file = dir.path().join("session.json");
        fs::write(&file, "not a session").unwrap();
        assert_eq!(Sessions::open(Keep::File(file)).did().await, None);
    }
}
