const { test } = require("node:test");
const assert = require("node:assert/strict");
test("Host accepts missing config and valid layouts, rejects invalid version and duplicate identities", async () => {
  const { Config } = await import("../index.js");
  assert.doesNotThrow(() => Config({}));
  const good = () => ({
    version: 1,
    groups: [{ id: "unassigned", name: "Other", items: [] }],
  });
  assert.doesNotThrow(() => Config({ layout: good() }));
  for (const mutate of [
    (v) => (v.version = 2),
    (v) => (v.groups[0].name = " "),
    (v) => v.groups.push({ ...v.groups[0] }),
    (v) => (v.groups[0].id = "other"),
    (v) => (v.groups[0].items = ["x", "x"]),
    (v) => (v.groups[0].name = "x".repeat(61)),
  ]) {
    const v = good();
    mutate(v);
    assert.throws(() => Config({ layout: v }));
  }
});
