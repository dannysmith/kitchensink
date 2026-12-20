//! The commands the front end can call, and the TypeScript that types them, which is
//! generated into `src/lib/bindings.ts` and committed.

use tauri_specta::{Builder, collect_commands};

use crate::{commands, error::AppError};

/// Every command, typed. One that fails rejects its promise with an `AppError`.
pub fn builder() -> Builder<tauri::Wry> {
    Builder::new()
        // Promises don't say what they reject with, so no command mentions it
        .typ::<AppError>()
        .commands(collect_commands![
            commands::app::get_app_version,
            commands::app::open_log_folder,
            #[cfg(debug_assertions)]
            commands::debug::debug_fail,
            #[cfg(debug_assertions)]
            commands::debug::debug_panic,
        ])
}

/// Writes the TypeScript. The dev app does it as it starts.
#[cfg(debug_assertions)]
pub fn export() {
    export_to(&path());
}

#[cfg(debug_assertions)]
fn path() -> std::path::PathBuf {
    std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../src/lib/bindings.ts")
}

#[cfg(debug_assertions)]
fn export_to(path: &std::path::Path) {
    builder()
        .mocks()
        .export(specta_typescript::Typescript::default(), path)
        .expect("the bindings couldn't be written");
}

#[cfg(test)]
mod tests {
    use std::fs;

    /// `bun run bindings`, which writes them without starting the app
    #[test]
    #[ignore = "writes to src/lib/bindings.ts"]
    fn export() {
        super::export();
    }

    #[test]
    fn committed_bindings_match_the_rust() {
        let dir = tempfile::tempdir().unwrap();
        let fresh = dir.path().join("bindings.ts");
        super::export_to(&fresh);

        // Not assert_eq!, which would print both files whole
        assert!(
            fs::read_to_string(fresh).unwrap() == fs::read_to_string(super::path()).unwrap(),
            "src/lib/bindings.ts is out of date. Run `bun run bindings` and commit it"
        );
    }
}
