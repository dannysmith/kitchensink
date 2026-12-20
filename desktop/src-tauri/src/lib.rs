mod bindings;
mod commands;
#[cfg(debug_assertions)]
mod dev_identity;

pub fn run() {
    let context = tauri::generate_context!();
    #[cfg(debug_assertions)]
    {
        dev_identity::exit_unless_dev(&context.config().identifier);
        bindings::export();
    }

    let builder = tauri::Builder::default().invoke_handler(bindings::builder().invoke_handler());
    #[cfg(debug_assertions)]
    let builder = builder.setup(|app| Ok(dev_identity::set_title(app)?));

    builder
        .run(context)
        .expect("error while running tauri application");
}
