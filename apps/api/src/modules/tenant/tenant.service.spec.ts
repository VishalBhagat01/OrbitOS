import { describe, expect, it, vi, beforeEach } from "vitest";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { TenantService } from "./tenant.service";
import type { TenantRepository, TenantEntity } from "./tenant.repository";

describe("TenantService", () => {
  let service: TenantService;
  let mockRepo: Partial<TenantRepository>;

  const mockTenant: TenantEntity = {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Acme Corp",
    slug: "acme-corp",
    status: "active",
    settings: { tier: "enterprise" },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockRepo = {
      findBySlug: vi.fn(),
      createTenant: vi.fn(),
      findById: vi.fn(),
      update: vi.fn(),
      findCompaniesByTenantId: vi.fn(),
      addMember: vi.fn(),
      listMembers: vi.fn(),
    };
    service = new TenantService(mockRepo as TenantRepository);
  });

  it("creates a tenant and associates owner user", async () => {
    vi.mocked(mockRepo.findBySlug!).mockResolvedValue(null);
    vi.mocked(mockRepo.createTenant!).mockResolvedValue(mockTenant);

    const result = await service.createTenant(
      { name: "Acme Corp", slug: "acme-corp", settings: { tier: "enterprise" } },
      "user-123"
    );

    expect(result).toEqual(mockTenant);
    expect(mockRepo.findBySlug).toHaveBeenCalledWith("acme-corp");
    expect(mockRepo.createTenant).toHaveBeenCalledWith(
      { name: "Acme Corp", slug: "acme-corp", settings: { tier: "enterprise" } },
      "user-123"
    );
  });

  it("throws ConflictException when tenant slug is already taken", async () => {
    vi.mocked(mockRepo.findBySlug!).mockResolvedValue(mockTenant);

    await expect(
      service.createTenant(
        { name: "Acme Corp", slug: "acme-corp" },
        "user-123"
      )
    ).rejects.toThrow(ConflictException);
  });

  it("retrieves a tenant by id", async () => {
    vi.mocked(mockRepo.findById!).mockResolvedValue(mockTenant);

    const result = await service.getTenant(mockTenant.id);
    expect(result).toEqual(mockTenant);
    expect(mockRepo.findById).toHaveBeenCalledWith(mockTenant.id);
  });

  it("throws NotFoundException when tenant does not exist", async () => {
    vi.mocked(mockRepo.findById!).mockResolvedValue(null);

    await expect(service.getTenant("non-existent-id")).rejects.toThrow(
      NotFoundException
    );
  });

  it("updates tenant settings", async () => {
    vi.mocked(mockRepo.findById!).mockResolvedValue(mockTenant);
    const updatedTenant = { ...mockTenant, name: "Acme Global" };
    vi.mocked(mockRepo.update!).mockResolvedValue(updatedTenant);

    const result = await service.updateTenant(mockTenant.id, {
      name: "Acme Global",
    });

    expect(result.name).toBe("Acme Global");
    expect(mockRepo.update).toHaveBeenCalledWith(mockTenant.id, {
      name: "Acme Global",
    });
  });

  it("retrieves companies belonging to a tenant", async () => {
    vi.mocked(mockRepo.findById!).mockResolvedValue(mockTenant);
    const mockCompanies = [
      { id: "comp-1", tenantId: mockTenant.id, name: "Acme US" },
      { id: "comp-2", tenantId: mockTenant.id, name: "Acme IN" },
    ];
    vi.mocked(mockRepo.findCompaniesByTenantId!).mockResolvedValue(
      mockCompanies as unknown as Awaited<
        ReturnType<TenantRepository["findCompaniesByTenantId"]>
      >
    );

    const result = await service.getTenantCompanies(mockTenant.id);
    expect(result).toHaveLength(2);
    expect(mockRepo.findCompaniesByTenantId).toHaveBeenCalledWith(mockTenant.id);
  });
});
