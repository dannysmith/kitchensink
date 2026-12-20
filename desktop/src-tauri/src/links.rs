//! Keeps links from taking the app's place in its window, by opening them in the browser.

use tauri::{AppHandle, Manager, Url, WebviewWindowBuilder, Wry, webview::NewWindowResponse};
use tauri_plugin_opener::OpenerExt;

/// Has a window open links in the browser, and never in itself. Every window's made with it.
pub fn keep_in_app<'a, M: Manager<Wry>>(
    builder: WebviewWindowBuilder<'a, Wry, M>,
    app: &AppHandle,
) -> WebviewWindowBuilder<'a, Wry, M> {
    let (navigating, opening) = (app.clone(), app.clone());
    builder
        .on_navigation(move |url| follow(&navigating, url))
        .on_new_window(move |url, _| {
            open_outside(&opening, &url);
            NewWindowResponse::Deny
        })
}

/// Whether a window may go to an address. If it isn't the app's, opens it outside.
fn follow(app: &AppHandle, url: &Url) -> bool {
    let dev_url = app.config().build.dev_url.as_ref();
    let own = is_own(url, dev_url.filter(|_| tauri::is_dev()));
    if !own {
        open_outside(app, url);
    }
    own
}

/// Opens an address in whichever app it's for, if it's a kind that's safe to.
pub fn open_outside(app: &AppHandle, url: &Url) {
    if !matches!(url.scheme(), "http" | "https" | "mailto" | "tel") {
        log::warn!("Didn't open a link to {url}");
        return;
    }
    if let Err(error) = app.opener().open_url(url.as_str(), None::<&str>) {
        log::error!("Couldn't open {url}: {error}");
    }
}

/// Whether an address is one of the app's own pages.
fn is_own(url: &Url, dev_url: Option<&Url>) -> bool {
    matches!(url.scheme(), "tauri" | "about")
        // What Windows has in place of tauri:
        || url.host_str() == Some("tauri.localhost")
        || dev_url.is_some_and(|dev| dev.origin() == url.origin())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_apps_pages_are_its_own() {
        let url = |url: &str| Url::parse(url).unwrap();
        let dev = url("http://localhost:1620");

        for own in [
            "tauri://localhost/index.html",
            "http://tauri.localhost/",
            "about:blank",
        ] {
            assert!(is_own(&url(own), None), "{own}");
        }
        for other in [
            "https://example.com",
            "file:///etc/hosts",
            "https://tauri.localhost.example.com",
            "http://localhost:1620/styleguide.html",
        ] {
            assert!(!is_own(&url(other), None), "{other}");
        }

        assert!(is_own(
            &url("http://localhost:1620/styleguide.html"),
            Some(&dev)
        ));
        assert!(!is_own(&url("http://localhost:3000"), Some(&dev)));
    }
}
