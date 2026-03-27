/**
 * Enum de roles del sistema
 */
export enum UserRole {
  SUPER_ADMINISTRADOR = 'SUPER_ADMIN',
  ADMINISTRADOR = 'ADMIN',
  CONTADOR = 'ACCOUNTANT',
  VENDEDOR = 'SALES',
  CLIENTE = 'USER'
}

/**
 * Mapeo de roles con descripciones
 */
export const ROLE_DESCRIPTIONS = {
  [UserRole.SUPER_ADMINISTRADOR]: 'Super Administrador - Acceso completo al sistema',
  [UserRole.ADMINISTRADOR]: 'Administrador - Gestión de empresa y usuarios',
  [UserRole.CONTADOR]: 'Contador - Gestión contable y facturación',
  [UserRole.VENDEDOR]: 'Vendedor - Gestión de ventas y clientes',
  [UserRole.CLIENTE]: 'Cliente - Solo consulta de sus facturas'
};
