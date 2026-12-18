const { test } = require("node:test");
const assert = require("node:assert/strict");
test("Host schema survives DSH form serialization and validates layout boundaries", async () => {
  const { Config } = await import("../index.js");
  const { default: z } = await import("@deepseek-ai/schemastery");
  assert.doesNotThrow(() => Config({}));
  // DSH volatileForm reconstructs schemas after toJSON(). Callbacks cannot be transported.
  const serialized = JSON.parse(JSON.stringify(Config.toJSON()));
  const restored = new z(serialized);
  const good = () => ({
    version: 1,
    groups: [{ id: "unassigned", name: "Other", items: [] }],
  });
  assert.doesNotThrow(() => restored({ layout: good() }));
  for (const mutate of [
    (v) => (v.version = 2),
    (v) => (v.groups[0].name = "x".repeat(61)),
    (v) => (v.groups = Array.from({length:101},()=>({id:'a',name:'A',items:[]}))),
  ]) {
    const value = good();
    mutate(value);
    assert.throws(() => restored({ layout: value }));
  }
});
