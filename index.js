import z from "@deepseek-ai/schemastery";

// DSH owns validation, persistence, revision conflicts and browser synchronization.
const Group = z.object({
  id: z.string().min(1).max(512).required(),
  name: z.string().min(1).max(60).required(),
  items: z.array(z.string().min(1).max(1024).required()).max(2000).required(),
});
export const Config = z.object({
  layout: z
    .transform(
      z.object({
        version: z.number().min(1).max(1).required(),
        groups: z.array(Group).min(1).max(100).required(),
      }),
      (value) => {
        // An absent layout resolves to an empty object; the Client supplies localized defaults.
        if (value.version === undefined && value.groups.length === 0)
          return value;
        const ids = new Set(),
          names = new Set(),
          items = new Set();
        for (const group of value.groups) {
          const name = group.name.trim();
          if (!name || ids.has(group.id) || names.has(name))
            throw new Error(
              "Group identities and names must be unique and nonempty",
            );
          ids.add(group.id);
          names.add(name);
          for (const item of group.items) {
            if (items.has(item))
              throw new Error("An entry can belong to only one group");
            items.add(item);
          }
        }
        if (!ids.has("unassigned"))
          throw new Error("The unassigned group is required");
        return value;
      },
      true,
    )
    .volatile(),
});
export function apply(ctx) {
  ctx.inject(["settings"], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber));
  });
}
