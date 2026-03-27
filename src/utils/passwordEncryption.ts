import * as crypto from 'crypto';

/**
 * Helper para encriptar y desencriptar contraseñas de certificados
 */
export class PasswordEncryption {
  private static readonly ALGORITHM = 'aes-256-cbc';
  private static readonly SECRET_KEY = process.env.CERTIFICATE_ENCRYPTION_KEY || 'default-secret-key-change-in-production';
  private static readonly IV_LENGTH = 16;

  /**
   * Encripta una contraseña
   */
  static encryptPassword(password: string): string {
    try {
      // Generar IV aleatorio
      const iv = crypto.randomBytes(this.IV_LENGTH);
      
      // Crear cipher con IV
      const cipher = crypto.createCipheriv(this.ALGORITHM, Buffer.from(this.SECRET_KEY, 'utf8').subarray(0, 32), iv);
      
      // Encriptar
      let encrypted = cipher.update(password, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      // Combinar IV + encrypted
      const combined = iv.toString('hex') + encrypted;
      
      return combined;
    } catch (error) {
      console.error('Error encriptando contraseña:', error);
      throw new Error('Error al encriptar la contraseña del certificado');
    }
  }

  /**
   * Desencripta una contraseña
   */
  static decryptPassword(encryptedPassword: string): string {
    try {
      // Extraer componentes
      const ivHex = encryptedPassword.substring(0, this.IV_LENGTH * 2);
      const encryptedHex = encryptedPassword.substring(this.IV_LENGTH * 2);
      
      const iv = Buffer.from(ivHex, 'hex');
      
      // Crear decipher con IV
      const decipher = crypto.createDecipheriv(this.ALGORITHM, Buffer.from(this.SECRET_KEY, 'utf8').subarray(0, 32), iv);
      
      // Desencriptar
      let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Error desencriptando contraseña:', error);
      throw new Error('Error al desencriptar la contraseña del certificado');
    }
  }

  /**
   * Verifica si una contraseña está encriptada
   */
  static isEncrypted(password: string): boolean {
    try {
      // Si es una cadena hexadecimal de longitud apropiada, probablemente está encriptada
      return /^[a-f0-9]+$/i.test(password) && password.length > 32;
    } catch {
      return false;
    }
  }

  /**
   * Obtiene la contraseña desencriptada (maneja tanto contraseñas encriptadas como no encriptadas)
   */
  static getDecryptedPassword(password: string): string {
    if (this.isEncrypted(password)) {
      return this.decryptPassword(password);
    }
    return password;
  }
}
