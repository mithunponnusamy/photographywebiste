import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colors must be hex like #f97316");

export const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Name is required").max(40, "Name is too long"),
  accentFrom: hex,
  accentTo: hex,
});
