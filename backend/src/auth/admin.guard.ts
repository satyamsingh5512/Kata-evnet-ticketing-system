import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthenticatedUser } from './auth.guard.js';

const IS_ADMIN_ONLY = 'isAdminOnly';

export const AdminOnly = () => SetMetadata(IS_ADMIN_ONLY, true);

// Runs after AuthGuard, so request.user is already set on every non-public route.
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isAdminOnly = this.reflector.getAllAndOverride<boolean>(IS_ADMIN_ONLY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!isAdminOnly) return true;

    const { user } = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    if (user?.role !== 'ADMIN') throw new ForbiddenException('Only admins can do this');
    return true;
  }
}
