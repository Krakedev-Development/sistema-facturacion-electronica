import { roles_enum as UserRole } from '@prisma/client';
export { UserRole };

export const VALID_ROLES = Object.values(UserRole);

export type RoleName = keyof typeof UserRole;
