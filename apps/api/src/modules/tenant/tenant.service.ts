import {
  Injectable,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { TenantRepository, type TenantEntity } from "./tenant.repository";
import type { CreateTenantDto } from "./dto/create-tenant.dto";
import type { UpdateTenantDto } from "./dto/update-tenant.dto";
import type { AddTenantMemberDto } from "./dto/add-member.dto";

@Injectable()
export class TenantService {
  constructor(private readonly tenantRepo: TenantRepository) {}

  async createTenant(
    dto: CreateTenantDto,
    ownerUserId: string
  ): Promise<TenantEntity> {
    const existing = await this.tenantRepo.findBySlug(dto.slug);
    if (existing) {
      throw new ConflictException({
        code: "TENANT_SLUG_EXISTS",
        message: `Tenant slug '${dto.slug}' is already taken`,
      });
    }

    return this.tenantRepo.createTenant(dto, ownerUserId);
  }

  async getTenant(tenantId: string): Promise<TenantEntity> {
    const tenant = await this.tenantRepo.findById(tenantId);
    if (!tenant) {
      throw new NotFoundException({
        code: "TENANT_NOT_FOUND",
        message: `Tenant with ID '${tenantId}' was not found`,
      });
    }
    return tenant;
  }

  async updateTenant(
    tenantId: string,
    dto: UpdateTenantDto
  ): Promise<TenantEntity> {
    // Ensure tenant exists
    await this.getTenant(tenantId);

    const updated = await this.tenantRepo.update(tenantId, dto);
    if (!updated) {
      throw new NotFoundException({
        code: "TENANT_NOT_FOUND",
        message: `Tenant with ID '${tenantId}' was not found`,
      });
    }
    return updated;
  }

  async getTenantCompanies(tenantId: string) {
    await this.getTenant(tenantId);
    return this.tenantRepo.findCompaniesByTenantId(tenantId);
  }

  async addMember(tenantId: string, dto: AddTenantMemberDto) {
    await this.getTenant(tenantId);
    return this.tenantRepo.addMember(tenantId, dto.userId, dto.status);
  }

  async listMembers(tenantId: string) {
    await this.getTenant(tenantId);
    return this.tenantRepo.listMembers(tenantId);
  }
}

