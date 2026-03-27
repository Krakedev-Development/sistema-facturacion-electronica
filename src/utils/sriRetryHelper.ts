/**
 * Helper para manejar reintentos en comunicación con SRI
 */

export interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
}

export class SriRetryHelper {
  private static defaultOptions: RetryOptions = {
    maxRetries: 3,
    baseDelay: 1000, // 1 segundo
    maxDelay: 10000, // 10 segundos
    backoffFactor: 2
  };

  /**
   * Ejecuta una función con reintentos automáticos
   */
  static async executeWithRetry<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {}
  ): Promise<T> {
    const config = { ...this.defaultOptions, ...options };
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= config.maxRetries!; attempt++) {
      try {
        console.log(`🔄 Intento ${attempt}/${config.maxRetries} de comunicación con SRI...`);
        
        const result = await operation();
        
        if (attempt > 1) {
          console.log(`✅ Comunicación con SRI exitosa en el intento ${attempt}`);
        }
        
        return result;
      } catch (error: any) {
        lastError = error;
        
        console.log(`❌ Intento ${attempt} falló:`, error.message);
        
        // Si es el último intento, no esperar
        if (attempt === config.maxRetries!) {
          break;
        }
        
        // Determinar si vale la pena reintentar
        if (this.shouldRetry(error)) {
          const delay = this.calculateDelay(attempt, config);
          console.log(`⏱️ Esperando ${delay}ms antes del siguiente intento...`);
          await this.sleep(delay);
        } else {
          console.log(`🚫 Error no recuperable, no se reintentará`);
          break;
        }
      }
    }
    
    throw lastError || new Error('Error desconocido en reintentos');
  }

  /**
   * Determina si un error es recuperable y vale la pena reintentar
   */
  private static shouldRetry(error: any): boolean {
    const retryableErrors = [
      'ECONNRESET',
      'ETIMEDOUT',
      'ECONNREFUSED',
      'ENOTFOUND',
      'ECONNABORTED'
    ];
    
    const retryableStatusCodes = [500, 502, 503, 504];
    
    // Reintentar por errores de conexión
    if (retryableErrors.includes(error.code)) {
      return true;
    }
    
    // Reintentar por códigos de estado específicos
    if (error.response && retryableStatusCodes.includes(error.response.status)) {
      return true;
    }
    
    // No reintentar por errores de validación o autenticación
    if (error.response && [400, 401, 403, 404].includes(error.response.status)) {
      return false;
    }
    
    return true;
  }

  /**
   * Calcula el delay para el siguiente intento (backoff exponencial)
   */
  private static calculateDelay(attempt: number, config: RetryOptions): number {
    const delay = config.baseDelay! * Math.pow(config.backoffFactor!, attempt - 1);
    return Math.min(delay, config.maxDelay!);
  }

  /**
   * Función de sleep
   */
  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Log de estadísticas de reintentos
   */
  static logRetryStats(attempts: number, totalTime: number, success: boolean): void {
    console.log('\n📊 ESTADÍSTICAS DE REINTENTOS:');
    console.log(`   Intentos realizados: ${attempts}`);
    console.log(`   Tiempo total: ${(totalTime / 1000).toFixed(2)}s`);
    console.log(`   Resultado: ${success ? '✅ Exitoso' : '❌ Fallido'}`);
    console.log('');
  }
}
