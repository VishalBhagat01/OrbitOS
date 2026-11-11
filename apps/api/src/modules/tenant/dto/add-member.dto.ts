import { z } from "zod";

export const addTenantMemberSchema = z.object({
  userId: z.string().uuid("userId must be a valid UUID"),
  status: z.enum(["invited", "active", "suspended"]).optional().default("invited"),
});

export type AddTenantMemberDto = z.infer<typeof addTenantMemberSchema>;

