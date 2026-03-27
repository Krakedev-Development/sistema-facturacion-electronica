import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@MR_CHANGO/shared/auth/infrastructure/controllers/enums/user-roles.enum';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
