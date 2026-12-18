import { clone, validate, move } from "./layout.js";
export function createSettingsPage(React, ctx, t, api) {
  const h = React.createElement;
  const { merged, defaults, persist, form, live } = api;
  return function Page() {
    const { raw, layout, failure, mounted, ready, saving } = api;
    const tick = React.useSyncExternalStore(api.subscribe, () => api.revision);
    React.useSyncExternalStore(
      (fn) => ctx.locale.subscribe(fn),
      () => ctx.locale.getSnapshot(),
    );
    const [draft, setDraft] = React.useState(() => merged(layout)),
      [dirty, setDirty] = React.useState(false),
      [message, setMessage] = React.useState("");
    const base = React.useRef(raw);
    React.useEffect(() => {
      if (!dirty) {
        setDraft(merged(layout));
        base.current = api.raw;
      }
    }, [tick, dirty]);
    function change(fn) {
      if (saving || !ready) return;
      setDraft((previous) => {
        const next = clone(previous);
        fn(next);
        return next;
      });
      setDirty(true);
      setMessage("");
    }
    function groupShift(id, delta) {
      change((v) => {
        const i = v.groups.findIndex((g) => g.id === id),
          j = i + delta;
        if (j >= 0 && j < v.groups.length) {
          const [g] = v.groups.splice(i, 1);
          v.groups.splice(j, 0, g);
        }
      });
    }
    async function save() {
      try {
        if (failure === t("corrupt") && !window.confirm(t("resetAsk"))) return;
        const next = merged(draft);
        for (const g of next.groups) g.name = g.name.trim();
        try {
          validate(next);
        } catch {
          throw Error(t("invalid"));
        }
        await persist(next, base.current);
        base.current = api.raw;
        setDirty(false);
        setMessage(t("saved"));
      } catch (e) {
        setMessage(t("failed") + e.message);
      }
    }
    function button(text, fn, disabled = false, props = {}) {
      const icon = text === "↑" || text === "↓" || text === t("remove");
      return h(
        "button",
        {
          type: "button",
          onClick: fn,
          disabled:
            disabled || saving || !ready || !form.getSnapshot().writable,
          className: icon
            ? "io-icon-button" + (text === t("remove") ? " io-delete" : "")
            : "",
          ...props,
        },
        text === t("remove") ? "×" : text,
      );
    }
    return h(
      "section",
      { className: "io-page" },
      h(
        "div",
        { className: "io-intro" },
        h(
          "div",
          null,
          h("h2", null, t("title")),
          h("p", { className: "io-subtitle" }, t("note")),
        ),
        h(
          "span",
          { className: "io-badge", role: "status" },
          mounted
            ? h("span", { className: "io-dot", "aria-hidden": true })
            : null,
          mounted ? String(live.size) + " " + t("unknown") : t("scan"),
        ),
      ),
      h(
        "div",
        { className: "io-toolbar" },
        button(
          t("add"),
          () =>
            change((v) => {
              let i = 1;
              while (v.groups.some((g) => g.name === t("newGroup") + " " + i))
                i++;
              v.groups.push({
                id: crypto.randomUUID(),
                name: t("newGroup") + " " + i,
                items: [],
              });
            }),
          draft.groups.length >= 100,
        ),
        button(
          saving ? t("saving") : t("save"),
          save,
          !dirty || !ready || saving,
          { className: "io-primary" },
        ),
        button(
          t("cancel"),
          () => {
            if (saving || !ready) return;
            setDraft(merged(layout));
            base.current = raw;
            setDirty(false);
            setMessage("");
          },
          !dirty,
        ),
        button(t("reset"), () => {
          if (ready && !saving && window.confirm(t("resetAsk"))) {
            setDraft(merged(defaults()));
            setDirty(true);
            setMessage("");
          }
        }),
      ),
      h(
        "div",
        { className: "io-status", role: "status", "aria-live": "polite" },
        message || failure || t(dirty ? "dirty" : "ready"),
      ),
      dirty ? h("p", { className: "io-note" }, t("draftLost")) : null,
      ...draft.groups.map((g, gi) =>
        h(
          "section",
          { className: "io-group", key: g.id },
          h(
            "div",
            { className: "io-head" },
            h(
              "span",
              { className: "io-group-index", "aria-hidden": true },
              String(gi + 1).padStart(2, "0"),
            ),
            h("input", {
              value: g.name,
              disabled: saving || !ready || !form.getSnapshot().writable,
              maxLength: 60,
              "aria-label": t("name") + ": " + g.name,
              onChange: (e) => {
                const name = e.target.value;
                change((v) => {
                  v.groups.find((x) => x.id === g.id).name = name;
                });
              },
            }),
            h("span", { className: "io-count" }, g.items.length),
            button("↑", () => groupShift(g.id, -1), gi === 0, {
              "aria-label": t("up") + ": " + g.name,
            }),
            button(
              "↓",
              () => groupShift(g.id, 1),
              gi === draft.groups.length - 1,
              { "aria-label": t("down") + ": " + g.name },
            ),
            button(
              t("remove"),
              () => {
                if (window.confirm(t("deleteAsk")))
                  change((v) => {
                    v.groups
                      .find((x) => x.id === "unassigned")
                      .items.push(...v.groups.find((x) => x.id === g.id).items);
                    v.groups = v.groups.filter((x) => x.id !== g.id);
                  });
              },
              g.id === "unassigned",
              { "aria-label": t("remove") + ": " + g.name, title: t("remove") },
            ),
          ),
          h(
            "div",
            { className: "io-body" },
            g.items.length
              ? g.items.map((id, i) =>
                  h(
                    "div",
                    { className: "io-row", key: id },
                    h(
                      "span",
                      { className: "io-name" },
                      live.get(id)?.label || id,
                      live.has(id)
                        ? null
                        : h("small", { className: "io-id" }, t("unavailable")),
                    ),
                    button(
                      "↑",
                      () => change((v) => move(v, id, g.id, g.items[i - 1])),
                      i === 0,
                      {
                        "aria-label":
                          t("up") + ": " + (live.get(id)?.label || id),
                      },
                    ),
                    button(
                      "↓",
                      () => change((v) => move(v, id, g.id, g.items[i + 2])),
                      i === g.items.length - 1,
                      {
                        "aria-label":
                          t("down") + ": " + (live.get(id)?.label || id),
                      },
                    ),
                    h(
                      "select",
                      {
                        value: g.id,
                        disabled:
                          saving || !ready || !form.getSnapshot().writable,
                        "aria-label":
                          t("move") + ": " + (live.get(id)?.label || id),
                        onChange: (e) => {
                          const to = e.target.value;
                          change((v) => move(v, id, to));
                        },
                      },
                      ...draft.groups.map((x) =>
                        h("option", { key: x.id, value: x.id }, x.name),
                      ),
                    ),
                  ),
                )
              : h("p", { className: "io-empty" }, t("empty")),
          ),
        ),
      ),
    );
  };
}
