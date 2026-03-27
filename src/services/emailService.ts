/**
 * Configuración del cliente de Mailjet usando API REST directa
 */
function getMailjetCredentials() {
  const apiKey = process.env.MAILJET_API_KEY;
  const secretKey = process.env.MAILJET_SECRET_KEY;

  if (!apiKey || !secretKey) {
    throw new Error('MAILJET_API_KEY y MAILJET_SECRET_KEY deben estar configurados');
  }

  return { apiKey, secretKey };
}

/**
 * Verifica la configuración de email al inicio
 */
export async function verifyEmailConfig(): Promise<boolean> {
  try {
    const { apiKey, secretKey } = getMailjetCredentials();
    // Verificar conectividad con Mailjet usando fetch
    const response = await fetch('https://api.mailjet.com/v3/REST/user', {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${Buffer.from(`${apiKey}:${secretKey}`).toString('base64')}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      console.info('Configuración de Mailjet verificada correctamente');
      return true;
    } else {
      throw new Error(`Mailjet API error: ${response.status}`);
    }
  } catch (error) {
    console.error('Configuración de Mailjet inválida:', error);
    return false;
  }
}

/**
 * Opciones para enviar email
 */
export interface EmailOptions {
  to: string;
  toName?: string;
  subject: string;
  html?: string;
  text?: string;
  replyToEmail?: string;
  replyToName?: string;
  customId?: string;
  headers?: Record<string, string>;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} debe estar configurado`);
  return value;
}

function sanitizeFilename(filename: string): string {
  // Evita caracteres raros que algunos clientes consideran sospechosos.
  return filename.replace(/[^\w.\-]+/g, '_');
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/?[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Envía un email usando la API REST de Mailjet
 */
export async function sendEmail(options: EmailOptions): Promise<any> {
  try {
    const { apiKey, secretKey } = getMailjetCredentials();

    const fromEmail = getRequiredEnv('EMAIL_FROM');
    const fromName = process.env.EMAIL_FROM_NAME || 'FACTURACION';
    const replyToEmail = options.replyToEmail ?? fromEmail;
    const replyToName = options.replyToName ?? fromName;
    
    // Preparar attachments para Mailjet
    const attachments = options.attachments?.map(att => ({
      Filename: sanitizeFilename(att.filename),
      ContentType: att.contentType || 'application/octet-stream',
      Base64Content: Buffer.isBuffer(att.content) 
        ? att.content.toString('base64')
        : Buffer.from(att.content).toString('base64')
    })) || [];

    const textPart =
      options.text ??
      (options.html ? htmlToPlainText(options.html) : undefined);

    if (!options.html && !textPart) {
      throw new Error('Debes proporcionar al menos HTMLPart o TextPart');
    }

    const trackProps = options.html
      ? { TrackOpens: 'disabled', TrackClicks: 'disabled' }
      : {};

    const toContact: { Email: string; Name?: string } = { Email: options.to };
    if (options.toName) toContact.Name = options.toName;

    const defaultHeaders: Record<string, string> = {
      // Ayuda a que proveedores identifiquen el mensaje como transaccional/automático.
      'Auto-Submitted': 'auto-generated',
    };
    const mergedHeaders = { ...defaultHeaders, ...(options.headers ?? {}) };

    const emailData = {
      Messages: [{
        From: {
          Email: fromEmail,
          Name: fromName
        },
        To: [toContact],
        Subject: options.subject,
        HTMLPart: options.html,
        TextPart: textPart,
        ReplyTo: {
          Email: replyToEmail,
          Name: replyToName,
        },
        CustomID: options.customId,
        Headers: mergedHeaders,
        Attachments: attachments,
        ...trackProps,
      }]
    };

    console.info(`Enviando email a: ${options.to}`);
    
    // Configurar timeout según el entorno
    const isRender = process.env.NODE_ENV === 'production' && process.env.RENDER;
    const timeoutMs = isRender ? 10000 : 30000; // 10 segundos en Render, 30 en desarrollo
    
    // Enviar email con timeout usando fetch directo
    const result = await Promise.race([
      fetch('https://api.mailjet.com/v3.1/send', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${apiKey}:${secretKey}`).toString('base64')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(emailData)
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error(`Timeout: Envío de email tardó más de ${timeoutMs/1000} segundos`)), timeoutMs)
      )
    ]);
    
    if (!result.ok) {
      throw new Error(`Mailjet API error: ${result.status} ${result.statusText}`);
    }
    
    const responseData = await result.json();
    console.info('Email enviado exitosamente');
    return responseData;
  } catch (error) {
    console.error('Error enviando email:', error);
    throw new Error(`Error al enviar email: ${error instanceof Error ? error.message : 'Error desconocido'}`);
  }
}

/**
 * Envía email con factura electrónica, RIDE y PDF
 */
export async function sendInvoiceEmail(
  to: string,
  claveAcceso: string,
  xmlAutorizado: string,
  rideHtml: string,
  pdfBuffer?: Buffer,
  companyData?: {
    business_name: string;
    phone_number?: string;
  },
  customerName?: string,
  invoiceNumber?: string,
  emissionDate?: string
): Promise<any> {
  const subject = `Factura Electrónica - ${invoiceNumber || 'Autorizada'}`;

  // Para la entregabilidad, incluimos también una versión "plain text".
  const text = [
    `Estimado(a) ${customerName || 'CLIENTE'}.`,
    `Reciba un cordial saludo de ${companyData?.business_name || 'EMPRESA'}.`,
    '',
    `Documento: FACTURA`,
    `Fecha de Emisión: ${emissionDate || '[FECHA]'}`,
    `Número: ${invoiceNumber || '[NUMERO]'}`,
    `Autorización: ${claveAcceso}`,
    'Ambiente: PRODUCCIÓN',
    '',
    'Se adjuntan los documentos del comprobante para su descarga.',
    '',
    `Saludos,`,
    `${companyData?.business_name || 'EMPRESA'}`,
    companyData?.phone_number ? `Teléfono: ${companyData.phone_number}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <p style="color: #666; font-size: 12px; margin-bottom: 20px;">
        <em>Este mensaje es automático. Para soporte, por favor responda a este correo o contacte con nosotros.</em>
      </p>
      
      <p>Estimado(a) <strong>${customerName || 'CLIENTE'}</strong>.</p>
      
      <p>Reciba un cordial saludo de <strong>${companyData?.business_name || 'EMPRESA'}</strong>, Nos complace informarle que su documento electrónico ha sido generado correctamente y se encuentra adjunto para que lo pueda descargar.</p>
      
      <div style="background-color: #f5f5f5; padding: 15px; border-left: 4px solid #007bff; margin: 20px 0;">
        <p style="margin: 5px 0;"><strong>Documento:</strong> FACTURA</p>
        <p style="margin: 5px 0;"><strong>Fecha de Emisión:</strong> ${emissionDate || '[FECHA]'}</p>
        <p style="margin: 5px 0;"><strong>Número:</strong> ${invoiceNumber || '[NUMERO]'}</p>
        <p style="margin: 5px 0;"><strong>Autorización:</strong> ${claveAcceso}</p>
        <p style="margin: 5px 0;"><strong>Ambiente:</strong> PRODUCCIÓN</p>
      </div>
      
      <p>Revisa el documento adjunto que te hemos enviado.</p>
      
      <p>Saludos,<br><strong>${companyData?.business_name || 'EMPRESA'}</strong></p>
      
      <p style="color: #666; font-size: 12px; margin-top: 30px;">
        Si necesita ayuda puede comunicarse:<br>
        <strong>Teléfono:</strong> ${companyData?.phone_number || '[TELEFONO]'}
      </p>
    </div>
  `;

  const rideText = htmlToPlainText(rideHtml);

  // Mailjet: el total de adjuntos incluyendo inline no puede exceder 15MB.
  const maxAttachmentsBytes = 15 * 1024 * 1024;
  const xmlBytes = Buffer.byteLength(xmlAutorizado, 'utf8');
  const pdfBytes = pdfBuffer ? pdfBuffer.byteLength : 0;
  const rideBytes = Buffer.byteLength(rideText, 'utf8');

  const attachments: any[] = [
    {
      filename: `factura-${claveAcceso}.xml`,
      content: xmlAutorizado,
      contentType: 'application/xml; charset=utf-8',
    },
  ];

  // Agregar PDF si está disponible
  if (pdfBuffer) {
    attachments.push({
      filename: `factura-${claveAcceso}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf',
    });
  }

  // Evitamos adjuntar un .html (señal típica de phishing/spam); adjuntamos una versión .txt
  // y solo si no supera el límite total permitido.
  if (xmlBytes + pdfBytes + rideBytes <= maxAttachmentsBytes) {
    attachments.push({
      filename: `ride-${claveAcceso}.txt`,
      content: rideText,
      contentType: 'text/plain; charset=utf-8',
    });
  }

  return sendEmail({
    to,
    subject,
    html,
    text,
    toName: customerName,
    customId: claveAcceso,
    attachments,
  });
}