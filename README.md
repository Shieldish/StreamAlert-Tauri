# StreamAlert (Tauri 2)

[![Dernière version](https://img.shields.io/github/v/release/Shieldish/StreamAlert-Tauri?label=Derni%C3%A8re%20version&color=0ea5e9&style=for-the-badge)](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest)

Application desktop Windows 11 native construite avec **Tauri 2** (backend **Rust** + frontend Web moderne) pour gérer des événements programmés, précharger les streams *World of Warships* et envoyer des notifications natives avec sonnerie avant leur démarrage.

---

## ⬇️ Téléchargement rapide (Windows 11)

Téléchargez toujours automatiquement la **dernière version** disponible (aucune version figée) :

| Format | Description | Lien direct (toujours à jour) |
| :--- | :--- | :--- |
| **Installateur Windows (`.exe`)** | Recommandé (NSIS) | [Télécharger StreamAlert-x64-setup.exe](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest/download/StreamAlert-x64-setup.exe) |
| **Installateur MSI (`.msi`)** | Package Windows Installer | [Télécharger StreamAlert-x64.msi](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest/download/StreamAlert-x64.msi) |
| **Page de la dernière Release** | Notes de version & fichiers | [Ouvrir la dernière Release](https://github.com/Shieldish/StreamAlert-Tauri/releases/latest) |

> Les mises à jour suivantes s'installent directement en un clic depuis **Paramètres → Mises à jour & Version**.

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
- WebView2 (inclus sous Windows 11)

## Feuille de route & Historique

- Voir [ROADMAP.md](./ROADMAP.md) pour le plan complet par phases.
- Voir [CHANGELOG.md](./CHANGELOG.md) pour l'historique des versions.
