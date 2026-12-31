# Compatibility report — 0.3.0-beta.6

Date: 2026-12-31

## Scope and evidence

| Environment | Evidence | Status |
| --- | --- | --- |
| DSH 0.3.0-rc.3 | Earlier local plugin activation and API/source checks | Previously loaded; latest beta not rerun on this version |
| DSH 0.3.0-rc.4 | Current runtime; settings/configForms and navigation source inspected | Activation/Schema checked separately; see release notes |
| DSH 0.4.0-rc.2 | `engines.dsh` widened; Host bundle accepted and row active | Loaded; browser acceptance not rerun |
| Codex UI 2.4.23 | Original DOM selectors and grouping implementation inspected | Adaptation target |
| Codex UI 2.4.24 | Grouping observer inspected: regroup on direct child-list changes, not style changes | Adaptation target |
| 767/768 px | jsdom resize contract | Pass; narrow navigation released, wide navigation rebound |

## Automated verification

Run `npm ci --ignore-scripts` then `npm run check`.

15 passing tests cover original button/click preservation, default grouping, unknown entries, removal/reappearance, navigation reopening, recovery after Codex-style order writes, search counts, disposal/observer cleanup, loading controls, awaited saves with fixed revision, conflict draft preservation, saving-time controls, remote refresh versus dirty drafts, and Host schema rejection.

These tests execute the actual client module and actual React editor, using jsdom and a simulated configForms service. They do not prove the running host transport, disk persistence, browser layout or visual theme quality.

## Required real-host acceptance before a stable release

- [ ] Open Settings; verify titles, icon, readable light/dark appearance and no console errors.
- [ ] Create/rename/reorder a group; move an entry; save; close and reopen Settings.
- [ ] Restart DSH and verify accepted layout survives.
- [ ] Connect a second authenticated browser to the same profile; verify updates and conflicting drafts.
- [ ] Disable/re-enable organizer, verify native navigation restoration and saved layout retention.
- [ ] Resize around 768px; verify all settings remain reachable.

Browser MCP was disconnected during this preparation. No real-browser E2E pass or screenshot is claimed.

## Known limitations

- DOM selectors depend on host internals; future upgrades require adaptation.
- Display-name identity for unknown entries can be ambiguous after renaming or duplicate-label changes.
- CSS order does not change native Tab order.
- Same DSH profile shares layout; unrelated installations do not sync automatically.
- Narrow windows use the host's native ungrouped navigation.
