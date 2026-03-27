import { UserRole } from '../enums/user-roles.enum';

export interface CurrentUser {
  id: string; // ID del usuario
  roles: UserRole[]; // Rol único del usuario
  branch_office_id?: string; // ID de la sucursal principal del usuario
  allowed_branches?: string[]; // Sucursales a las que tiene acceso
  assigned_client_ids?: string[]; // ✅ NUEVO: Clientes asignados al usuario
  iat?: number; // Fecha de creación del token
  exp?: number; // Fecha de expiración del token
}
