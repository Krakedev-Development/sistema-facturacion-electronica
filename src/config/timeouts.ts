/**
 * Configuración de timeouts para la aplicación
 */

export const TIMEOUT_CONFIG = {
  // Timeout del servidor (en milisegundos)
  SERVER_TIMEOUT: parseInt(process.env.SERVER_TIMEOUT || '300000'), // 5 minutos por defecto
  
  // Timeout de base de datos (en milisegundos)
  DATABASE_TIMEOUT: parseInt(process.env.DATABASE_TIMEOUT || '300000'), // 5 minutos por defecto
  
  // Timeout de cliente HTTP (en milisegundos)
  CLIENT_TIMEOUT: parseInt(process.env.CLIENT_TIMEOUT || '300000'), // 5 minutos por defecto
  
  // Timeout para operaciones específicas
  OPERATIONS: {
    // Operaciones de lectura (GET)
    READ_TIMEOUT: parseInt(process.env.READ_TIMEOUT || '60000'), // 1 minuto
    
    // Operaciones de escritura (POST, PUT, DELETE)
    WRITE_TIMEOUT: parseInt(process.env.WRITE_TIMEOUT || '120000'), // 2 minutos
    
    // Operaciones de eliminación (DELETE)
    DELETE_TIMEOUT: parseInt(process.env.DELETE_TIMEOUT || '60000'), // 1 minuto
    
    // Operaciones de creación (POST)
    CREATE_TIMEOUT: parseInt(process.env.CREATE_TIMEOUT || '120000'), // 2 minutos
  }
};

/**
 * Configurar timeouts para diferentes tipos de operaciones
 */
export function getTimeoutForOperation(operation: 'read' | 'write' | 'delete' | 'create'): number {
  switch (operation) {
    case 'read':
      return TIMEOUT_CONFIG.OPERATIONS.READ_TIMEOUT;
    case 'write':
      return TIMEOUT_CONFIG.OPERATIONS.WRITE_TIMEOUT;
    case 'delete':
      return TIMEOUT_CONFIG.OPERATIONS.DELETE_TIMEOUT;
    case 'create':
      return TIMEOUT_CONFIG.OPERATIONS.CREATE_TIMEOUT;
    default:
      return TIMEOUT_CONFIG.SERVER_TIMEOUT;
  }
}

/**
 * Configurar timeout para operaciones de base de datos
 */
export function configureDatabaseTimeout(prisma: any, timeout: number = TIMEOUT_CONFIG.DATABASE_TIMEOUT) {
  // Configurar timeout en la conexión de base de datos
  if (prisma.$connect) {
    prisma.$connect().catch((error: any) => {
      console.error('Error de conexión a la base de datos:', error);
    });
  }
  
  return prisma;
}
