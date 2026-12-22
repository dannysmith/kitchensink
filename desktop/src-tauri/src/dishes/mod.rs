//! The example: a list of dishes, kept in memory, so it's empty each time the app starts.

use std::{
    sync::Mutex,
    time::{SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::error::{AppError, ErrorKind};

#[cfg_attr(
    not(test),
    expect(dead_code, reason = "Dishes aren't read from the PDS yet")
)]
pub mod record;

/// A line of text that's been dropped into the sink
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Dish {
    pub id: String,
    pub text: String,
    /// In seconds since 1970
    pub created_at: u32,
    pub done: bool,
    /// Which product it was dropped in from
    pub via: String,
}

#[derive(Default)]
pub struct Sink(Mutex<Contents>);

#[derive(Default)]
struct Contents {
    /// The newest first
    dishes: Vec<Dish>,
    /// How many there have ever been, for the next one's id
    count: u32,
}

impl Sink {
    pub fn list(&self) -> Vec<Dish> {
        self.0.lock().unwrap().dishes.clone()
    }

    pub fn add(&self, text: &str) -> Result<Dish, AppError> {
        let text = text.trim();
        if text.is_empty() {
            return Err(invalid("A dish needs some text"));
        }
        let mut contents = self.0.lock().unwrap();
        contents.count += 1;
        let dish = Dish {
            id: contents.count.to_string(),
            text: text.into(),
            created_at: now(),
            done: false,
            via: "desktop".into(),
        };
        contents.dishes.insert(0, dish.clone());
        Ok(dish)
    }

    pub fn set_done(&self, id: &str, done: bool) -> Result<(), AppError> {
        let mut contents = self.0.lock().unwrap();
        let dish = contents.dishes.iter_mut().find(|dish| dish.id == id);
        dish.ok_or_else(gone)?.done = done;
        Ok(())
    }

    pub fn delete(&self, id: &str) -> Result<(), AppError> {
        let mut contents = self.0.lock().unwrap();
        let index = contents.dishes.iter().position(|dish| dish.id == id);
        contents.dishes.remove(index.ok_or_else(gone)?);
        Ok(())
    }

    /// Empties the sink, and puts back the same few dishes each time.
    #[cfg(debug_assertions)]
    pub fn seed(&self) -> Result<(), AppError> {
        *self.0.lock().unwrap() = Contents::default();
        for text in [
            "Ring the plumber",
            "The blue mug",
            "A line long enough that it has to be cut short wherever there isn't much room for it",
            "Two dinner plates",
            "Baking tray",
        ] {
            self.add(text)?;
        }
        self.set_done("2", true)?;
        self.set_done("5", true)
    }
}

fn now() -> u32 {
    let since = SystemTime::now().duration_since(UNIX_EPOCH);
    // Which is big enough until 2106
    since
        .unwrap_or_default()
        .as_secs()
        .try_into()
        .unwrap_or(u32::MAX)
}

fn invalid(message: &str) -> AppError {
    AppError {
        kind: ErrorKind::Invalid,
        message: message.into(),
    }
}

fn gone() -> AppError {
    invalid("That dish isn't in the sink any more")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_what_is_dropped_in_until_it_is_deleted() {
        let sink = Sink::default();
        let plate = sink.add("  Plate ").unwrap();
        let mug = sink.add("Mug").unwrap();
        assert_eq!(plate.text, "Plate");
        assert_eq!(sink.list(), [mug.clone(), plate.clone()]);

        sink.set_done(&plate.id, true).unwrap();
        sink.delete(&mug.id).unwrap();
        assert_eq!(
            sink.list(),
            [Dish {
                done: true,
                ..plate
            }]
        );
    }

    #[test]
    fn refuses_what_it_cannot_do() {
        let sink = Sink::default();
        assert!(sink.add("   ").is_err());
        assert!(sink.set_done("1", true).is_err());
        assert!(sink.delete("1").is_err());
    }
}
