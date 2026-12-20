//! Commands for the example's dishes. Each one that changes them tells every window.

use tauri::{AppHandle, State};
use tauri_specta::Event;

use crate::{
    dishes::{Dish, Sink},
    error::AppError,
    events::DishesChanged,
};

#[tauri::command]
pub fn list_dishes(sink: State<Sink>) -> Vec<Dish> {
    sink.list()
}

#[tauri::command]
pub fn add_dish(app: AppHandle, sink: State<Sink>, text: &str) -> Result<Dish, AppError> {
    let dish = sink.add(text)?;
    DishesChanged.emit(&app)?;
    Ok(dish)
}

#[tauri::command]
pub fn set_dish_done(
    app: AppHandle,
    sink: State<Sink>,
    id: &str,
    done: bool,
) -> Result<(), AppError> {
    sink.set_done(id, done)?;
    DishesChanged.emit(&app)?;
    Ok(())
}

#[tauri::command]
pub fn delete_dish(app: AppHandle, sink: State<Sink>, id: &str) -> Result<(), AppError> {
    sink.delete(id)?;
    DishesChanged.emit(&app)?;
    Ok(())
}

/// Puts the sink in a known state, for agents and screenshots
#[cfg(debug_assertions)]
#[tauri::command]
pub fn debug_seed_dishes(app: AppHandle, sink: State<Sink>) -> Result<(), AppError> {
    sink.seed()?;
    DishesChanged.emit(&app)?;
    Ok(())
}
