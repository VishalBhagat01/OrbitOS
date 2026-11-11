import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { AuthenticatedPrincipal } from "@orbit/auth";

export const CurrentUser = createParamDecorator(
  (data: keyof AuthenticatedPrincipal | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as AuthenticatedPrincipal | undefined;
    if (!user) {
      return null;
    }
    return data ? user[data] : user;
  }
);

