# dsh-market submission preparation

## Suggested listing

Name: 集成分类 / Integration organizer

Category suggestion: Interface and productivity

Chinese description: 在独立设置页自定义设置导航分类、入口归属和顺序，通过 DSH 配置服务保存布局。新增入口进入未分类。实验性 DOM 适配，当前声明支持 DSH 0.3.0-rc.3 与 rc.4。

English description: Configure Settings navigation groups, assignments and ordering on a dedicated page. Layouts persist through DSH settings. Experimental DOM adapter for DSH 0.3.0-rc.3 and rc.4.

## Publication blockers, not filled with invented data

- Owner must choose their author/publisher identity; manifest currently uses a generic contributor credit.
- Public source repository and issue URL have not been created.
- npm package name availability/ownership has not been established. Alternatively publish an installable GitHub release after validating its installation flow.
- No screenshot of the real host is included; do not use mock screenshots.
- Complete real-host checks in COMPATIBILITY.md or disclose their pending status when requesting beta review.

## Submission route

The installed dshmarket 1.88.4 README directs submissions to https://github.com/awesome-dsh-plugin/awesome-dsh-plugin via a PR adding a listing. It is not submitted to the market application repository. Re-read the catalog's current contribution requirements immediately before submitting.

## Draft PR body

Adds Integration organizer (public beta), an MIT-licensed plugin for configurable Settings navigation groups. It retains host buttons/pages, saves layout through DSH settings/configForms, and supports settings-page-only configuration (no dragging).

Compatibility and test limits are documented: DOM/React/schema automated tests pass; real-host browser acceptance is pending. Supported host declarations are limited to 0.3.0-rc.3 and rc.4. Unknown entries use display-label identity; CSS visual order retains native Tab order.

Before sending, add the real repository/install/release links and publisher identity. No external publication or PR has been performed by this preparation.
