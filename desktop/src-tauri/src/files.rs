//! Writing files so that nothing can leave a broken one.

use std::{
    fs::{self, File},
    io::{self, Write},
    path::Path,
};

/// Replaces a file, or creates it, so that a crash at any moment leaves either the old
/// contents or the new. They go in a file beside it first, which then takes its place.
pub fn write_safely(path: &Path, contents: &str) -> io::Result<()> {
    if let Some(folder) = path.parent() {
        fs::create_dir_all(folder)?;
    }
    let mut partial = path.as_os_str().to_owned();
    partial.push(".partial");

    let mut file = File::create(&partial)?;
    file.write_all(contents.as_bytes())?;
    // Otherwise the new name could reach the disk before the contents do
    file.sync_all()?;
    fs::rename(&partial, path)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn replaces_a_file_and_leaves_nothing_beside_it() {
        let folder = tempfile::tempdir().unwrap();
        let path = folder.path().join("new folder/file.txt");

        for contents in ["first", "second"] {
            write_safely(&path, contents).unwrap();
            assert_eq!(fs::read_to_string(&path).unwrap(), contents);
        }
        assert_eq!(fs::read_dir(path.parent().unwrap()).unwrap().count(), 1);
    }
}
