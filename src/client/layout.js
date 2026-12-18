export const aliases = [
  [
    "account",
    /^(账号|账户|余额|账号与余额|account|balance|account and balance)$/i,
  ],
  [
    "general",
    /^(通用|通用设置|常规|偏好|general|general settings|preferences)$/i,
  ],
  ["models", /^(模型|models)$/i],
  ["agent-presets", /^(agent 预设|agent presets)$/i],
  ["skills-manager", /^(技能|skills)$/i],
  ["mcp", /^(mcp 管理|mcp manager|mcp)$/i],
  ["scheduled-tasks", /^(定时任务|scheduled tasks)$/i],
  ["archive-manager", /^(归档会话|archived sessions|归档|archive)$/i],
  ["dsh-cli-workbench.settings", /^cli workbench( 设置| settings)?$/i],
  ["better-sidebar", /^(侧边卡片|侧边卡片设置|side card|sidebar cards)$/i],
  ["codex-ui", /^codex ui$/i],
  ["integration-organizer", /^(集成分类|integration organizer)$/i],
];
export const clone = (v) => JSON.parse(JSON.stringify(v));
export function validate(v) {
  if (
    !v ||
    v.version !== 1 ||
    !Array.isArray(v.groups) ||
    !v.groups.length ||
    v.groups.length > 100
  )
    throw Error("Invalid layout");
  const ids = new Set(),
    names = new Set(),
    items = new Set();
  for (const g of v.groups) {
    if (
      !g ||
      typeof g.id !== "string" ||
      !g.id ||
      ids.has(g.id) ||
      typeof g.name !== "string" ||
      !g.name.trim() ||
      g.name.length > 60 ||
      names.has(g.name.trim()) ||
      !Array.isArray(g.items)
    )
      throw Error("Invalid group name or identity");
    ids.add(g.id);
    names.add(g.name.trim());
    for (const id of g.items) {
      if (typeof id !== "string" || !id || items.has(id))
        throw Error("Duplicate entry");
      items.add(id);
    }
  }
  if (!ids.has("unassigned")) throw Error("Missing unassigned group");
  return v;
}
export function move(v, id, gid, before) {
  if (id === before) return;
  const dest = v.groups.find((g) => g.id === gid);
  if (!dest) return;
  for (const g of v.groups) g.items = g.items.filter((x) => x !== id);
  const pos = before ? dest.items.indexOf(before) : -1;
  dest.items.splice(pos < 0 ? dest.items.length : pos, 0, id);
}
