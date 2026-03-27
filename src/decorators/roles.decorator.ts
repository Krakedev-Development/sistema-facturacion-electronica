/**
 * Decorador para especificar roles permitidos en un endpoint
 * @param roles - Array de roles que pueden acceder al endpoint
 */
export function Roles(...roles: string[]) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    // Guardar los roles en metadata del método
    if (!target.constructor._roles) {
      target.constructor._roles = {};
    }
    target.constructor._roles[propertyKey] = roles;
    
    return descriptor;
  };
}

/**
 * Decorador para endpoints que requieren autenticación (sin restricción de roles)
 */
export function RequireAuth(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  if (!target.constructor._roles) {
    target.constructor._roles = {};
  }
  target.constructor._roles[propertyKey] = ['authenticated'];
  
  return descriptor;
}

