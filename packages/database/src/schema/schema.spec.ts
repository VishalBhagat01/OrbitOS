import { describe, expect, it } from "vitest";
import { getTableColumns } from "drizzle-orm";
import * as schema from "./index";

describe("Database Schema Foundation (Phase 1)", () => {
  it("exports all mandatory core entities", () => {
    // Tenancy & Membership
    expect(schema.tenants).toBeDefined();
    expect(schema.tenantMemberships).toBeDefined();

    // Company & Membership
    expect(schema.companies).toBeDefined();
    expect(schema.companyMemberships).toBeDefined();

    // Identity & Auth
    expect(schema.users).toBeDefined();
    expect(schema.refreshTokens).toBeDefined();
    expect(schema.userMfa).toBeDefined();
    expect(schema.mfaBackupCodes).toBeDefined();
    expect(schema.userSessions).toBeDefined();

    // RBAC
    expect(schema.roles).toBeDefined();
    expect(schema.permissions).toBeDefined();
    expect(schema.rolePermissions).toBeDefined();
    expect(schema.userRoles).toBeDefined();

    // Agent Registry
    expect(schema.agents).toBeDefined();
    expect(schema.agentVersions).toBeDefined();
    expect(schema.agentCapabilities).toBeDefined();
    expect(schema.agentToolPermissions).toBeDefined();
  });

  it("enforces tenantId column across all tenant-owned tables for RLS", () => {
    const tenantOwnedTables = [
      { name: "companies", table: schema.companies },
      { name: "companyMemberships", table: schema.companyMemberships },
      { name: "tenantMemberships", table: schema.tenantMemberships },
      { name: "roles", table: schema.roles },
      { name: "rolePermissions", table: schema.rolePermissions },
      { name: "userRoles", table: schema.userRoles },
      { name: "agents", table: schema.agents },
      { name: "agentVersions", table: schema.agentVersions },
      { name: "agentCapabilities", table: schema.agentCapabilities },
      { name: "agentToolPermissions", table: schema.agentToolPermissions },
    ];

    for (const { name, table } of tenantOwnedTables) {
      const columns = getTableColumns(table);
      expect(
        columns.tenantId,
        `Table ${name} must have a tenantId column for direct RLS enforcement`
      ).toBeDefined();
    }
  });

  it("enforces user_id foreign keys across authentication entities", () => {
    const authTables = [
      { name: "refreshTokens", table: schema.refreshTokens },
      { name: "userMfa", table: schema.userMfa },
      { name: "mfaBackupCodes", table: schema.mfaBackupCodes },
      { name: "userSessions", table: schema.userSessions },
    ];

    for (const { name, table } of authTables) {
      const columns = getTableColumns(table);
      expect(
        columns.userId,
        `Auth table ${name} must have a userId column`
      ).toBeDefined();
    }
  });

  it("validates refreshTokens schema has token family and status columns", () => {
    const columns = getTableColumns(schema.refreshTokens);
    expect(columns.familyId).toBeDefined();
    expect(columns.tokenHash).toBeDefined();
    expect(columns.status).toBeDefined();
    expect(columns.expiresAt).toBeDefined();
  });

  it("withTenantContext rejects missing or empty tenantId", async () => {
    const { withTenantContext } = await import("../tenant-context.js");
    await expect(withTenantContext("", async () => "result")).rejects.toThrow(
      "Tenant ID is required"
    );
  });
});
