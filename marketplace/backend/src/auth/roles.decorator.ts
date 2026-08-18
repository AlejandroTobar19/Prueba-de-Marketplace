import { SetMetadata } from '@nestjs/common';

// DECISIÓN: en vez de poner `if (user.role !== 'VENDOR') throw ...` dentro
// de cada método del controller (repetitivo y fácil de olvidar en un
// endpoint nuevo), usamos un decorator declarativo + un Guard centralizado
// (ver roles.guard.ts). Así, con solo escribir @Roles('VENDOR') arriba de
// un método, queda protegido — no hay forma de "olvidarse" de escribir el if.
export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
