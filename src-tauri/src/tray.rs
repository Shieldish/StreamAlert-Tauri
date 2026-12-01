use tauri::menu::{CheckMenuItemBuilder, MenuBuilder, MenuItemBuilder};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};

use crate::database::Database;

pub fn setup_tray(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let db = app.state::<Database>();
    let settings = db.get_settings().unwrap_or_default();

    let open_item = MenuItemBuilder::with_id("open", "Ouvrir StreamAlert").build(app)?;
    let pause_item = CheckMenuItemBuilder::with_id("pause_notifications", "Pause notifications")
        .checked(settings.notifications_paused)
        .build(app)?;
    let quit_item = MenuItemBuilder::with_id("quit", "Quitter").build(app)?;

    let menu = MenuBuilder::new(app)
        .items(&[&open_item, &pause_item, &quit_item])
        .build()?;

    let mut builder = TrayIconBuilder::with_id("main-tray")
        .menu(&menu)
        .tooltip("StreamAlert v2")
        .show_menu_on_left_click(false);

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    let pause_item_clone = pause_item.clone();

    builder
        .on_menu_event(move |app, event| match event.id().as_ref() {
            "open" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                }
            }
            "pause_notifications" => {
                let db = app.state::<Database>();
                if let Ok(mut current) = db.get_settings() {
                    current.notifications_paused = !current.notifications_paused;
                    let _ = pause_item_clone.set_checked(current.notifications_paused);
                    if db.save_settings(&current).is_ok() {
                        let _ = app.emit("settings-updated", &current);
                    }
                }
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;

    Ok(())
}
