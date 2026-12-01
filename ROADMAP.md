# StreamAlert v2 (Tauri 2) — Cahier des charges et Roadmap

**Version :** 2.0  
**Plateforme cible :** Windows 11  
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
- [ ] Vérifier Node.js, npm, Rust et Cargo.
- [ ] Initialiser le projet Tauri 2 (`create-tauri-app` ou `npm` + `@tauri-apps/cli`).
- [ ] Configurer l'icône de l'application (`npx tauri icon`).
- [ ] Vérifier le lancement en mode dev (`npm run tauri dev`).

### Phase 2 — Base de données SQLite & Modèles Rust
- [ ] Configurer SQLite (`rusqlite` + `bundled`) et les migrations.
- [ ] Définir les modèles (`Event`, `Reminder`, `Settings` avec `Africa/Lome`).
- [ ] Implémenter les repositories CRUD et le préchargement des streams WoWS.
- [ ] Tester la persistance SQLite.

### Phase 3 — Commandes Tauri & Logique métier
- [ ] Exposer les commandes `#[tauri::command]` (CRUD événements, paramètres, historique).
- [ ] Implémenter le service d'import/export `.ics` avec `tauri-plugin-dialog`.
- [ ] Valider les dates/heures et fuseaux horaires (`chrono-tz`).

### Phase 4 — Scheduler & Notifications Windows (Tauri 2)
- [ ] Intégrer `tauri-plugin-notification`.
- [ ] Lancer le `ReminderScheduler` en tâche de fond Tokio au démarrage de Tauri.
- [ ] Gérer les rappels manqués après redémarrage et l'anti-doublon.
- [ ] Émettre des événements Tauri vers le frontend lors d'un rappel.

### Phase 5 — Interface Web moderne (Frontend)
- [ ] Créer la navigation (Dashboard, Événements, Paramètres).
- [ ] Développer le Dashboard avec compte à rebours temps réel.
- [ ] Développer les formulaires d'événements, rappels et import/export `.ics`.
- [ ] Ajouter le thème clair/sombre et les paramètres.

### Phase 6 — System Tray & Démarrage automatique
- [ ] Configurer le Tray Tauri 2 (Ouvrir, Prochains événements, Pause notifications, Quitter).
- [ ] Intercepter la fermeture de fenêtre pour masquer dans le Tray.
- [ ] Intégrer `tauri-plugin-autostart`.

### Phase 7 — Tests & Distribution
- [ ] Tests unitaires et d'intégration Rust.
- [ ] Build de production (`npm run tauri build` -> `.exe` + installateur NSIS/MSI).
- [ ] Publier sur un nouveau dépôt GitHub dédié.
