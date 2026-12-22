//! Commands for signing in and out. Each one that changes who's signed in tells every
//! window.

use tauri::{AppHandle, State};

use crate::{
    atproto::{Account, Atproto, Via},
    error::AppError,
};

/// Who's signed in, if anyone.
#[tauri::command]
pub async fn get_account(atproto: State<'_, Atproto>) -> Result<Option<Account>, AppError> {
    Ok(atproto.account().await)
}

/// Signs in through the browser. It finishes when the browser comes back, or when
/// `stop_signing_in` stops it.
#[tauri::command]
pub async fn sign_in(
    app: AppHandle,
    atproto: State<'_, Atproto>,
    handle: String,
) -> Result<(), AppError> {
    atproto.sign_in(&app, &handle, Via::Browser).await
}

#[tauri::command]
pub async fn stop_signing_in(atproto: State<'_, Atproto>) -> Result<(), AppError> {
    atproto.stop_signing_in().await;
    Ok(())
}

#[tauri::command]
pub async fn sign_out(app: AppHandle, atproto: State<'_, Atproto>) -> Result<(), AppError> {
    atproto.sign_out(&app).await
}
