import { z } from "zod";

export const createTenantSchema = z.object({
  name: z.string().min(2).max(255),
  slug: z
    .string()
    .min(2)
    .max(100)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase alphanumeric with hyphens"
    ),
  settings: z.record(z.string(), z.unknown()).optional().default({}),
});

export type CreateTenantDto = z.input<typeof createTenantSchema>;
export type CreateTenantParsedDto = z.infer<typeof createTenantSchema>;
