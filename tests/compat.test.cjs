// DOM contract tests, NOT an end-to-end test of a running DSH host.
// The actual client module and MutationObservers run; React UI is not rendered.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const source = fs.readFileSync(path.join(__dirname, "..", "client.js"), "utf8");
const entries = [
  ["codex-ui", "Codex UI"],
  ["mcp", "MCP manager"],
  ["models", "Models"],
  ["archive-manager", "Archived sessions"],
  ["general", "General"],
  ["scheduled-tasks", "Scheduled tasks"],
  ["account", "Account"],
  ["integration-organizer", "Integration organizer"],
  ["skills-manager", "Skills"],
  ["better-sidebar", "Sidebar cards"],
  ["agent-presets", "Agent presets"],
  ["dsh-cli-workbench.settings", "CLI Workbench settings"],
];

async function eventually(predicate, message) {
  const deadline = Date.now() + 2000;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.ok(predicate(), message);
}

async function fixture(t) {
  const dom = new JSDOM(
    '<!doctype html><html><head></head><body><div data-shortcut-modal="settings"><nav><div class="fixture-navList"></div></nav></div></body></html>',
    {
      url: "https://contract.invalid/",
      runScripts: "outside-only",
      pretendToBeVisual: true,
    },
  );
  const { window } = dom;
  const { document } = window;
  const nav = document.querySelector(".fixture-navList");
  const original = new Map();
  const clicks = [];
  const buttons = new Map();
  function button(id, text) {
    const el = document.createElement("button");
    if (id) el.setAttribute("data-settings-section", id);
    const label = document.createElement("span");
    label.className = "fixture-navLabel";
    label.textContent = text;
    el.appendChild(label);
    el.addEventListener("click", () => clicks.push(id || text));
    return el;
  }
  entries.forEach(([id, text], i) => {
    const el = button(id, text);
    if (i % 3 === 0)
      el.style.setProperty("order", String(-10 - i), "important");
    if (i % 3 === 1) el.style.setProperty("order", String(50 + i));
    original.set(el, [
      el.style.getPropertyValue("order"),
      el.style.getPropertyPriority("order"),
    ]);
    nav.appendChild(el);
    buttons.set(id, el);
  });
  const codexHeading = document.createElement("div");
  codexHeading.setAttribute("data-dcu-group-header", "");
  codexHeading.textContent = "Host/Codex heading";
  nav.appendChild(codexHeading);

  // Fail loudly if navigation enhancement starts using browser-local storage.
  let storageAccesses = 0;
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    get() {
      storageAccesses++;
      throw new Error("localStorage is outside this contract");
    },
  });
  const dragListeners = [];
  const nativeAdd = window.EventTarget.prototype.addEventListener;
  window.EventTarget.prototype.addEventListener = function (type, ...args) {
    if (/^(drag|drop)/i.test(type)) dragListeners.push(type);
    return nativeAdd.call(this, type, ...args);
  };
  const cleanups = [];
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const cleanup of cleanups.reverse()) cleanup();
  }
  t.after(() => {
    dispose();
    window.close();
  });
  let registration;
  window.__ModuleLoader__ = {
    load(value) {
      registration = value;
    },
  };
  window.eval(source);
  assert.equal(registration.id, "dsh-integration-organizer");
  let renders = 0;
  const plugin = registration.factory((name) => {
    assert.equal(name, "react");
    return {
      createElement() {
        renders++;
        throw new Error("Contract tests must not render React UI");
      },
    };
  });
  const dictionaries = new Map();
  const subscribers = new Set();
  const slotRegistrations = [];
  let mutations = 0;
  const ctx = {
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") cleanups.push(cleanup);
    },
    locale: {
      register(ns, lang, values) {
        dictionaries.set(`${ns}:${lang}`, values);
        return () => dictionaries.delete(`${ns}:${lang}`);
      },
      bind(ns) {
        return (key) => dictionaries.get(`${ns}:en`)[key];
      },
      subscribe() {
        throw new Error("React UI must not subscribe");
      },
      getSnapshot() {
        return "en";
      },
    },
    configForms: {
      get(id) {
        assert.equal(id, "integration-organizer");
        return {
          getSnapshot: () => ({
            status: "ready",
            revision: "contract-revision-1",
            value: {},
            writable: true,
          }),
          subscribe(fn) {
            subscribers.add(fn);
            return () => subscribers.delete(fn);
          },
          async mutate() {
            mutations++;
            throw new Error("Navigation must not persist unsolicited changes");
          },
        };
      },
    },
    slots: {
      inject(name, fn) {
        assert.equal(name, "settings.section");
        const cleanup = fn();
        if (typeof cleanup === "function") cleanups.push(cleanup);
      },
      register(options, component) {
        slotRegistrations.push({ options, component });
        return () => slotRegistrations.pop();
      },
    },
  };
  plugin.apply(ctx);
  await eventually(
    () => nav.querySelectorAll(".io-nav-heading").length === 7,
    "real observer should enhance settings navigation",
  );
  assert.equal(slotRegistrations[0].options.id, "integration-organizer");
  assert.equal(typeof slotRegistrations[0].component, "function");
  assert.equal(renders, 0);
  t.after(() => {
    assert.equal(storageAccesses, 0, "no localStorage access");
    assert.deepEqual(dragListeners, [], "no drag/drop event wiring");
    assert.equal(
      document.querySelector('[draggable="true"], [ondragstart], [ondrop]'),
      null,
      "no draggable DOM or inline drag/drop handlers",
    );
    assert.equal(mutations, 0, "discovery does not write configuration");
  });
  return {
    window,
    document,
    nav,
    buttons,
    button,
    original,
    clicks,
    dispose,
    subscribers,
    codexHeading,
    heading: (id) => nav.querySelector(`[data-io-group="${id}"]`),
  };
}

test("narrow navigation is left native and wide navigation is restored after resize", async (t) => {
  const f = await fixture(t);
  Object.defineProperty(f.window, "innerWidth", {
    configurable: true,
    value: 767,
  });
  f.window.dispatchEvent(new f.window.Event("resize"));
  await eventually(
    () => !f.nav.hasAttribute("data-io-nav"),
    "narrow mode should release navigation",
  );
  assert.equal(f.nav.querySelector(".io-nav-heading"), null);
  Object.defineProperty(f.window, "innerWidth", {
    configurable: true,
    value: 768,
  });
  f.window.dispatchEvent(new f.window.Event("resize"));
  await eventually(
    () => f.nav.querySelectorAll(".io-nav-heading").length === 7,
    "wide mode should rebind",
  );
});

test("actual navigation nodes and their original click handlers are preserved", async (t) => {
  const f = await fixture(t);
  for (const [id, el] of f.buttons) {
    assert.equal(f.nav.querySelector(`[data-io-entry="${id}"]`), el);
    assert.equal(el.parentElement, f.nav);
    el.click();
  }
  assert.deepEqual(f.clicks, [...f.buttons.keys()]);
  assert.equal(
    f.codexHeading.parentElement,
    f.nav,
    "existing host decorations are not deleted",
  );
});

test("default groups impose the declared order without moving host DOM nodes", async (t) => {
  const f = await fixture(t);
  const expectedGroups = [
    ["personal", ["account", "general"]],
    ["ai", ["models", "agent-presets", "skills-manager"]],
    ["tools", ["mcp", "dsh-cli-workbench.settings"]],
    ["automation", ["scheduled-tasks"]],
    ["data", ["archive-manager"]],
    ["appearance", ["better-sidebar", "codex-ui", "integration-organizer"]],
    ["unassigned", []],
  ];
  expectedGroups.forEach(([group, ids], gi) => {
    assert.equal(f.heading(group).style.order, String(100 + gi * 10000));
    assert.match(f.heading(group).textContent, new RegExp(` · ${ids.length}$`));
    ids.forEach((id, i) => {
      assert.equal(f.buttons.get(id).style.order, String(101 + gi * 10000 + i));
      assert.equal(
        f.buttons.get(id).style.getPropertyPriority("order"),
        "important",
      );
    });
  });
  assert.deepEqual(
    [...f.nav.children].filter((el) => el.tagName === "BUTTON"),
    [...f.buttons.values()],
  );
});

test("new unknown navigation entries are observed and placed in Unassigned", async (t) => {
  const f = await fixture(t);
  const unknown = f.button(null, "Mystery bridge");
  f.nav.appendChild(unknown);
  await eventually(
    () => unknown.style.order === "60101",
    "new unknown entry receives unassigned order",
  );
  assert.equal(unknown.getAttribute("data-io-entry"), "label:Mystery bridge");
  assert.equal(f.heading("unassigned").textContent, "Unassigned · 1");
  unknown.click();
  assert.deepEqual(f.clicks, ["Mystery bridge"]);
});

test("removed entries disappear from counts and replacement nodes are rediscovered", async (t) => {
  const f = await fixture(t);
  f.buttons.get("scheduled-tasks").remove();
  await eventually(
    () => f.heading("automation").textContent === "Automation · 0",
    "removed entry leaves the live registry",
  );
  assert.equal(f.heading("automation").style.display, "none");
  const replacement = f.button("scheduled-tasks", "Scheduled tasks");
  f.nav.appendChild(replacement);
  await eventually(
    () => replacement.style.order === "30101",
    "replacement receives its original default group",
  );
  assert.equal(f.heading("automation").textContent, "Automation · 1");
  assert.equal(f.heading("automation").style.display, "flex");
  replacement.click();
  assert.deepEqual(f.clicks, ["scheduled-tasks"]);
});

test("settings navigation can be removed and reopened with a fresh host node", async (t) => {
  const f = await fixture(t);
  const parent = f.nav.parentElement;
  f.nav.remove();
  await eventually(
    () => !f.nav.hasAttribute("data-io-nav"),
    "detached navigation is cleaned up",
  );
  const newNav = f.document.createElement("div");
  newNav.className = "reopened-navList";
  const account = f.button("account", "Account");
  newNav.appendChild(account);
  parent.appendChild(newNav);
  await eventually(
    () => account.style.order === "101",
    "new settings navigation is discovered",
  );
  assert.equal(
    newNav.querySelector('[data-io-group="personal"]').textContent,
    "Personal · 1",
  );
  account.click();
  assert.deepEqual(f.clicks, ["account"]);
});

test("important order wins over subsequent Codex-style normal inline order writes", async (t) => {
  const f = await fixture(t);
  const codex = f.buttons.get("codex-ui");
  codex.style.setProperty("order", "-999");
  await eventually(
    () =>
      codex.style.order === "50102" &&
      codex.style.getPropertyPriority("order") === "important",
    "observer repairs competing normal order writes",
  );
  assert.equal(f.window.getComputedStyle(codex).order, "50102");
});

test("search-style display hiding updates visible group counts and can recover", async (t) => {
  const f = await fixture(t);
  const models = f.buttons.get("models");
  models.style.display = "none";
  await eventually(
    () => f.heading("ai").textContent === "AI configuration · 2",
    "hidden entry is excluded from visible count",
  );
  assert.equal(
    models.style.display,
    "none",
    "enhancement does not undo host search filtering",
  );
  f.buttons.get("agent-presets").style.display = "none";
  f.buttons.get("skills-manager").style.display = "none";
  await eventually(
    () => f.heading("ai").style.display === "none",
    "empty filtered group heading is hidden",
  );
  models.style.removeProperty("display");
  await eventually(
    () =>
      f.heading("ai").textContent === "AI configuration · 1" &&
      f.heading("ai").style.display === "flex",
    "visible count recovers",
  );
});

test("dispose removes owned headings/styles, restores original order and stops observers", async (t) => {
  const f = await fixture(t);
  assert.equal(f.document.head.querySelectorAll("style").length, 1);
  f.dispose();
  assert.equal(f.document.head.querySelectorAll("style").length, 0);
  assert.equal(
    f.nav.querySelectorAll(".io-nav-heading, .io-nav-status").length,
    0,
  );
  assert.equal(f.nav.hasAttribute("data-io-nav"), false);
  assert.equal(f.subscribers.size, 0);
  for (const [el, [order, priority]] of f.original) {
    assert.equal(el.style.getPropertyValue("order"), order);
    assert.equal(el.style.getPropertyPriority("order"), priority);
    assert.equal(el.hasAttribute("data-io-entry"), false);
  }
  assert.equal(f.codexHeading.parentElement, f.nav);
  const later = f.button(null, "After disposal");
  f.nav.appendChild(later);
  await new Promise((resolve) => setTimeout(resolve, 70));
  assert.equal(later.hasAttribute("data-io-entry"), false);
  assert.equal(later.style.order, "");
  assert.equal(f.nav.querySelector(".io-nav-heading"), null);
});
