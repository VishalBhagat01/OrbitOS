import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import type { AuthenticatedPrincipal } from "@orbit/auth";
import { AuthenticationGuard } from "../../common/guards/auth.guard";
import { TenantGuard } from "../../common/guards/tenant.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { TenantService } from "./tenant.service";
import {
  createTenantSchema,
  type CreateTenantDto,
} from "./dto/create-tenant.dto";
import {
  updateTenantSchema,
  type UpdateTenantDto,
} from "./dto/update-tenant.dto";
import {
  addTenantMemberSchema,
  type AddTenantMemberDto,
} from "./dto/add-member.dto";

@Controller("api/v1/tenants")
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Post()
  @UseGuards(AuthenticationGuard)
  @UsePipes(new ZodValidationPipe(createTenantSchema))
  async createTenant(
    @Body() dto: CreateTenantDto,
    @CurrentUser() user: AuthenticatedPrincipal
  ) {
    return this.tenantService.createTenant(dto, user.subject);
  }

  @Get(":tenantId")
  @UseGuards(AuthenticationGuard, TenantGuard)
  async getTenant(@Param("tenantId") tenantId: string) {
    return this.tenantService.getTenant(tenantId);
  }

  @Patch(":tenantId")
  @UseGuards(AuthenticationGuard, TenantGuard)
  @UsePipes(new ZodValidationPipe(updateTenantSchema))
  async updateTenant(
    @Param("tenantId") tenantId: string,
    @Body() dto: UpdateTenantDto
  ) {
    return this.tenantService.updateTenant(tenantId, dto);
  }

  @Get(":tenantId/companies")
  @UseGuards(AuthenticationGuard, TenantGuard)
  async getCompanies(@Param("tenantId") tenantId: string) {
    return this.tenantService.getTenantCompanies(tenantId);
  }

  @Post(":tenantId/members")
  @UseGuards(AuthenticationGuard, TenantGuard)
  @UsePipes(new ZodValidationPipe(addTenantMemberSchema))
  async addMember(
    @Param("tenantId") tenantId: string,
    @Body() dto: AddTenantMemberDto
  ) {
    return this.tenantService.addMember(tenantId, dto);
  }

  @Get(":tenantId/members")
  @UseGuards(AuthenticationGuard, TenantGuard)
  async listMembers(@Param("tenantId") tenantId: string) {
    return this.tenantService.listMembers(tenantId);
  }
}

