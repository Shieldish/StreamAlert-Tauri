# StreamAlert (Tauri 2)

Application desktop Windows 11 native construite avec **Tauri 2** (backend **Rust** + frontend Web moderne) pour gérer des événements programmés, précharger les streams *World of Warships* et envoyer des notifications natives avant leur démarrage.

> Ce projet est indépendant de la version `egui`/`eframe` (`D:\Rust-App-Reminder`) et dispose de son propre dépôt Git et de sa propre feuille de route.

## Stack technique

- **Framework Desktop** : Tauri 2
- **Backend** : Rust (`rusqlite`, `tokio`, `chrono`, `chrono-tz`, `uuid`, `tracing`)
- **Frontend** : Vite + TypeScript (+ React ou Vanilla/Tailwind)
- **Plugins Tauri 2** : `tauri-plugin-notification`, `tauri-plugin-autostart`, `tauri-plugin-dialog`, Tray natif Tauri 2
- **Base de données** : SQLite locale (`%LOCALAPPDATA%\StreamAlertTauri\streamalert.db`)

## Prérequis

- Rust & Cargo (`1.99+`)
- Node.js (`26+`) et npm (`11+`)
- WebView2 (inclus sous Windows 11)

## Feuille de route

Voir [ROADMAP.md](./ROADMAP.md) pour le plan complet par phases.
