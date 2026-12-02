import {
  applyDecorators,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Rol } from '../users/user.entity';
import { JwtAuthGuard, JwtPayload } from './jwt-auth.guard';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) { }

  canActivate(context: ExecutionContext): boolean {
    const requeridos = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requeridos || requeridos.length === 0) return true;

    const permitidos: string[] = requeridos;
    const rol = context.switchToHttp().getRequest<{ user?: JwtPayload }>().user?.rol;
    if (!rol || !permitidos.includes(rol)) {
      throw new ForbiddenException('No tiene permisos para realizar esta accion');
    }
    return true;
  }
}

// Uso: poner @Admin() encima de una ruta para que solo la use un administrador.
// Tambien la marca en Swagger con el candado (token) y las respuestas 401 y 403.
export const Admin = () =>
  applyDecorators(
    Roles(Rol.ADMIN),
    UseGuards(JwtAuthGuard, RolesGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Falta el token o esta vencido' }),
    ApiForbiddenResponse({ description: 'Solo para administradores' }),
  );