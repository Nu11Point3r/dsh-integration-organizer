import { NS, dicts } from "./locales.js";
import { aliases, clone, validate } from "./layout.js";
import css from "./styles.css";
import { createSettingsPage } from "./SettingsPage.js";
export function applyOrganizer(ctx, React) {
  ctx.effect(() => ctx.locale.register(NS, "zh", dicts.zh));
  ctx.effect(() => ctx.locale.register(NS, "en", dicts.en));
  const t = ctx.locale.bind(NS),
    listeners = new Set();
  const form = ctx.configForms.get("integration-organizer");
  let raw,
    layout,
    failure = "",
    narrow = false,
    mounted = null,
    stopped = false,
    frame = 0,
    revision = 0,
    ready = false,
    saving = false;
  const live = new Map();
  function defaults() {
    return {
      version: 1,
      groups: [
        { id: "personal", name: t("personal"), items: ["account", "general"] },
        {
          id: "ai",
          name: t("ai"),
          items: ["models", "agent-presets", "skills-manager"],
        },
        {
          id: "tools",
          name: t("tools"),
          items: ["mcp", "dsh-cli-workbench.settings"],
        },
        { id: "automation", name: t("automation"), items: ["scheduled-tasks"] },
        { id: "data", name: t("data"), items: ["archive-manager"] },
        {
          id: "appearance",
          name: t("appearance"),
          items: ["better-sidebar", "codex-ui", "integration-organizer"],
        },
        { id: "unassigned", name: t("fallback"), items: [] },
      ],
    };
  }
  layout = defaults();
  function emit() {
    revision++;
    listeners.forEach((fn) => fn());
  }
  function merged(v) {
    const next = clone(v),
      assigned = new Set(next.groups.flatMap((g) => g.items));
    for (const id of live.keys())
      if (!assigned.has(id))
        next.groups.find((g) => g.id === "unassigned").items.push(id);
    return next;
  }
  async function persist(next, expected) {
    validate(next);
    if (
      !ready ||
      saving ||
      expected === undefined ||
      !form.getSnapshot().writable
    )
      throw Error(t("storageUnavailable"));
    saving = true;
    emit();
    try {
      const ok = await form.mutate(
        [{ op: "set", path: ["layout"], value: next }],
        expected,
      );
      if (!ok) throw Error(t("conflict"));
      failure = "";
    } finally {
      saving = false;
      emit();
      schedule();
    }
  }
  function accept() {
    const snapshot = form.getSnapshot();
    ready = snapshot.status === "ready" && snapshot.revision !== undefined;
    if (ready) {
      raw = snapshot.revision;
      try {
        layout =
          snapshot.value?.layout?.version !== undefined
            ? validate(snapshot.value.layout)
            : defaults();
        failure = "";
      } catch {
        layout = defaults();
        failure = t("corrupt");
      }
    } else if (snapshot.status === "unavailable")
      failure = t("storageUnavailable");
    emit();
    schedule();
  }
  ctx.effect(() => form.subscribe(accept));

  function schedule() {
    if (!stopped && !frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        sync();
      });
  }
  function style(el, name, value, priority = "") {
    if (
      el.style.getPropertyValue(name) !== value ||
      el.style.getPropertyPriority(name) !== priority
    )
      el.style.setProperty(name, value, priority);
  }
  function label(btn) {
    return (
      btn.querySelector('[class*="navLabel"]')?.textContent ||
      btn.textContent ||
      ""
    ).trim();
  }
  function identity(btn, text) {
    // Preserve identities explicitly saved by older versions, before resolving aliases.
    const savedLabel = "label:" + text;
    if (layout.groups.some((group) => group.items.includes(savedLabel))) {
      return savedLabel;
    }
    return (
      btn.getAttribute("data-settings-section") ||
      aliases.find((x) => x[1].test(text))?.[0] ||
      "label:" + text
    );
  }
  function status(text, isError = false) {
    if (mounted) {
      mounted.status.textContent = text;
      mounted.status.setAttribute("role", isError ? "alert" : "status");
    }
  }
  function cleanupNav() {
    if (!mounted) return;
    const old = mounted;
    mounted = null;
    old.observer.disconnect();
    old.headings.forEach((el) => el.remove());
    old.status.remove();
    old.nav.removeAttribute("data-io-nav");
    for (const [btn, s] of old.original) {
      btn.removeAttribute("data-io-entry");
      btn.style.setProperty("order", s.order, s.priority);
      if (!s.order) btn.style.removeProperty("order");
    }
    live.clear();
    emit();
  }
  function bind(nav) {
    const statusEl = document.createElement("div");
    statusEl.className = "io-nav-status";
    statusEl.setAttribute("aria-live", "polite");
    const state = {
      nav,
      status: statusEl,
      headings: new Map(),
      original: new Map(),
      observer: null,
    };
    mounted = state;
    nav.setAttribute("data-io-nav", "");
    nav.appendChild(statusEl);
    state.observer = new MutationObserver(schedule);
    state.observer.observe(nav, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["style", "class", "aria-current"],
    });
  }
  function sync() {
    // Do not briefly replace a saved layout with defaults during startup/reconnect.
    if (!ready) return;
    narrow = window.innerWidth < 768;
    const candidate = narrow
      ? null
      : document.querySelector(
          '[data-shortcut-modal="settings"] > nav [class*="navList"]',
        );
    const nav =
      candidate && [...candidate.children].some((x) => x.tagName === "BUTTON")
        ? candidate
        : null;
    if (nav !== mounted?.nav) {
      cleanupNav();
      if (nav) bind(nav);
    }
    if (!mounted) return;
    const s = mounted,
      buttons = [...s.nav.children].filter(
        (x) =>
          x.tagName === "BUTTON" && !x.classList.contains("io-nav-heading"),
      );
    let changed = false;
    const present = new Set();
    for (const btn of buttons) {
      const text = label(btn);
      if (!text) continue;
      const rootId = identity(btn, text);
      let id = rootId,
        duplicate = 2;
      while (present.has(id)) id = rootId + "#" + duplicate++;
      present.add(id);
      if (!s.original.has(btn))
        s.original.set(btn, {
          order: btn.style.getPropertyValue("order"),
          priority: btn.style.getPropertyPriority("order"),
        });
      if (live.get(id)?.button !== btn || live.get(id)?.label !== text) {
        live.set(id, { button: btn, label: text });
        changed = true;
      }
      if (btn.getAttribute("data-io-entry") !== id)
        btn.setAttribute("data-io-entry", id);
    }
    for (const id of live.keys())
      if (!present.has(id)) {
        live.delete(id);
        changed = true;
      }
    const result = merged(layout);
    // Restore our inline order after Codex UI's child-list regrouping.
    // Codex UI 2.4.24 does not regroup on style changes; this avoids an observer loop.
    result.groups.forEach((g, gi) => {
      let header = s.headings.get(g.id);
      if (!header) {
        header = document.createElement("div");
        header.className = "io-nav-heading";
        header.setAttribute("data-io-group", g.id);
        s.headings.set(g.id, header);
        s.nav.appendChild(header);
      }
      const visible = g.items
        .map((id) => live.get(id))
        .filter(Boolean)
        .filter((x) => getComputedStyle(x.button).display !== "none");
      const text = g.name + " · " + visible.length;
      if (header.textContent !== text) header.textContent = text;
      style(header, "order", String(100 + gi * 10000), "important");
      style(
        header,
        "display",
        !visible.length && g.id !== "unassigned" ? "none" : "flex",
      );
      g.items.forEach((id, index) => {
        const item = live.get(id);
        if (item)
          style(
            item.button,
            "order",
            String(101 + gi * 10000 + index),
            "important",
          );
      });
    });
    for (const [id, el] of s.headings)
      if (!result.groups.some((g) => g.id === id)) {
        el.remove();
        s.headings.delete(id);
      }
    style(s.status, "order", "0", "important");
    if (!s.status.textContent && failure) status(failure, true);
    style(s.status, "display", s.status.textContent ? "block" : "none");
    if (changed) emit();
  }
  ctx.effect(() => {
    const styleEl = document.createElement("style");
    styleEl.textContent = css;
    document.head.appendChild(styleEl);
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      stopped = true;
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
      cleanupNav();
      styleEl.remove();
    };
  });

  const api = {
    merged,
    defaults,
    persist,
    form,
    live,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    get revision() {
      return revision;
    },
    get raw() {
      return raw;
    },
    get layout() {
      return layout;
    },
    get failure() {
      return failure;
    },
    get mounted() {
      return mounted;
    },
    get ready() {
      return ready;
    },
    get saving() {
      return saving;
    },
  };
  const Page = createSettingsPage(React, ctx, t, api);
  accept();
  ctx.slots.inject("settings.section", () =>
    ctx.slots.register(
      {
        name: "settings.section",
        id: "integration-organizer",
        order: 110,
        label: () => t("title"),
      },
      Page,
    ),
  );
}
