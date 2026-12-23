//! Accounts to suggest as a handle is typed into the sign-in form, with their name and
//! picture, as most atproto apps do. They're asked of Bluesky's AppView with
//! `app.bsky.actor.searchActorsTypeahead`, which needs no sign-in. So what's typed goes
//! to Bluesky before anyone has signed in. Signing in doesn't need it.

use serde::{Deserialize, Serialize};
use specta::Type;

use super::{
    http::{BoxError, Http, xrpc_url},
    network,
};

/// How many to suggest
const LIMIT: &str = "5";

/// What the AppView calls an account whose handle doesn't point back to it. It can't
/// be signed in with
const INVALID_HANDLE: &str = "handle.invalid";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Suggestion {
    pub did: String,
    pub handle: String,
    /// The name on its profile, if it has one
    pub display_name: Option<String>,
    /// A link to its picture, on Bluesky's servers
    pub avatar: Option<String>,
}

/// The accounts whose handle or name starts with what's been typed, with or without
/// its `@`.
pub async fn suggest(http: &Http, typed: &str) -> Result<Vec<Suggestion>, BoxError> {
    let typed = typed.trim().trim_start_matches('@');
    if typed.is_empty() {
        return Ok(Vec::new());
    }
    let url = xrpc_url(
        network::account_search(),
        "app.bsky.actor.searchActorsTypeahead",
        &[("q", typed), ("limit", LIMIT)],
    );
    let found: Found = http
        .0
        .get(url)
        .send()
        .await?
        .error_for_status()?
        .json()
        .await?;
    Ok(found.into_suggestions())
}

/// The AppView's answer. Each actor has more than this, which isn't read
#[derive(Deserialize)]
struct Found {
    actors: Vec<Suggestion>,
}

impl Found {
    fn into_suggestions(self) -> Vec<Suggestion> {
        self.actors
            .into_iter()
            .filter(|actor| actor.handle != INVALID_HANDLE)
            .map(|actor| Suggestion {
                display_name: actor.display_name.filter(|name| !name.trim().is_empty()),
                ..actor
            })
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn reads_the_accounts_as_bluesky_gives_them() {
        let found: Found = serde_json::from_value(json!({
            "actors": [
                {
                    "did": "did:plc:z72i7hdynmk6r22z27h6tvur",
                    "handle": "bsky.app",
                    "displayName": "Bluesky",
                    "avatar": "https://cdn.bsky.app/img/avatar/plain/did:plc:z72i7hdynmk6r22z27h6tvur/bafkrei",
                    "associated": { "chat": { "allowIncoming": "none" } },
                    "labels": [],
                    "createdAt": "2023-04-12T04:53:57.057Z"
                },
                { "did": "did:plc:noprofile", "handle": "no-profile.bsky.social", "displayName": " " },
                { "did": "did:plc:broken", "handle": "handle.invalid" }
            ]
        }))
        .unwrap();

        assert_eq!(
            found.into_suggestions(),
            [
                Suggestion {
                    did: "did:plc:z72i7hdynmk6r22z27h6tvur".into(),
                    handle: "bsky.app".into(),
                    display_name: Some("Bluesky".into()),
                    avatar: Some(
                        "https://cdn.bsky.app/img/avatar/plain/did:plc:z72i7hdynmk6r22z27h6tvur/bafkrei"
                            .into()
                    ),
                },
                Suggestion {
                    did: "did:plc:noprofile".into(),
                    handle: "no-profile.bsky.social".into(),
                    display_name: None,
                    avatar: None,
                },
            ]
        );
    }
}
