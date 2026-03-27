import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { PasswordEncryption } from '../utils/passwordEncryption';
import * as forge from 'node-forge';
import { UserRole } from '../enums/user-roles.enum';
import { requireRoles } from '../middleware/roleAuthMiddleware';

/**
 * Controlador de Certificados Digitales
 */
export class CertificateController {
  private prisma = new PrismaClient();

  /**
   * POST /api/certificates/upload
   * Sube un certificado digital .p12 a la base de datos
   */
  async upload(req: Request, res: Response): Promise<void> {
    try {
      console.log('📤 Nueva solicitud de subida de certificado');

      // Validar datos requeridos
      const { company_id, password, description } = req.body;
      const file = req.file;

      if (!company_id) {
        res.status(400).json({
          success: false,
          error: 'company_id es requerido'
        });
        return;
      }

      if (!password) {
        res.status(400).json({
          success: false,
          error: 'password es requerida'
        });
        return;
      }

      if (!file) {
        res.status(400).json({
          success: false,
          error: 'Archivo .p12 es requerido'
        });
        return;
      }

      // Validar que la empresa exista
      const company = await this.prisma.company.findUnique({
        where: { id_company: company_id }
      });

      if (!company) {
        res.status(404).json({
          success: false,
          error: 'Empresa no encontrada'
        });
        return;
      }

      console.log(`   🏢 Empresa: ${company.business_name}`);
      console.log(`   📄 Archivo: ${file.originalname} (${file.size} bytes)`);

      // Convertir archivo a Base64
      console.log('   🔄 Convirtiendo archivo a Base64...');
      const certificateBase64 = file.buffer.toString('base64');

      // Encriptar contraseña
      console.log('   🔐 Encriptando contraseña...');
      console.log('   📝 Contraseña original:', password);
      
      let encryptedPassword: string;
      try {
        encryptedPassword = PasswordEncryption.encryptPassword(password);
        console.log('   🔐 Contraseña encriptada:', encryptedPassword);
        console.log('   📏 Longitud encriptada:', encryptedPassword.length);
      } catch (error: any) {
        console.error('   ❌ Error encriptando contraseña:', error.message);
        throw new Error(`Error al encriptar la contraseña: ${error.message}`);
      }

      // Extraer información del certificado .p12
      console.log('   📋 Extrayendo información del certificado...');
      let certInfo: any = {};
      
      try {
        certInfo = await this.extractCertificateInfo(file.buffer, password);
        console.log(`   ✅ Información extraída: ${certInfo.subject}`);
      } catch (error) {
        console.warn('   ⚠️  No se pudo extraer información del certificado:', error);
        // Continuar sin la información (no es crítico)
      }

      // Desactivar certificados anteriores de esta empresa
      console.log('   🔄 Desactivando certificados anteriores...');
      await this.prisma.certificate.updateMany({
        where: {
          company_id: company_id,
          is_active: true
        },
        data: {
          is_active: false,
          status: 'REVOKED'
        }
      });

      // Guardar nuevo certificado en BD
      console.log('   💾 Guardando certificado en base de datos...');
      console.log('   🔐 Usando contraseña encriptada:', encryptedPassword);
      console.log('   📏 Longitud de contraseña encriptada:', encryptedPassword.length);
      
      const certificate = await this.prisma.certificate.create({
        data: {
          company_id: company_id,
          certificate_base64: certificateBase64,
          password_encrypted: encryptedPassword,
          status: 'ACTIVE',
          issuer: certInfo.issuer || null,
          subject: certInfo.subject || null,
          serial_number: certInfo.serialNumber || null,
          valid_from: certInfo.validFrom || null,
          valid_to: certInfo.validTo || null,
          description: description || 'Certificado digital',
          is_active: true
        }
      });
      
      console.log('   ✅ Certificado guardado con ID:', certificate.id_certificate);

      console.log('   ✅ Certificado guardado exitosamente');
      console.log(`   🆔 ID: ${certificate.id_certificate}\n`);

      res.status(201).json({
        code: "201",
        success: true,
        data: {
          id_certificate: certificate.id_certificate,
          company_id: certificate.company_id,
          status: certificate.status,
          issuer: certificate.issuer,
          subject: certificate.subject,
          serial_number: certificate.serial_number,
          valid_from: certificate.valid_from,
          valid_to: certificate.valid_to,
          description: certificate.description,
          is_active: certificate.is_active,
          created_at: certificate.created_at
        },
        message: 'Certificado subido exitosamente'
      });

    } catch (error: any) {
      console.error('❌ Error al subir certificado:', error);

      res.status(500).json({
        success: false,
        error: error.message || 'Error al procesar certificado',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  }

  /**
   * GET /api/certificates
   * Lista los certificados de una empresa
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      const { company_id } = req.query;

      if (!company_id) {
        res.status(400).json({
          success: false,
          error: 'company_id es requerido como query parameter'
        });
        return;
      }

      const certificates = await this.prisma.certificate.findMany({
        where: { company_id: company_id as string },
        select: {
          id_certificate: true,
          company_id: true,
          status: true,
          issuer: true,
          subject: true,
          serial_number: true,
          valid_from: true,
          valid_to: true,
          description: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          // NO incluir certificate_base64 ni password_encrypted por seguridad
        },
        orderBy: { created_at: 'desc' }
      });

      res.json({
        code: "200",
        success: true,
        data: certificates,
        count: certificates.length
      });

    } catch (error: any) {
      console.error('❌ Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * DELETE /api/certificates/:id
   * Elimina un certificado de la base de datos (hard delete)
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const certificate = await this.prisma.certificate.findUnique({
        where: { id_certificate: id }
      });

      if (!certificate) {
        res.status(404).json({
          success: false,
          error: 'Certificado no encontrado'
        });
        return;
      }

      // Hard delete - eliminar físicamente de la base de datos
      await this.prisma.certificate.delete({
        where: { id_certificate: id }
      });

      console.log(`🗑️ Certificado eliminado de la base de datos: ${id}`);

      res.json({
        code: "200",
        success: true,
        message: 'Certificado eliminado exitosamente',
        data: {
          id_certificate: id,
          company_id: certificate.company_id,
          issuer: certificate.issuer,
          subject: certificate.subject
        }
      });

    } catch (error: any) {
      console.error('❌ Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  }

  /**
   * Extrae información del certificado .p12
   */
  private async extractCertificateInfo(p12Buffer: Buffer, password: string): Promise<any> {
    try {
      // Convertir buffer a formato forge
      const p12Der = forge.util.decode64(p12Buffer.toString('base64'));
      const p12Asn1 = forge.asn1.fromDer(p12Der);
      const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, password);

      // Obtener certificado
      const certBags = p12.getBags({ bagType: forge.pki.oids.certBag });
      const certBag = certBags[forge.pki.oids.certBag]?.[0];

      if (!certBag?.cert) {
        throw new Error('No se pudo extraer el certificado');
      }

      const cert = certBag.cert;

      // Extraer información
      return {
        issuer: cert.issuer.getField('CN')?.value || 'Desconocido',
        subject: cert.subject.getField('CN')?.value || 'Desconocido',
        serialNumber: cert.serialNumber,
        validFrom: cert.validity.notBefore,
        validTo: cert.validity.notAfter
      };

    } catch (error) {
      console.warn('No se pudo extraer información del certificado:', error);
      return {};
    }
  }
}

/**
 * Configurar rutas del controlador
 */
export function setupCertificateRoutes(router: any, upload: any): void {
  const controller = new CertificateController();

  // Subir certificado (con archivo)
  router.post(
    '/api/certificates/upload', requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR),
    upload.single('certificate'),  // Multer middleware
    (req: Request, res: Response) => controller.upload(req, res)
  );

  // Listar certificados
  router.get(
    '/api/certificates',requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR),
    (req: Request, res: Response) => controller.list(req, res)
  );

  // Eliminar certificado
  router.delete(
    '/api/certificates/:id', requireRoles(UserRole.CLIENTE, UserRole.ADMINISTRADOR),
    (req: Request, res: Response) => controller.delete(req, res)
  );
}

