import { z } from "zod";

export const photoEditSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().max(120).optional(),
  caption: z.string().trim().max(1000).optional(),
  categoryId: z.string().optional(),
  featured: z.boolean(),
});
