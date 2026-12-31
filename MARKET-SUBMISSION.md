# dsh-market submission — 0.3.0-beta.6

## Submission route

The installed dshmarket 1.89.3 README points submissions to
https://github.com/awesome-dsh-plugin/awesome-dsh-plugin via a PR that adds one file under
`data/plugins/`. Re-read the catalog's current `contributing.md` immediately before submitting.

## Catalog entry

File: `data/plugins/Nu11Point3r__dsh-integration-organizer.yml`

```yaml
url: https://github.com/Nu11Point3r/dsh-integration-organizer
name: Nu11Point3r/dsh-integration-organizer
category: ui
description:
  en: Configure groups, assignments and order for Settings navigation on a dedicated page, with layouts saved through DSH settings.
  zh: 在独立设置页自定义设置导航的分组、入口归属和顺序，布局通过 DSH 设置保存。
```

## Prerequisites

- Public repository: https://github.com/Nu11Point3r/dsh-integration-organizer
- `package.json` declares `dsh.bundle.patch` and ships `cordis.patch.yml`.
- Repository created 2026-12-18 (> 1 day old).
- GitHub topic `dsh-plugin`: required before submission.
- Tests: 15 automated tests pass; Host loads as active on DSH 0.4.0-rc.2; real-browser acceptance on 0.4.0-rc.2 is not yet recorded.
- npm package: optional; not published yet.
- Icon is SVG; the catalog `icon:` field only accepts raster, so it is omitted and the storefront falls back to the owner avatar. Screenshots are not yet declared.

## PR title

Add Nu11Point3r/dsh-integration-organizer

## PR body

Adds Integration organizer (public beta), an MIT-licensed plugin for configurable Settings navigation groups. It keeps the host's original buttons and pages, saves layouts through DSH settings, and configures everything on a dedicated settings page.

15 DOM/React/schema automated tests pass. The Host bundle loads as active on DSH 0.4.0-rc.2; real-browser acceptance on that version is still pending and is disclosed in COMPATIBILITY.md. Unknown entries use display-label identity, and CSS visual order keeps the native Tab order.
