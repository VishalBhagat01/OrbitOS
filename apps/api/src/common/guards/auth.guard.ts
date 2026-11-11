import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { AuthenticatedPrincipal } from "@orbit/auth";
import { IS_PUBLIC_KEY } from "../decorators/public.decorator";

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Missing or invalid authorization token",
      });
    }

    const token = authHeader.substring(7);

    try {
      // In Phase 1 Step 2, token can be parsed from standard payload
      // In Step 3, Jose JWT verification is wired in IdentityManager
      const user = this.resolvePrincipal(token);
      request.user = user;
      return true;
    } catch {
      throw new UnauthorizedException({
        code: "INVALID_TOKEN",
        message: "Invalid or expired authorization token",
      });
    }
  }

  private resolvePrincipal(token: string): AuthenticatedPrincipal {
    try {
      // Attempt JWT/base64 payload decode
      const parts = token.split(".");
      if (parts.length === 3 && typeof parts[1] === "string") {
        const payloadJson = Buffer.from(parts[1], "base64url").toString("utf-8");
        const payload = JSON.parse(payloadJson);
        return {
          subject: payload.sub || payload.userId,
          tenantId: payload.tid || payload.tenantId,
          companyId: payload.cid || payload.companyId,
          roles: payload.roles || [],
          permissions: payload.permissions || [],
          email: payload.email,
        };
      }

      // Fallback for JSON string token (e.g. in development/tests)
      const parsed = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
      return {
        subject: parsed.sub || parsed.userId,
        tenantId: parsed.tid || parsed.tenantId,
        companyId: parsed.cid || parsed.companyId,
        roles: parsed.roles || [],
        permissions: parsed.permissions || [],
        email: parsed.email,
      };
    } catch {
      throw new UnauthorizedException("Malformed token");
    }
  }
}
