import z from "@deepseek-ai/schemastery";

// Keep this schema serializable: DSH sends its plain form to browser clients.
// Cross-group uniqueness is checked by the layout editor before submission.
const Group = z.object({
  id: z.string().min(1).max(512).required(),
  name: z.string().min(1).max(60).required(),
  items: z.array(z.string().min(1).max(1024).required()).max(2000).required(),
});
export const Config = z.object({
  layout: z
    .object({
      version: z.number().min(1).max(1),
      groups: z.array(Group).max(100),
    })
    .volatile(),
});
export function apply(ctx) {
  ctx.inject(["settings"], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber));
  });
}
