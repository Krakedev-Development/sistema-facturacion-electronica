import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'secret-key-change-me-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || 'refresh-secret-key-change-me-in-production';
const JWT_EXPIRES_IN = process.env.JWT_ACCESS_TOKEN_EXPIRATION || process.env.JWT_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_TOKEN_EXPIRATION || '7d';
const BCRYPT_ROUNDS = 12;

export interface JwtPayload {
  sub: string; // user id
  company_id?: string;
  role_id: string;
  email: string;
  identification?: string;
  iat?: number;
  exp?: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface UserAuthData {
  id_user: string;
  email: string;
  company_id?: string;
  role_id: string;
  code_role?: string | null;
  identification?: string;
  full_name: string;
  is_active: boolean;
}

/**
 * Genera hash de contraseña usando bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    return await bcrypt.hash(password, BCRYPT_ROUNDS);
  } catch (error) {
    throw new Error('Error al generar hash de contraseña');
  }
}

/**
 * Verifica contraseña contra hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch (error) {
    throw new Error('Error al verificar contraseña');
  }
}

/**
 * Genera Access Token JWT (vida corta - minutos)
 * Incluye: id y role
 */
export function generateAccessToken(userId: string, role: string | null): string {
  try {
    const payload = {
      id: userId,
      role: role,
    };
    const options: jwt.SignOptions = {
      issuer: 'facturacion-electronica',
      audience: 'facturacion-api',
      expiresIn: JWT_EXPIRES_IN as any,
    };
    return jwt.sign(payload, JWT_SECRET, options);
  } catch (error) {
    throw new Error('Error al generar access token JWT');
  }
}

/**
 * Genera Refresh Token JWT (vida larga - días/semanas)
 * Incluye: id y type
 */
export function generateRefreshToken(userId: string): string {
  try {
    const payload = {
      id: userId,
      type: 'refresh',
    };
    const options: jwt.SignOptions = {
      issuer: 'facturacion-electronica',
      audience: 'facturacion-api',
      expiresIn: JWT_REFRESH_EXPIRES_IN as any,
    };
    return jwt.sign(payload, JWT_REFRESH_SECRET, options);
  } catch (error) {
    throw new Error('Error al generar refresh token JWT');
  }
}

/**
 * Genera token JWT (método legacy - mantener para compatibilidad)
 * @deprecated Usar generateAccessToken en su lugar
 */
export function generateToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  try {
    const options: jwt.SignOptions = {
      issuer: 'facturacion-electronica',
      audience: 'facturacion-api'
    };
    if (JWT_EXPIRES_IN) {
      options.expiresIn = JWT_EXPIRES_IN as any;
    }
    return jwt.sign(payload as any, JWT_SECRET, options);
  } catch (error) {
    throw new Error('Error al generar token JWT');
  }
}

/**
 * Verifica Refresh Token
 */
export function verifyRefreshToken(token: string): { id: string; type: string } {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET, {
      issuer: 'facturacion-electronica',
      audience: 'facturacion-api'
    }) as any;
    
    if (decoded.type !== 'refresh') {
      throw new Error('Tipo de token inválido');
    }
    
    return { id: decoded.id, type: decoded.type };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Refresh token expirado');
    } else if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Refresh token inválido');
    } else {
      throw error;
    }
  }
}

/**
 * Verifica y decodifica Access Token JWT
 * Retorna el payload con id y role
 */
export function verifyAccessToken(token: string): { id: string; role: string | null } {
  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      issuer: 'facturacion-electronica',
      audience: 'facturacion-api'
    }) as any;
    
    // El access token debe tener 'id', si tiene 'sub' también lo aceptamos para compatibilidad
    const userId = decoded.id || decoded.sub;
    
    if (!userId) {
      throw new Error('Access token no contiene ID de usuario (id o sub)');
    }
    
    return {
      id: userId,
      role: decoded.role || null
    };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Access token expirado');
    } else if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Access token inválido');
    } else if (error instanceof Error) {
      throw error; // Re-lanzar errores de validación personalizados
    } else {
      throw new Error('Error al verificar access token');
    }
  }
}

/**
 * Verifica y decodifica token JWT (método legacy - mantener para compatibilidad)
 * @deprecated Usar verifyAccessToken en su lugar
 */
export function verifyToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, JWT_SECRET, {
      issuer: 'facturacion-electronica',
      audience: 'facturacion-api'
    }) as JwtPayload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expirado');
    } else if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Token inválido');
    } else {
      throw new Error('Error al verificar token');
    }
  }
}

/**
 * Extrae token del header Authorization
 * Acepta formatos: "Bearer <token>" o "bearer <token>" (case-insensitive)
 */
export function extractTokenFromHeader(authHeader: string | undefined): string {
  if (!authHeader) {
    throw new Error('Falta cabecera Authorization');
  }

  // Normalizar el header (trim y case-insensitive)
  const normalizedHeader = authHeader.trim();
  const parts = normalizedHeader.split(' ');
  
  if (parts.length !== 2) {
    throw new Error('Formato de Authorization inválido. Use: Authorization: Bearer <token>');
  }

  // Aceptar "Bearer" o "bearer" (case-insensitive)
  const bearerPrefix = parts[0].toLowerCase();
  if (bearerPrefix !== 'bearer') {
    throw new Error(`Formato de Authorization inválido. Esperado "Bearer", recibido "${parts[0]}". Use: Authorization: Bearer <token>`);
  }

  const token = parts[1].trim();
  if (!token) {
    throw new Error('Token vacío. Use: Authorization: Bearer <token>');
  }

  return token;
}

/**
 * Valida formato de email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Valida formato de contraseña (mínimo 6 caracteres)
 */
export function isValidPassword(password: string): boolean {
  return Boolean(password) && password.length >= 6;
}

/**
 * Genera contraseña temporal basada en identificación
 */
export function generateTemporaryPassword(identification: string): string {
  // Usar la identificación como contraseña temporal
  return identification;
}

/**
 * Valida datos de login
 */
export function validateLoginCredentials(credentials: LoginCredentials): { isValid: boolean; error?: string } {
  if (!credentials.email || !credentials.password) {
    return { isValid: false, error: 'Email y contraseña son obligatorios' };
  }

  if (!isValidEmail(credentials.email)) {
    return { isValid: false, error: 'Formato de email inválido' };
  }

  if (!isValidPassword(credentials.password)) {
    return { isValid: false, error: 'La contraseña debe tener al menos 6 caracteres' };
  }

  return { isValid: true };
}
