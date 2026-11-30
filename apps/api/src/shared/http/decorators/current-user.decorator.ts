import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '../guards/jwt-auth.guard';

// PATRÓN: Decorator - @CurrentUser() entrega el usuario autenticado como parámetro.
// DÓNDE: shared/http/decorators; se usa en los controllers.
// POR QUÉ: evita leer `req.user` a mano en cada endpoint.
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest<{ user: AuthUser }>().user;
});
