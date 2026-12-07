# StreamAlert v2 (Tauri 2) — Cahier des charges et Roadmap

**Version :** 2.0  
**Plateformes cibles :** Windows 11, Linux et macOS
**Backend :** Rust + Tauri 2  
**Frontend :** Vite + TypeScript + React (ou Tailwind CSS)  
**Fuseau horaire par défaut :** `Africa/Lome` (UTC+0)

---

## 1. Objectif

Construire une nouvelle application desktop moderne avec **Tauri 2** offrant une interface web fluide (WebView2) adossée à un backend **Rust** fiable et léger :

- Gestion complète des événements (création, modification, suppression, activation/désactivation).
- Préchargement des streams officiels *World of Warships* (ex. mise à jour 15.11).
- Rappels multiples configurables (`15`, `10`, `5`, `0` min par défaut).
- Notifications natives Windows via `tauri-plugin-notification`.
- Exécution en arrière-plan avec System Tray Tauri 2.
- Démarrage automatique Windows via `tauri-plugin-autostart`.
- Persistance locale SQLite + import/export iCalendar (`.ics`).

---

## 2. Architecture cible

```text
StreamAlert-Tauri/
├── package.json
├── vite.config.ts
├── index.html
├── src/                      # Frontend (TypeScript / React)
│   ├── main.tsx
│   ├── App.tsx
│   ├── api/tauri.ts          # Appels invoke() vers Rust
│   ├── components/
│   └── pages/
│       ├── Dashboard.tsx
│       ├── Events.tsx
│       └── Settings.tsx
└── src-tauri/                # Backend Rust + Tauri 2
    ├── Cargo.toml
    ├── tauri.conf.json
    ├── capabilities/
    ├── icons/
    └── src/
        ├── main.rs
        ├── lib.rs
        ├── commands/         # Commandes #[tauri::command]
        ├── models/
        ├── database/
        ├── scheduler/
        └── services/
```

---

## 3. Feuille de route de développement

### Phase 1 — Initialisation Tauri 2
- [x] Vérifier Node.js, npm, Rust et Cargo.
- [x] Initialiser le projet Tauri 2 (`create-tauri-app` ou `npm` + `@tauri-apps/cli`).
- [x] Configurer l'icône de l'application (`npx tauri icon`).
- [ ] Vérifier le lancement en mode dev (`npm run tauri dev`).

### Phase 2 — Base de données SQLite & Modèles Rust
- [x] Configurer SQLite (`rusqlite` + `bundled`) et les migrations.
- [x] Définir les modèles (`Event`, `Reminder`, `Settings` avec `Africa/Lome`).
- [x] Implémenter les repositories CRUD et le préchargement des streams WoWS.
- [x] Tester la persistance SQLite.

### Phase 3 — Commandes Tauri & Logique métier
- [x] Exposer les commandes `#[tauri::command]` (CRUD événements, paramètres, historique).
- [x] Implémenter le service d'import/export `.ics` avec `tauri-plugin-dialog`.
- [x] Valider les dates/heures et fuseaux horaires (`chrono-tz`).

### Phase 4 — Scheduler & Notifications Windows (Tauri 2)
- [x] Intégrer `tauri-plugin-notification`.
- [x] Lancer le `ReminderScheduler` en tâche de fond Tokio au démarrage de Tauri.
- [x] Gérer les rappels manqués après redémarrage et l'anti-doublon.
- [x] Émettre des événements Tauri vers le frontend lors d'un rappel.

### Phase 5 — Interface Web moderne (Frontend)
- [x] Créer la navigation (Dashboard, Événements, Paramètres).
- [x] Développer le Dashboard avec compte à rebours temps réel.
- [x] Développer les formulaires d'événements, rappels et import/export `.ics`.
- [x] Ajouter le thème clair/sombre et les paramètres.

### Phase 6 — System Tray & Démarrage automatique
- [x] Configurer le Tray Tauri 2 (Ouvrir, Prochains événements, Pause notifications, Quitter).
- [x] Intercepter la fermeture de fenêtre pour masquer dans le Tray.
- [x] Intégrer `tauri-plugin-autostart`.

### Phase 7 — Tests & Distribution
- [x] Tests unitaires et d'intégration Rust.
- [x] Build de production Windows (`.exe`, NSIS/MSI), Linux (`.deb`/`.AppImage`) et macOS (`.dmg`) via GitHub Actions.
- [x] Publier sur un nouveau dépôt GitHub dédié.
