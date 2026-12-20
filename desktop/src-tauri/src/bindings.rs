//! The commands the front end can call, and the TypeScript that types them, which is
//! generated into `src/lib/bindings.ts` and committed.

use tauri_specta::{Builder, collect_commands};

use crate::commands;

/// Every command, typed. A command that fails rejects its promise, as Tauri's own do.
pub fn builder() -> Builder<tauri::Wry> {
    Builder::new().commands(collect_commands![commands::app::get_app_version])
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
