import { describe, expect, it, vi, beforeEach } from "vitest";
import { UnauthorizedException, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthenticationGuard } from "./auth.guard";

describe("AuthenticationGuard", () => {
  let guard: AuthenticationGuard;
  let mockReflector: Partial<Reflector>;

  beforeEach(() => {
    mockReflector = {
      getAllAndOverride: vi.fn(),
    };
    guard = new AuthenticationGuard(mockReflector as Reflector);
  });

  const createMockContext = (
    headers: Record<string, string> = {}
  ): ExecutionContext => {
    const request = {
      headers,
      user: undefined,
    };

    return {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({}),
      }),
    } as unknown as ExecutionContext;
  };

  it("allows access when route is decorated with @Public", () => {
    vi.mocked(mockReflector.getAllAndOverride!).mockReturnValue(true);
    const context = createMockContext();

    expect(guard.canActivate(context)).toBe(true);
  });

  it("throws UnauthorizedException when Authorization header is missing", () => {
    vi.mocked(mockReflector.getAllAndOverride!).mockReturnValue(false);
    const context = createMockContext({});

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });

  it("throws UnauthorizedException when Authorization header does not start with Bearer", () => {
    vi.mocked(mockReflector.getAllAndOverride!).mockReturnValue(false);
    const context = createMockContext({ authorization: "Basic 12345" });

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });

  it("parses valid base64 payload token and attaches user to request", () => {
    vi.mocked(mockReflector.getAllAndOverride!).mockReturnValue(false);

    const tokenPayload = {
      userId: "user-123",
      tenantId: "tenant-abc",
      roles: ["admin"],
      permissions: ["tenant:read", "tenant:update"],
      email: "admin@example.com",
    };

    const token = `header.${Buffer.from(JSON.stringify(tokenPayload)).toString(
      "base64url"
    )}.signature`;

    const context = createMockContext({ authorization: `Bearer ${token}` });

    const allowed = guard.canActivate(context);
    expect(allowed).toBe(true);

    const req = context.switchToHttp().getRequest() as {
      user?: {
        subject: string;
        tenantId?: string;
        permissions?: readonly string[];
      };
    };
    expect(req.user).toBeDefined();
    expect(req.user?.subject).toBe("user-123");
    expect(req.user?.tenantId).toBe("tenant-abc");
    expect(req.user?.permissions).toContain("tenant:read");
  });
});
