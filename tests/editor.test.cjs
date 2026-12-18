"use strict";

// React/jsdom integration tests of the Page registered by the real client.js.
// configForms and slot/locale services are test doubles, not a running DSH host.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { JSDOM } = require("jsdom");

const dom = new JSDOM(
  "<!doctype html><html><head></head><body></body></html>",
  { url: "http://localhost/" },
);
for (const key of [
  "window",
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "MutationObserver",
  "Event",
  "MouseEvent",
]) {
  globalThis[key] = dom.window[key];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Navigation scanning is outside these editor tests. Keep its animation frame
// scheduled without running an unrelated navigation adapter in the fixture.
let frameId = 0;
const frames = new Map();
globalThis.requestAnimationFrame = (fn) => {
  frames.set(++frameId, fn);
  return frameId;
};
globalThis.cancelAnimationFrame = (id) => frames.delete(id);
const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");
const source = fs.readFileSync(path.join(__dirname, "..", "client.js"), "utf8");

function layout(name = "Original") {
  return {
    version: 1,
    groups: [
      { id: "personal", name, items: ["account", "general"] },
      { id: "unassigned", name: "Unassigned", items: [] },
    ],
  };
}

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

async function mount(
  t,
  initial = {
    status: "ready",
    writable: true,
    revision: 17,
    value: { layout: layout() },
  },
) {
  let snapshot = initial;
  const subscribers = new Set();
  const cleanups = [];
  const calls = [];
  const pending = deferred();
  const form = {
    getSnapshot: () => snapshot,
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
    mutate(...args) {
      calls.push(args);
      return pending.promise;
    },
  };
  let Page;
  const dictionaries = {};
  const ctx = {
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") cleanups.push(cleanup);
    },
    configForms: {
      get(id) {
        assert.equal(id, "integration-organizer");
        return form;
      },
    },
    locale: {
      register(ns, language, dictionary) {
        dictionaries[language] = dictionary;
        return () => {};
      },
      bind: () => (key) => dictionaries.en[key] || key,
      subscribe: () => () => {},
      getSnapshot: () => "en",
    },
    slots: {
      inject(name, fn) {
        assert.equal(name, "settings.section");
        const cleanup = fn();
        if (typeof cleanup === "function") cleanups.push(cleanup);
      },
      register(metadata, component) {
        assert.equal(metadata.id, "integration-organizer");
        Page = component;
        return () => {};
      },
    },
  };
  window.confirm = () => true;
  window.__ModuleLoader__ = {
    load(module) {
      assert.equal(module.id, "dsh-integration-organizer");
      module
        .factory((id) => {
          assert.equal(id, "react");
          return React;
        })
        .apply(ctx);
    },
  };
  vm.runInThisContext(source, { filename: "client.js" });
  assert.equal(
    typeof Page,
    "function",
    "client.js registers its actual settings Page",
  );
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(React.createElement(Page)));
  t.after(async () => {
    await act(async () => root.unmount());
    cleanups.reverse().forEach((cleanup) => cleanup());
    container.remove();
    delete window.__ModuleLoader__;
    assert.equal(subscribers.size, 0, "configForms subscription disposed");
    assert.equal(frames.size, 0, "scheduled navigation scan disposed");
  });
  return {
    container,
    calls,
    input: () => container.querySelector("input"),
    button(text) {
      const button = [...container.querySelectorAll("button")].find(
        (node) => node.textContent === text,
      );
      assert.ok(button, `button exists: ${text}`);
      return button;
    },
    async click(button) {
      await act(async () => button.click());
    },
    async rename(name) {
      await act(async () => {
        const input = container.querySelector("input");
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(input, name);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    },
    async publish(next) {
      await act(async () => {
        snapshot = next;
        subscribers.forEach((fn) => fn());
      });
    },
    async resolve(ok) {
      await act(async () => pending.resolve(ok));
    },
    async reject(error) {
      await act(async () => pending.reject(error));
    },
    status: () => container.querySelector(".io-status").textContent,
  };
}

test("loading disables every editor control until the form has a revision", async (t) => {
  const ui = await mount(t, { status: "loading", writable: false, value: {} });
  const controls = [...ui.container.querySelectorAll("button, input, select")];
  assert.ok(controls.length > 10, "actual Page editor controls rendered");
  assert.deepEqual(
    controls
      .filter((node) => !node.disabled)
      .map((node) => node.getAttribute("aria-label") || node.textContent),
    [],
    "loading editor controls are disabled",
  );
  await ui.click(ui.button("New group"));
  assert.equal(ui.calls.length, 0);
  await ui.publish({
    status: "ready",
    writable: true,
    revision: 18,
    value: { layout: layout("Loaded") },
  });
  assert.equal(ui.input().value, "Loaded");
  assert.equal(ui.input().disabled, false);
  await ui.rename("Editable");
  assert.equal(ui.input().value, "Editable");
  assert.equal(ui.status(), "Unsaved changes.");
});

test("save passes the draft base revision and awaits persistence before reporting success", async (t) => {
  const ui = await mount(t);
  await ui.rename("  My group  ");
  await ui.click(ui.button("Save and apply"));
  assert.equal(ui.calls.length, 1);
  const [operations, expected] = ui.calls[0];
  assert.equal(expected, 17);
  assert.deepEqual(operations, [
    { op: "set", path: ["layout"], value: layout("My group") },
  ]);
  assert.equal(ui.button("Saving…").disabled, true);
  assert.doesNotMatch(ui.status(), /Saved and applied/);
  assert.equal(
    ui.input().value,
    "  My group  ",
    "pending save retains the current draft",
  );
  await ui.publish({
    status: "ready",
    writable: true,
    revision: 18,
    value: { layout: layout("My group") },
  });
  assert.doesNotMatch(
    ui.status(),
    /Saved and applied/,
    "subscription alone is not mutation completion",
  );
  await ui.resolve(true);
  assert.equal(ui.status(), "Saved and applied to real navigation");
  assert.equal(ui.input().value, "My group");
  assert.equal(ui.button("Save and apply").disabled, true);
  await ui.rename("Second save");
  await ui.click(ui.button("Save and apply"));
  assert.equal(
    ui.calls[1][1],
    18,
    "next edit uses the acknowledged remote revision",
  );
});

test("a revision conflict preserves the local draft and its original base", async (t) => {
  const ui = await mount(t);
  await ui.rename("My unsaved group");
  await ui.publish({
    status: "ready",
    writable: true,
    revision: 23,
    value: { layout: layout("Remote group") },
  });
  await ui.click(ui.button("Save and apply"));
  assert.equal(
    ui.calls[0][1],
    17,
    "dirty draft is compared against its original revision",
  );
  await ui.resolve(false);
  assert.match(ui.status(), /Another page changed the layout/);
  assert.equal(ui.input().value, "My unsaved group");
  assert.equal(
    ui.button("Save and apply").disabled,
    false,
    "conflicted draft remains dirty",
  );
  await ui.click(ui.button("Discard changes"));
  assert.equal(
    ui.input().value,
    "Remote group",
    "explicit discard accepts latest remote value",
  );
  assert.equal(ui.button("Save and apply").disabled, true);
});

test("discard and reset during an in-flight save cannot destroy the draft", async (t) => {
  const ui = await mount(t);
  await ui.rename("Keep this draft");
  await ui.click(ui.button("Save and apply"));
  await ui.click(ui.button("Discard changes"));
  await ui.click(ui.button("Reset draft"));
  assert.equal(ui.input().value, "Keep this draft");
  assert.equal(ui.calls.length, 1);
  await ui.reject(new Error("Offline test failure"));
  assert.equal(
    ui.input().value,
    "Keep this draft",
    "failed save leaves the recoverable draft intact",
  );
  assert.match(ui.status(), /Offline test failure/);
  assert.equal(ui.button("Save and apply").disabled, false);
});

test("form subscription refreshes a clean page but never overwrites a dirty draft", async (t) => {
  const ui = await mount(t);
  await ui.publish({
    status: "ready",
    writable: true,
    revision: 30,
    value: { layout: layout("Remote clean") },
  });
  assert.equal(ui.input().value, "Remote clean");
  await ui.rename("Local dirty");
  await ui.publish({
    status: "ready",
    writable: true,
    revision: 31,
    value: { layout: layout("Remote dirty") },
  });
  assert.equal(ui.input().value, "Local dirty");
  assert.equal(ui.status(), "Unsaved changes.");
  await ui.click(ui.button("Save and apply"));
  assert.equal(
    ui.calls[0][1],
    30,
    "remote updates do not advance the dirty draft base",
  );
  assert.equal(ui.calls[0][0][0].value.groups[0].name, "Local dirty");
  await ui.resolve(false);
});
