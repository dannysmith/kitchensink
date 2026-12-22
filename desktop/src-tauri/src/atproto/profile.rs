//! The signed-in account as the user sees it: its handle, name and picture. They're
//! public, so they're read from the account's PDS as anyone could read them.

use base64::{Engine, engine::general_purpose::STANDARD};
use serde::{Deserialize, Serialize};
use specta::Type;

use super::http::{BoxError, Http};

#[derive(Debug, Clone, PartialEq, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub did: String,
    /// Unknown when the profile couldn't be read
    pub handle: Option<String>,
    /// The name on its profile, if it has one
    pub display_name: Option<String>,
    /// Its picture, as a data URL, which the page can show without fetching anything
    pub avatar: Option<String>,
}

/// Reads an account's handle and profile from its PDS.
pub async fn read(http: &Http, pds: &str, did: &str) -> Result<Account, BoxError> {
    let repo: Repo = get(http, pds, "com.atproto.repo.describeRepo", &[("repo", did)])
        .await?
        .ok_or("The account isn't on its PDS")?;
    let profile: Option<ProfileRecord> = get(
        http,
        pds,
        "com.atproto.repo.getRecord",
        &[
            ("repo", did),
            ("collection", "app.bsky.actor.profile"),
            ("rkey", "self"),
        ],
    )
    .await?;
    let profile = profile.map(|record| record.value).unwrap_or_default();

    let avatar = match profile.avatar {
        Some(blob) => {
            let url = xrpc_url(
                pds,
                "com.atproto.sync.getBlob",
                &[("did", did), ("cid", &blob.cid.link)],
            );
            let bytes = http
                .0
                .get(url)
                .send()
                .await?
                .error_for_status()?
                .bytes()
                .await?;
            Some(data_url(&blob.mime_type, &bytes))
        }
        None => None,
    };
    Ok(Account {
        did: did.into(),
        handle: Some(repo.handle),
        display_name: profile.display_name.filter(|name| !name.trim().is_empty()),
        avatar,
    })
}

/// A GET from the PDS, or `None` if it hasn't got what was asked for.
async fn get<T: for<'de> Deserialize<'de>>(
    http: &Http,
    pds: &str,
    method: &str,
    params: &[(&str, &str)],
) -> Result<Option<T>, BoxError> {
    let response = http.0.get(xrpc_url(pds, method, params)).send().await?;
    // A PDS answers 400, with a name such as RecordNotFound, for what it hasn't got
    if response.status() == reqwest::StatusCode::BAD_REQUEST {
        return Ok(None);
    }
    Ok(Some(response.error_for_status()?.json().await?))
}

fn xrpc_url(pds: &str, method: &str, params: &[(&str, &str)]) -> reqwest::Url {
    let mut url = reqwest::Url::parse(pds)
        .and_then(|pds| pds.join(&format!("/xrpc/{method}")))
        .expect("a PDS's URL can take a path");
    url.query_pairs_mut().extend_pairs(params);
    url
}

fn data_url(mime_type: &str, bytes: &[u8]) -> String {
    format!("data:{mime_type};base64,{}", STANDARD.encode(bytes))
}

#[derive(Deserialize)]
struct Repo {
    handle: String,
}

#[derive(Deserialize)]
struct ProfileRecord {
    value: Profile,
}

/// The parts of `app.bsky.actor.profile` the app shows. Every field is optional
#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct Profile {
    display_name: Option<String>,
    avatar: Option<Blob>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Blob {
    #[serde(rename = "ref")]
    cid: Link,
    mime_type: String,
}

#[derive(Deserialize)]
struct Link {
    #[serde(rename = "$link")]
    link: String,
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use super::*;

    #[test]
    fn reads_a_profile_as_a_pds_gives_it() {
        let record: ProfileRecord = serde_json::from_value(json!({
            "uri": "at://did:plc:abc/app.bsky.actor.profile/self",
            "value": {
                "$type": "app.bsky.actor.profile",
                "displayName": "Alice",
                "avatar": {
                    "$type": "blob",
                    "ref": { "$link": "bafkreiabc" },
                    "mimeType": "image/jpeg",
                    "size": 1234
                }
            }
        }))
        .unwrap();
        let avatar = record.value.avatar.unwrap();
        assert_eq!(record.value.display_name.as_deref(), Some("Alice"));
        assert_eq!(
            (avatar.cid.link.as_str(), avatar.mime_type.as_str()),
            ("bafkreiabc", "image/jpeg")
        );

        let empty: ProfileRecord = serde_json::from_value(json!({ "value": {} })).unwrap();
        assert_eq!(
            (empty.value.display_name, empty.value.avatar.is_none()),
            (None, true)
        );
    }

    #[test]
    fn hands_a_picture_to_the_page_as_a_data_url() {
        assert_eq!(data_url("image/png", b"png"), "data:image/png;base64,cG5n");
    }

    #[test]
    fn asks_the_pds_for_a_method_with_its_params() {
        let url = xrpc_url(
            "http://localhost:2583",
            "com.atproto.repo.describeRepo",
            &[("repo", "did:plc:a b")],
        );
        assert_eq!(
            url.as_str(),
            "http://localhost:2583/xrpc/com.atproto.repo.describeRepo?repo=did%3Aplc%3Aa+b"
        );
    }
}
