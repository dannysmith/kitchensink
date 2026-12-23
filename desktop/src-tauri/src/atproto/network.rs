//! Where the app signs in, and as what. A release build is a public native client of
//! the real network, described by a file on the website. A dev build signs in to the
//! local PDS only, as atproto's development client, so it never touches a real account.

use std::sync::Arc;

use atrium_api::types::string::{Did, Handle};
use atrium_common::resolver::Resolver;
use atrium_identity::{
    did::{CommonDidResolver, CommonDidResolverConfig},
    handle::{
        AppViewHandleResolver, AppViewHandleResolverConfig, AtprotoHandleResolver,
        AtprotoHandleResolverConfig, DnsTxtResolver,
    },
};
use atrium_oauth::{
    AtprotoClientMetadata, AuthMethod, GrantType, KnownScope, OAuthClient, OAuthClientConfig,
    OAuthResolverConfig, Scope, store::state::MemoryStateStore,
};
use hickory_resolver::proto::rr::RData;

use super::{
    http::{BoxError, Http},
    store::Sessions,
};
use crate::{
    dishes::record::SPACE_SCOPE,
    error::{AppError, ErrorKind},
};

/// What a release build is. The file is `website/public/oauth/desktop.json`
pub const CLIENT_ID: &str = "https://kitchensink.danny.is/oauth/desktop.json";

/// Where the browser comes back to. It has no port, so the server accepts any
pub const REDIRECT_URI: &str = "http://127.0.0.1/oauth/callback";

/// Bluesky's AppView, which suggests accounts as a handle is typed. A PDS only knows its
/// own accounts, and this knows every one with a Bluesky profile
pub const ACCOUNT_SEARCH: &str = "https://public.api.bsky.app";

/// The local PDS, which a dev build signs in to. See `docs/developer/local-pds.md`
pub mod local {
    pub const PDS: &str = "http://localhost:2583";
    pub const PLC: &str = "http://localhost:2582";
    /// Does the browser's part of a sign-in, for a dev build that signs itself in, and
    /// stands in for Bluesky's AppView by suggesting the local accounts
    pub const HELPER: &str = "http://localhost:2584";
    /// The throwaway account a dev build signs in to
    pub const ACCOUNT: &str = "alice.test";
}

/// Where accounts are suggested from. A dev build asks the local PDS's helper, so what's
/// typed into it never leaves the machine.
pub fn account_search() -> &'static str {
    if cfg!(debug_assertions) {
        local::HELPER
    } else {
        ACCOUNT_SEARCH
    }
}

/// What the app asks to be allowed to do: the user's own space of dishes
pub fn scopes() -> Vec<Scope> {
    vec![
        Scope::Known(KnownScope::Atproto),
        Scope::Unknown(SPACE_SCOPE.into()),
    ]
}

/// The client's id. A dev build's is atproto's development client, which describes
/// itself in its own query, so nothing has to be hosted.
fn client_id() -> String {
    if cfg!(debug_assertions) {
        let mut id = reqwest::Url::parse("http://localhost").expect("it's a URL");
        id.query_pairs_mut()
            .append_pair("redirect_uri", REDIRECT_URI)
            .append_pair("scope", &format!("atproto {SPACE_SCOPE}"));
        // The URL type would add a slash after the host, which the id doesn't have
        id.as_str().replacen("localhost/?", "localhost?", 1)
    } else {
        CLIENT_ID.into()
    }
}

pub type Client = OAuthClient<MemoryStateStore, Sessions, CommonDidResolver<Http>, Handles, Http>;

/// A client that sends the browser back to `redirect_uri`. The app keeps one, with the
/// portless redirect, to own the session and refresh it. Each sign-in makes another,
/// with its own port, which writes the session to the same store.
pub fn client(redirect_uri: &str, sessions: Sessions, http: &Http) -> Result<Client, AppError> {
    let shared = Arc::new(http.clone());
    let metadata = AtprotoClientMetadata {
        client_id: client_id(),
        client_uri: None,
        redirect_uris: vec![redirect_uri.into()],
        token_endpoint_auth_method: AuthMethod::None,
        grant_types: vec![GrantType::AuthorizationCode, GrantType::RefreshToken],
        scopes: scopes(),
        jwks_uri: None,
        token_endpoint_auth_signing_alg: None,
    };
    OAuthClient::new(OAuthClientConfig {
        client_metadata: metadata,
        keys: None,
        state_store: MemoryStateStore::default(),
        session_store: sessions,
        resolver: OAuthResolverConfig {
            did_resolver: CommonDidResolver::new(CommonDidResolverConfig {
                plc_directory_url: if cfg!(debug_assertions) {
                    local::PLC.into()
                } else {
                    "https://plc.directory".into()
                },
                http_client: Arc::clone(&shared),
            }),
            handle_resolver: Handles::new(shared)?,
            authorization_server_metadata: Default::default(),
            protected_resource_metadata: Default::default(),
        },
        http_client: http.clone(),
    })
    .map_err(|error| AppError {
        kind: ErrorKind::Unexpected,
        message: format!("The sign-in client couldn't be made: {error}"),
    })
}

/// What can be typed in to sign in: a handle, with or without its `@`. A dev build
/// only takes the local PDS's, which end in `.test`, and never a server's address,
/// which would let it sign in anywhere.
pub fn handle_from(typed: &str) -> Result<Handle, AppError> {
    let typed = typed.trim().trim_start_matches('@').to_lowercase();
    let invalid = |message: String| AppError {
        kind: ErrorKind::Invalid,
        message,
    };
    if cfg!(debug_assertions) && !typed.ends_with(".test") {
        return Err(invalid(format!(
            "A dev build only signs in to the local PDS, as {}",
            local::ACCOUNT
        )));
    }
    typed
        .parse()
        .map_err(|_| invalid(format!("{typed} isn't a handle, such as you.bsky.social")))
}

/// Finds an account's DID from its handle. On the real network that's through DNS, or
/// the handle's own website. The local PDS's `.test` handles have neither, so a dev
/// build asks the PDS.
pub enum Handles {
    Network(Box<AtprotoHandleResolver<SystemDns, Http>>),
    LocalPds(AppViewHandleResolver<Http>),
}

impl Handles {
    fn new(http: Arc<Http>) -> Result<Self, AppError> {
        if cfg!(debug_assertions) {
            Ok(Self::LocalPds(AppViewHandleResolver::new(
                AppViewHandleResolverConfig {
                    service_url: local::PDS.into(),
                    http_client: http,
                },
            )))
        } else {
            Ok(Self::Network(Box::new(AtprotoHandleResolver::new(
                AtprotoHandleResolverConfig {
                    dns_txt_resolver: SystemDns::new()?,
                    http_client: http,
                },
            ))))
        }
    }
}

impl Resolver for Handles {
    type Input = Handle;
    type Output = Did;
    type Error = atrium_identity::Error;

    async fn resolve(&self, handle: &Handle) -> Result<Did, Self::Error> {
        match self {
            Self::Network(resolver) => resolver.resolve(handle).await,
            Self::LocalPds(resolver) => resolver.resolve(handle).await,
        }
    }
}

/// DNS lookups through the system's own settings.
pub struct SystemDns(hickory_resolver::TokioResolver);

impl SystemDns {
    fn new() -> Result<Self, AppError> {
        let builder =
            hickory_resolver::TokioResolver::builder_tokio().map_err(|error| AppError {
                kind: ErrorKind::Unexpected,
                message: format!("The system's DNS settings couldn't be read: {error}"),
            })?;
        let resolver = builder.build().map_err(|error| AppError {
            kind: ErrorKind::Unexpected,
            message: format!("The DNS resolver couldn't be made: {error}"),
        })?;
        Ok(Self(resolver))
    }
}

impl DnsTxtResolver for SystemDns {
    async fn resolve(&self, query: &str) -> Result<Vec<String>, BoxError> {
        let lookup = self.0.txt_lookup(query).await?;
        Ok(lookup
            .answers()
            .iter()
            .filter_map(|record| match &record.data {
                RData::TXT(txt) => Some(txt.to_string()),
                _ => None,
            })
            .collect())
    }
}

#[cfg(test)]
mod tests {
    use std::{fs, path::Path};

    use serde_json::{Value, json};

    use super::*;

    #[test]
    fn the_website_describes_the_release_build() {
        let path =
            Path::new(env!("CARGO_MANIFEST_DIR")).join("../../website/public/oauth/desktop.json");
        let file: Value = serde_json::from_str(&fs::read_to_string(path).unwrap()).unwrap();
        assert_eq!(
            file,
            json!({
                "client_id": CLIENT_ID,
                "client_name": "Kitchen Sink for desktop",
                "client_uri": "https://kitchensink.danny.is",
                "application_type": "native",
                "grant_types": ["authorization_code", "refresh_token"],
                "response_types": ["code"],
                "redirect_uris": [REDIRECT_URI],
                "scope": format!("atproto {SPACE_SCOPE}"),
                "token_endpoint_auth_method": "none",
                "dpop_bound_access_tokens": true,
            })
        );
    }

    #[test]
    fn a_dev_build_is_the_development_client() {
        assert_eq!(
            client_id(),
            "http://localhost?redirect_uri=http%3A%2F%2F127.0.0.1%2Foauth%2Fcallback\
             &scope=atproto+space%3Ais.danny.kitchensink.sink%3Fmanage%3Dcreate"
        );
    }

    #[test]
    fn a_dev_build_only_takes_the_local_pds_handles() {
        assert_eq!(handle_from(" @Alice.Test ").unwrap().as_str(), "alice.test");
        for typed in ["danny.is", "https://bsky.social", "alice", ""] {
            let error = handle_from(typed).unwrap_err();
            assert!(matches!(error.kind, ErrorKind::Invalid), "{typed}");
        }
    }
}
