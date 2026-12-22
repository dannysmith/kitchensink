//! The commands the front end calls, with a file for each area. Each one is a thin
//! wrapper over a plain function, which is what the tests call. List a new one in
//! `bindings.rs`.

pub mod account;
pub mod app;
#[cfg(debug_assertions)]
pub mod debug;
pub mod dishes;
pub mod quick_pane;
pub mod settings;
