import { Request, Response } from 'express';
import { GenerateAccessKeyService } from '../services/generateAccessKeyService';
import { GenerateAccessKeyRequest, GenerateAccessKeyResponse } from '../types/api';
import { requireRoles } from '../middleware/roleAuthMiddleware';
import { UserRole } from '../enums/user-roles.enum';

/**
 * Controlador para generar clave de acceso
 */
export class GenerateAccessKeyController {
  private generateAccessKeyService: GenerateAccessKeyService;

  constructor() {
    this.generateAccessKeyService = new GenerateAccessKeyService();
  }

  /**
   * POST /api/v1/facturadorelectronico/helper/claveAcceso
   * Genera una clave de acceso válida para el SRI
   */
  async generateAccessKey(req: Request, res: Response): Promise<void> {
    try {
      console.info('🔑 Solicitud de generación de clave de acceso recibida');
      
      // Validar autenticación (deshabilitado por ahora)
      // const authHeader = req.headers.authorization;
      // if (!authHeader || !authHeader.startsWith('Bearer ')) {
      //   res.status(401).json({
      //     code: "401",
      //     status: "ERROR",
      //     message: "Token de autenticación requerido"
      //   });
      //   return;
      // }

      // Debug: Mostrar información del request
      console.log('🔍 DEBUG - Request body:', req.body);
      console.log('🔍 DEBUG - Request headers:', req.headers);
      console.log('🔍 DEBUG - Content-Type:', req.headers['content-type']);

      // Validar que se haya enviado el body
      if (!req.body || Object.keys(req.body).length === 0) {
        console.log('❌ No se recibió body o está vacío');
        res.status(400).json({
          code: "400",
          status: "ERROR",
          message: "Cuerpo de la solicitud requerido"
        });
        return;
      }

      // Procesar la solicitud - ahora acepta JSON directo sin wrapper
      const result: GenerateAccessKeyResponse = await this.generateAccessKeyService.generateAccessKey(req.body);

      // Convertir code a string y determinar HTTP status
      const httpStatusCode = result.status === "OK" ? 200 : parseInt(String(result.code));
      const responseWithStringCode = {
        ...result,
        code: String(result.code)
      };

      res.status(httpStatusCode).json(responseWithStringCode);

    } catch (error) {
      console.error('❌ Error en generateAccessKey controller:', error);
      
      res.status(500).json({
        code: "500",
        status: "ERROR",
        message: "Error interno del servidor"
      });
    }
  }

  /**
   * GET /api/access-key/health
   * Health check del endpoint
   */
  async healthCheck(req: Request, res: Response): Promise<void> {
    res.status(200).json({
      code: "200",
      status: "OK",
      message: "Servicio de generación de clave de acceso funcionando correctamente",
      data: {
        endpoint: "/api/access-key",
        method: "POST",
        description: "Genera una clave de acceso válida para el SRI",
        timestamp: new Date().toISOString()
      }
    });
  }
}

/**
 * Función helper para configurar las rutas del controlador
 */
export function setupGenerateAccessKeyRoutes(router: any): void {
  const controller = new GenerateAccessKeyController();

  // Ruta principal para generar clave de acceso
  router.post('/api/access-key', 
    requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.generateAccessKey(req, res)
  );

  // Ruta de health check
  router.get('/api/access-key/health', 
    requireRoles(UserRole.CLIENTE), (req: Request, res: Response) => controller.healthCheck(req, res)
  );
}

/*
DOCUMENTACIÓN DEL ENDPOINT:

ENDPOINT: POST /api/v1/facturadorelectronico/helper/claveAcceso

DESCRIPCIÓN:
Genera una clave de acceso válida para el SRI según los parámetros proporcionados.

AUTENTICACIÓN:
- Requerida: Bearer Token
- Header: Authorization: Bearer tu_token_aqui

PARÁMETROS DE ENTRADA (JSON):
{
  "origin": "Postman",
  "usrRequest": "usuario",
  "ipRequest": "192.168.1.1",
  "transactionIde": "uuid-unico",
  "payload": {
    "ruc": "1719329136001",
    "codeDocumentType": "01",
    "codeEnvironment": "1",
    "sequentialInvoice": "000000001",
    "pointCode": "001",
    "establishmentCode": "001",
    "emissionDate": "04/01/2025"
  }
}

RESPUESTA EXITOSA (200):
{
  "code": 200,
  "status": "OK",
  "message": "Proceso ejecutado correctamente",
  "data": "040120250117193291360011001001000000001876543211"
}

RESPUESTA DE ERROR (400):
{
  "code": 400,
  "status": "ERROR",
  "message": "Ocurrió un error al validar los valores de entrada: El campo ruc debe contener 13 números"
}

EJEMPLOS DE USO:

1. Con cURL:
curl -X POST http://localhost:3000/api/v1/facturadorelectronico/helper/claveAcceso \
  -H "Authorization: Bearer tu_token_aqui" \
  -H "Content-Type: application/json" \
  -d '{
    "origin": "Postman",
    "usrRequest": "usuario",
    "ipRequest": "192.168.1.1",
    "transactionIde": "123e4567-e89b-12d3-a456-426614174000",
    "payload": {
      "ruc": "1719329136001",
      "codeDocumentType": "01",
      "codeEnvironment": "1",
      "sequentialInvoice": "000000001",
      "pointCode": "001",
      "establishmentCode": "001",
      "emissionDate": "04/01/2025"
    }
  }'

2. Con Postman:
- Method: POST
- URL: http://localhost:3000/api/v1/facturadorelectronico/helper/claveAcceso
- Headers: Authorization: Bearer tu_token_aqui
- Body: JSON con la estructura mostrada arriba

VALIDACIONES:
- RUC: Exactamente 13 dígitos numéricos
- Tipo de documento: 2 dígitos (01=factura, 03=nota de crédito, etc.)
- Ambiente: 1 dígito (1=pruebas, 2=producción)
- Secuencial: 9 dígitos numéricos
- Código de punto: 3 dígitos numéricos
- Código de establecimiento: 3 dígitos numéricos
- Fecha: Formato DD/MM/YYYY

NOTAS:
- La clave de acceso generada tendrá exactamente 49 dígitos
- La fecha debe ser válida y no puede ser futura
- Todos los campos son obligatorios
- El token de autenticación debe ser válido
*/
