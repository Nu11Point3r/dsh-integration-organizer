# Changelog

## 0.3.0-beta.6 — DSH range and release metadata

- Widen `engines.dsh` to `>=0.2.2-rc.1 <0.5.0-0`; Host loads as active on DSH 0.4.0-rc.2.
- Add repository, homepage, bugs and author metadata for npm and plugin catalog linking.
- Prepare the awesome-dsh-plugin catalog entry.

## 0.3.0-beta.5 — Compatibility hardening

- Explicitly accept DSH rc.3 and rc.4; preserve existing layout schema and namespace.
- Add 15 DOM/React/schema compatibility tests; document real-browser verification limits.
- Disable editing while loading, read-only or saving; require a concrete revision for saves.
- Validate Host layout version, sizes, unique groups/entries and mandatory Unassigned group.
- Keep narrow navigation native below 768px; restore grouping on wide resize.
- Prepare compatibility report and market submission draft; no external publishing.

## 0.3.0-beta.4 — Settings-only configuration

- Remove navigation drag handlers, draggable attributes and drag handles.
- Configure all group names, assignments and order only on the organizer settings page.
- Preserve existing DSH-backed layouts and original navigation clicks.

## 0.3.0-beta.3 — DSH-only layout

- Remove browser storage access, legacy import UI, and migration strings.
- DSH settings is now the sole source of layout persistence.

## 0.3.0-beta.2 — DSH-backed layout

- Save layout through DSH settings/configForms with Host validation and revision conflict protection.
- Share accepted layouts across browsers connected to the same DSH instance.
- Offer explicit import of legacy browser-local layouts without deleting the old data.
- Keep unsaved editor drafts when remote changes arrive and refuse stale saves.

## 0.3.0-beta.1 — public beta

- Organize the real Settings navigation instead of a separate demo list.
- Add editable groups, group ordering, cross-group item movement, and drag ordering.
- Put newly detected entries in Unassigned.
- Keep original host buttons and settings pages intact.
- Add browser-local conflict checks and fallback cleanup.
- Document the DSH/Codex UI DOM compatibility boundary.

Known beta limitations:

- Layout is stored only in the current browser's `localStorage`.
- Unknown entries use their visible label as identity; renamed or duplicate labels need manual review.
- CSS visual order does not change the host DOM/tab order.
- Written against DSH `0.3.0-rc.3` and Codex UI `2.4.23` source. Syntax and focused layout logic checks passed; full visual and drag validation remains pending. Other versions are not declared compatible.
