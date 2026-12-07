# StreamAlert (Tauri 2)

[![Dernière version](https://img.shields.io/github/v/release/Shieldish/StreamAlert-Tauri?label=Derni%C3%A8re%20version&color=0ea5e9&style=for-the-badge)](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest)

**Version actuelle :** `v2.2.3` - [Notes de version (CHANGELOG)](./CHANGELOG.md)

Application desktop construite avec **Tauri 2** (backend **Rust** + frontend Web moderne), disponible pour Windows, Linux et macOS. Elle permet de gérer des événements programmés, précharger les streams *World of Warships* et envoyer des notifications natives avant leur démarrage.

---

## ⬇️ Téléchargement

Les installateurs Windows restent disponibles par liens directs. Les paquets Linux et macOS sont publiés sur la page de chaque version.

| Format | Description | Lien direct (toujours à jour) |
| :--- | :--- | :--- |
| **Installateur Windows (`.exe`)** | Recommandé (NSIS) | [Télécharger StreamAlert-x64-setup.exe](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest/download/StreamAlert-x64-setup.exe) |
| **Installateur MSI (`.msi`)** | Package Windows Installer | [Télécharger StreamAlert-x64.msi](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest/download/StreamAlert-x64.msi) |
| **Linux (`.AppImage`)** | Image portable `x86_64` | [Télécharger StreamAlert-amd64.AppImage](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest/download/StreamAlert-amd64.AppImage) |
| **Linux (`.deb`)** | Paquet Debian / Ubuntu | [Télécharger StreamAlert-amd64.deb](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest/download/StreamAlert-amd64.deb) |
| **macOS (`.dmg`)** | Image disque Universal | [Télécharger StreamAlert-macos.dmg](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest/download/StreamAlert-macos.dmg) |
| **Page de la dernière Release** | Notes de version & fichiers | [Ouvrir la dernière Release](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest) |

> Les mises à jour intégrées sont disponibles selon la plateforme et la configuration de signature. Sous macOS, macOS peut afficher un avertissement pour une application téléchargée qui n'est pas signée/notarisée par Apple.

---

## Stack technique

- **Framework Desktop** : Tauri 2
- **Backend** : Rust (`rusqlite`, `tokio`, `chrono`, `chrono-tz`, `uuid`, `tracing`)
- **Frontend** : Vite + TypeScript + React
- **Plugins Tauri 2** : `tauri-plugin-notification`, `tauri-plugin-autostart`, `tauri-plugin-dialog`, `tauri-plugin-updater`, `tauri-plugin-process`, Tray natif Tauri 2
- **Base de données** : SQLite locale (`%LOCALAPPDATA%\com.streamalert.tauri\streamalert.db`)

## Prérequis (développement)

- Rust & Cargo (`1.99+`)
- Node.js (`22+`) et npm (`11+`)
- Windows : WebView2 (inclus sous Windows 11)
- Linux : dépendances Tauri, dont GTK 3 et WebKitGTK 4.1 (voir [les prérequis Tauri](https://v2.tauri.app/start/prerequisites/))
- macOS : Xcode Command Line Tools

## Feuille de route & Historique

- Voir [ROADMAP.md](./ROADMAP.md) pour le plan complet par phases.
- Voir [CHANGELOG.md](./CHANGELOG.md) pour l'historique des versions.
