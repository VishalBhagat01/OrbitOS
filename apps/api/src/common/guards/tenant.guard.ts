import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { tenantMemberships } from "@orbit/database";
import { DatabaseService } from "../../modules/database/database.service";

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly dbService: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Resolve tenantId from URL params, header, or user token
    const paramTenantId = request.params?.tenantId;
    const headerTenantId = request.headers["x-tenant-id"] as string | undefined;
    const tokenTenantId = user?.tenantId;

    const tenantId = paramTenantId || headerTenantId || tokenTenantId;

    if (!tenantId) {
      throw new BadRequestException({
        code: "TENANT_CONTEXT_REQUIRED",
        message: "Tenant context is required. Provide tenantId in URL or X-Tenant-Id header.",
      });
    }

    if (!user || !user.subject) {
      throw new ForbiddenException({
        code: "UNAUTHENTICATED",
        message: "Authenticated user context is required to verify tenant membership",
      });
    }

    // Never trust tenantId blindly: verify authenticated membership in the database
    const [membership] = await this.dbService.db
      .select()
      .from(tenantMemberships)
      .where(
        and(
          eq(tenantMemberships.tenantId, tenantId),
          eq(tenantMemberships.userId, user.subject),
          eq(tenantMemberships.status, "active")
        )
      )
      .limit(1);

    if (!membership) {
      throw new ForbiddenException({
        code: "TENANT_ACCESS_DENIED",
        message: "You are not an active member of this tenant",
      });
    }

    // Attach validated tenant context to request
    request.tenantId = tenantId;
    request.tenantMembership = membership;

    return true;
  }
}

