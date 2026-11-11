import { z } from "zod";

export const updateTenantSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  status: z.enum(["active", "suspended", "disabled"]).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export type UpdateTenantDto = z.infer<typeof updateTenantSchema>;

