import { describe, expect, it, vi, beforeEach } from "vitest";
import { ForbiddenException, BadRequestException, ExecutionContext } from "@nestjs/common";
import { TenantGuard } from "./tenant.guard";
import type { DatabaseService } from "../../modules/database/database.service";

interface MockRequest {
  params: Record<string, string>;
  headers: Record<string, string>;
  user: Record<string, unknown> | null;
  tenantId?: string;
  tenantMembership?: unknown;
}

describe("TenantGuard (Tenant Isolation)", () => {
  let guard: TenantGuard;
  let mockDbService: {
    db: {
      select: ReturnType<typeof vi.fn>;
      from: ReturnType<typeof vi.fn>;
      where: ReturnType<typeof vi.fn>;
      limit: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    mockDbService = {
      db: {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        limit: vi.fn(),
      },
    };
    guard = new TenantGuard(mockDbService as unknown as DatabaseService);
  });

  const createMockContext = (
    params: Record<string, string> = {},
    headers: Record<string, string> = {},
    user: Record<string, unknown> | null = null
  ): ExecutionContext => {
    const request: MockRequest = {
      params,
      headers,
      user,
      tenantId: undefined,
      tenantMembership: undefined,
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({}),
      }),
    } as unknown as ExecutionContext;
  };

  it("throws BadRequestException when no tenant context is provided", async () => {
    const context = createMockContext({}, {}, { subject: "user-123" });
    await expect(guard.canActivate(context)).rejects.toThrow(
      BadRequestException
    );
  });

  it("throws ForbiddenException when user is unauthenticated", async () => {
    const context = createMockContext({ tenantId: "tenant-1" }, {}, null);
    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException
    );
  });

  it("throws ForbiddenException when user is NOT an active member of the tenant", async () => {
    mockDbService.db.limit.mockResolvedValue([]); // No active membership returned
    const context = createMockContext(
      { tenantId: "tenant-1" },
      {},
      { subject: "user-attacker" }
    );

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException
    );
  });

  it("allows access and sets tenantId when user is an active member", async () => {
    const activeMembership = {
      id: "membership-1",
      tenantId: "tenant-1",
      userId: "user-123",
      status: "active",
    };
    mockDbService.db.limit.mockResolvedValue([activeMembership]);

    const context = createMockContext(
      { tenantId: "tenant-1" },
      {},
      { subject: "user-123" }
    );

    const allowed = await guard.canActivate(context);
    expect(allowed).toBe(true);

    const req = context.switchToHttp().getRequest() as MockRequest;
    expect(req.tenantId).toBe("tenant-1");
    expect(req.tenantMembership).toEqual(activeMembership);
  });

  it("resolves tenantId from X-Tenant-Id header when not in params", async () => {
    const activeMembership = {
      id: "membership-2",
      tenantId: "tenant-header-2",
      userId: "user-456",
      status: "active",
    };
    mockDbService.db.limit.mockResolvedValue([activeMembership]);

    const context = createMockContext(
      {},
      { "x-tenant-id": "tenant-header-2" },
      { subject: "user-456" }
    );

    const allowed = await guard.canActivate(context);
    expect(allowed).toBe(true);

    const req = context.switchToHttp().getRequest() as MockRequest;
    expect(req.tenantId).toBe("tenant-header-2");
  });
});
