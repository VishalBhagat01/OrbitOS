import { Module } from "@nestjs/common";
import { TenantController } from "./tenant.controller";
import { TenantService } from "./tenant.service";
import { TenantRepository } from "./tenant.repository";
import { TenantGuard } from "../../common/guards/tenant.guard";
import { AuthenticationGuard } from "../../common/guards/auth.guard";

@Module({
  controllers: [TenantController],
  providers: [TenantService, TenantRepository, TenantGuard, AuthenticationGuard],
  exports: [TenantService, TenantRepository, TenantGuard],
})
export class TenantModule {}

