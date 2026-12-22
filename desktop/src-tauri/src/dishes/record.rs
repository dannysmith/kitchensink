//! A dish as it's kept on the PDS, in the shape its lexicon gives it:
//! `lexicons/is/danny/kitchensink/dish.json`, at the top of the repo.
//!
//! The PDS doesn't check records in a space, and any app the user lets into the space
//! can write to it. So every dish read from one is checked here, and one that fails is
//! skipped. The test dishes in `fixtures/dish/` hold this check to the same answers as
//! every other product's.

use std::sync::LazyLock;

use chrono::DateTime;
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use unicode_segmentation::UnicodeSegmentation;

/// The dish lexicon's NSID, which is also the collection that dishes are kept in.
pub const COLLECTION: &str = "is.danny.kitchensink.dish";

/// The type of space that holds dishes. Each account has one, whose key is `self`.
pub const SPACE_TYPE: &str = "is.danny.kitchensink.sink";

/// What the app asks to be allowed: everything in the user's own space of dishes, and
/// making it when it's missing. The space type is published, so the server knows what
/// that covers, and the consent screen shows its title
pub const SPACE_SCOPE: &str = "space:is.danny.kitchensink.sink?manage=create";

// The lexicon's limits. A test checks that they match it.
const TEXT_MAX_BYTES: usize = 10_000;
const TEXT_MAX_GRAPHEMES: usize = 1_000;
const VIA_MAX_BYTES: usize = 64;

/// A dish record. Fields it doesn't know are ignored, as the lexicon spec asks.
/// serde writes its `$type`, but doesn't check it when reading: `from_value` does.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(
    tag = "$type",
    rename = "is.danny.kitchensink.dish",
    rename_all = "camelCase"
)]
pub struct DishRecord {
    pub text: String,
    /// A lexicon datetime, kept as it was written, so it's written back the same
    pub created_at: String,
    /// Absent means it hasn't been ticked off
    #[serde(default)]
    pub done: bool,
    /// Which product it came from. Any string, so products added later can say so
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub via: Option<String>,
}

impl DishRecord {
    /// Reads a dish from a record's value, or says why it isn't one.
    pub fn from_value(value: Value) -> Result<Self, String> {
        if value["$type"] != COLLECTION {
            return Err(format!("Its $type isn't {COLLECTION}"));
        }
        let dish: Self = serde_json::from_value(value).map_err(|error| error.to_string())?;
        dish.check()?;
        Ok(dish)
    }

    /// What the lexicon asks of a dish that serde doesn't check.
    fn check(&self) -> Result<(), String> {
        if self.text.len() > TEXT_MAX_BYTES {
            return Err(format!("Its text is over {TEXT_MAX_BYTES} bytes"));
        }
        if self.text.graphemes(true).count() > TEXT_MAX_GRAPHEMES {
            return Err(format!("Its text is over {TEXT_MAX_GRAPHEMES} characters"));
        }
        if !is_datetime(&self.created_at) {
            return Err(format!("{:?} isn't a lexicon datetime", self.created_at));
        }
        if let Some(via) = &self.via
            && via.len() > VIA_MAX_BYTES
        {
            return Err(format!("Its via is over {VIA_MAX_BYTES} bytes"));
        }
        Ok(())
    }
}

/// Whether some text is a datetime as lexicons define one: valid under both RFC 3339
/// and ISO 8601, with a time zone. It follows `ParseDatetime` in Bluesky's Go library.
/// atrium's `Datetime` refuses time zones such as `-10:00`, so it isn't used here.
fn is_datetime(text: &str) -> bool {
    static SYNTAX: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(
            r"^[0-9]{4}-[01][0-9]-[0-3][0-9]T[0-2][0-9]:[0-6][0-9]:[0-6][0-9](\.[0-9]{1,20})?(Z|[+-][0-2][0-9]:[0-5][0-9])$",
        )
        .unwrap()
    });
    text.len() <= 64
        && SYNTAX.is_match(text)
        && !text.ends_with("-00:00")
        && DateTime::parse_from_rfc3339(text).is_ok()
}

#[cfg(test)]
mod tests {
    use std::{
        fs,
        path::{Path, PathBuf},
    };

    use serde_json::json;

    use super::*;

    /// The top of the repo, where the lexicons and the test dishes are
    fn repo() -> PathBuf {
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
    }

    fn read(path: &Path) -> Value {
        serde_json::from_str(&fs::read_to_string(path).unwrap()).unwrap()
    }

    /// The test dishes in `fixtures/dish/valid` or `fixtures/dish/invalid`, by file name
    fn test_dishes(folder: &str) -> Vec<(String, Value)> {
        let dir = repo().join("fixtures/dish").join(folder);
        let dishes: Vec<_> = fs::read_dir(dir)
            .unwrap()
            .map(|entry| {
                let path = entry.unwrap().path();
                let name = path.file_name().unwrap().to_string_lossy().into();
                (name, read(&path))
            })
            .collect();
        assert!(!dishes.is_empty());
        dishes
    }

    #[test]
    fn accepts_every_valid_test_dish() {
        let refused: Vec<_> = test_dishes("valid")
            .into_iter()
            .filter_map(|(name, value)| {
                let why = DishRecord::from_value(value).err()?;
                Some(format!("{name}: {why}"))
            })
            .collect();
        assert!(refused.is_empty(), "Refused:\n{}", refused.join("\n"));
    }

    #[test]
    fn refuses_every_invalid_test_dish() {
        let accepted: Vec<_> = test_dishes("invalid")
            .into_iter()
            .filter(|(_, value)| DishRecord::from_value(value.clone()).is_ok())
            .map(|(name, _)| name)
            .collect();
        assert!(accepted.is_empty(), "Accepted: {accepted:?}");
    }

    #[test]
    fn writes_a_dish_back_as_it_read_it() {
        let value = read(&repo().join("fixtures/dish/valid/full.json"));
        let dish = DishRecord::from_value(value.clone()).unwrap();
        assert_eq!(serde_json::to_value(&dish).unwrap(), value);
    }

    #[test]
    fn matches_the_lexicons() {
        let lexicons = repo().join("lexicons/is/danny/kitchensink");

        let dish = read(&lexicons.join("dish.json"));
        assert_eq!(dish["id"], COLLECTION);
        let record = &dish["defs"]["main"]["record"];
        assert_eq!(record["required"], json!(["text", "createdAt"]));
        let properties = &record["properties"];
        assert_eq!(properties["text"]["maxLength"], TEXT_MAX_BYTES);
        assert_eq!(properties["text"]["maxGraphemes"], TEXT_MAX_GRAPHEMES);
        assert_eq!(properties["via"]["maxLength"], VIA_MAX_BYTES);

        let sink = read(&lexicons.join("sink.json"));
        assert_eq!(sink["id"], SPACE_TYPE);
        assert_eq!(SPACE_SCOPE, format!("space:{SPACE_TYPE}?manage=create"));
        assert_eq!(sink["defs"]["main"]["collections"], json!([COLLECTION]));
    }
}
