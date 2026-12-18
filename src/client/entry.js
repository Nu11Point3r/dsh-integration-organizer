import { applyOrganizer } from "./runtime.js";
window.__ModuleLoader__.load({
  id: "dsh-integration-organizer",
  factory(require) {
    const React = require("react");
    return {
      inject: ["slots", "locale", "configForms"],
      apply(ctx) {
        applyOrganizer(ctx, React);
      },
    };
  },
});
