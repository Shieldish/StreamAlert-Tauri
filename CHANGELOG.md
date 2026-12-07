# Changelog

Toutes les modifications notables de **StreamAlert v2** sont documentées ici.

## [2.2.3] - 2026-12-07
### Ajouts & Corrections
- Builds multiplateformes (Windows, Linux, macOS) avec alias de téléchargement directs sans numéro de version.

## [2.2.1] - 2026-12-01
### Corrections
- Correction de l'ouverture des liens externes (Twitch, Discord, YouTube) dans le navigateur par défaut via la commande Rust `open_external_url`.

## [2.2.0] - 2026-12-01
### Ajouts
- Regroupement des streams et événements par date (avec affichage de l'heure locale) sur le Tableau de bord et la page Événements.
- Modale détaillée au clic sur un stream : description complète, fuseaux horaires, rappels configurés, lien direct et actions rapides.

## [2.1.1] - 2026-12-01
### Améliorations
- Ajout d'une fenêtre de confirmation modale avant la suppression d'un événement.
- Message d'état clair en français lorsqu'aucune release n'est encore publiée sur GitHub lors de la vérification des mises à jour.

## [2.1.0] - 2026-12-01
### Ajouts
- Préchargement complet des **22 événements et streams World of Warships 15.11** (streams des fêtes régionaux & anglais, *Armchair Admirals*, Drops hebdomadaires d'hiver semaines 1–6, Drops CC et activités Discord).
- **Sonnerie audio native** (`winmm::PlaySoundW`) jouée à chaque rappel et lors du test de notification, avec interrupteur dans les Paramètres.
- **Système de mise à jour intégrée** (`tauri-plugin-updater` + `tauri-plugin-process`) avec vérification et installation en un clic depuis les Paramètres.
- **Gestion automatique du versioning** (`npm run version:patch|minor|major`) synchronisant `package.json`, `tauri.conf.json` et `Cargo.toml`.

## [2.0.0] - 2026-12-01
### Ajouts
- Architecture complète Tauri 2 (Backend Rust + Frontend React/TypeScript).
- Persistance locale SQLite (`events`, `reminder_logs`, `settings`) avec fuseau horaire `Africa/Lome` par défaut.
- Planificateur Tokio (`ReminderScheduler`) avec anti-doublon et gestion des rappels manqués.
- Import/Export iCalendar (`.ics`).
- System Tray natif, réduction dans le Tray à la fermeture et démarrage automatique Windows (`autostart`).
