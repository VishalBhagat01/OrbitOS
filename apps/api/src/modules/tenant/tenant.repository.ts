import { Injectable } from "@nestjs/common";
import { and, eq, sql } from "drizzle-orm";
import {
  tenants,
  tenantMemberships,
  companies,
  type DbTransaction,
} from "@orbit/database";
import { DatabaseService } from "../database/database.service";
import type { CreateTenantDto } from "./dto/create-tenant.dto";
import type { UpdateTenantDto } from "./dto/update-tenant.dto";

export interface TenantEntity {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended" | "disabled";
  settings: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class TenantRepository {
  constructor(private readonly dbService: DatabaseService) {}

  async createTenant(
    dto: CreateTenantDto,
    ownerUserId: string
  ): Promise<TenantEntity> {
    return this.dbService.db.transaction(async (tx: DbTransaction) => {
      // 1. Create tenant record
      const [newTenant] = await tx
        .insert(tenants)
        .values({
          name: dto.name,
          slug: dto.slug,
          settings: dto.settings ?? {},
          status: "active",
        })
        .returning();

      if (!newTenant) {
        throw new Error("Failed to create tenant record");
      }

      // 2. Establish tenant context transaction-locally
      await tx.execute(
        sql`SELECT set_config('app.current_tenant', ${newTenant.id}, true)`
      );

      // 3. Associate owner user as initial active member
      await tx.insert(tenantMemberships).values({
        tenantId: newTenant.id,
        userId: ownerUserId,
        status: "active",
        joinedAt: new Date(),
      });

      return newTenant as TenantEntity;
    });
  }

  async findById(tenantId: string): Promise<TenantEntity | null> {
    return this.dbService.withTenantContext(tenantId, async (tx) => {
      const [tenant] = await tx
        .select()
        .from(tenants)
        .where(eq(tenants.id, tenantId))
        .limit(1);

      return (tenant as TenantEntity) || null;
    });
  }

  async findBySlug(slug: string): Promise<TenantEntity | null> {
    const [tenant] = await this.dbService.db
      .select()
      .from(tenants)
      .where(eq(tenants.slug, slug))
      .limit(1);

    return (tenant as TenantEntity) || null;
  }

  async update(
    tenantId: string,
    dto: UpdateTenantDto
  ): Promise<TenantEntity | null> {
    return this.dbService.withTenantContext(tenantId, async (tx) => {
      const updateData: Record<string, unknown> = {
        updatedAt: new Date(),
      };

      if (dto.name !== undefined) updateData.name = dto.name;
      if (dto.status !== undefined) updateData.status = dto.status;
      if (dto.settings !== undefined) updateData.settings = dto.settings;

      const [updated] = await tx
        .update(tenants)
        .set(updateData)
        .where(eq(tenants.id, tenantId))
        .returning();

      return (updated as TenantEntity) || null;
    });
  }

  async findCompaniesByTenantId(tenantId: string) {
    return this.dbService.withTenantContext(tenantId, async (tx) => {
      return tx
        .select()
        .from(companies)
        .where(eq(companies.tenantId, tenantId));
    });
  }

  async addMember(
    tenantId: string,
    userId: string,
    status: "invited" | "active" | "suspended" = "invited"
  ) {
    return this.dbService.withTenantContext(tenantId, async (tx) => {
      const [membership] = await tx
        .insert(tenantMemberships)
        .values({
          tenantId,
          userId,
          status,
          joinedAt: status === "active" ? new Date() : null,
        })
        .returning();

      return membership;
    });
  }

  async listMembers(tenantId: string) {
    return this.dbService.withTenantContext(tenantId, async (tx) => {
      return tx
        .select()
        .from(tenantMemberships)
        .where(eq(tenantMemberships.tenantId, tenantId));
    });
  }

  async findMembership(tenantId: string, userId: string) {
    const [membership] = await this.dbService.db
      .select()
      .from(tenantMemberships)
      .where(
        and(
          eq(tenantMemberships.tenantId, tenantId),
          eq(tenantMemberships.userId, userId)
        )
      )
      .limit(1);

    return membership || null;
  }
}
