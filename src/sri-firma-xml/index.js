const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// Cargar .env desde la raíz del proyecto
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

async function signXMLWithJar(p12Path, password, inputXmlPath, outputXmlPath) {
  // Detectar sistema operativo y usar el script apropiado
  const isWindows = process.platform === 'win32';
  const scriptName = isWindows ? 'firmar.bat' : 'firmar.sh';
  
  // Buscar firma-sri-app en desarrollo o producción
  // En desarrollo: src/sri-firma-xml/firma-sri-app
  // En producción: dist/firma-sri-app
  let scriptPath = path.resolve(__dirname, 'firma-sri-app', scriptName);
  
  // Si no existe, buscar en dist/ (producción)
  if (!fs.existsSync(scriptPath)) {
    scriptPath = path.resolve(__dirname, '..', 'firma-sri-app', scriptName);
  }
  
  // Si aún no existe, buscar en el directorio raíz del proyecto
  if (!fs.existsSync(scriptPath)) {
    scriptPath = path.resolve(process.cwd(), 'dist', 'firma-sri-app', scriptName);
  }
  
  // Verificar existencia de archivos
  if (!fs.existsSync(p12Path)) {
    throw new Error('El archivo .p12 no existe: ' + p12Path);
  }
  if (!fs.existsSync(inputXmlPath)) {
    throw new Error('El archivo XML de entrada no existe: ' + inputXmlPath);
  }
  if (!fs.existsSync(scriptPath)) {
    throw new Error('El script de firma no existe: ' + scriptPath);
  }

  return new Promise((resolve, reject) => {
    const args = [p12Path, password, inputXmlPath];
    const options = {
      maxBuffer: 1024 * 1024 * 10,
      cwd: path.dirname(scriptPath) // Ejecuta desde firma-sri-app/
    };
    
    // En Windows, usar cmd para ejecutar el .bat
    const command = isWindows ? 'cmd' : scriptPath;
    const commandArgs = isWindows ? ['/c', scriptPath, ...args] : args;
    
    const child = spawn(command, commandArgs, options);

    let stdout = '';
    let stderr = '';

    // Usar UTF-8 explícito para preservar ñ, tildes y caracteres especiales del XML firmado
    child.stdout.on('data', (data) => { stdout += data.toString('utf8'); });
    child.stderr.on('data', (data) => { stderr += data.toString('utf8'); });

    child.on('close', (code) => {
      if (code !== 0) {
        const errorMsg = stderr || `Código de error: ${code}`;
        return reject(new Error(`Error al firmar: ${errorMsg}`));
      }
      if (!stdout.trim()) {
        return reject(new Error('No se generó XML firmado'));
      }
      try {
        fs.writeFileSync(outputXmlPath, stdout, 'utf8');
        resolve(stdout);
      } catch (writeError) {
        reject(new Error(`Error al guardar XML: ${writeError.message}`));
      }
    });

    child.on('error', (err) => {
      reject(new Error(`No se pudo iniciar el firmador: ${err.message}`));
    });
  });
}

// Funciones del SRI (corregidas)
async function enviarRecepcion(signedXml) {
  // Usar variable de entorno
  const urlRecepcion = process.env.SRI_RECEPCION_URL;
  
  // Verificar que la URL esté configurada
  if (!urlRecepcion) {
    throw new Error('❌ SRI_RECEPCION_URL no está configurada en .env\n' +
                    '💡 Agrega esta línea a tu .env:\n' +
                    'SRI_RECEPCION_URL=https://celcer.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl');
  }
  
  const soapBody = `
    <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ec="http://ec.gob.sri.ws.recepcion">
       <soapenv:Header/>
       <soapenv:Body>
          <ec:validarComprobante>
             <xml>${Buffer.from(signedXml).toString('base64')}</xml>
          </ec:validarComprobante>
       </soapenv:Body>
    </soapenv:Envelope>
  `;

  try {
    const response = await axios.post(urlRecepcion, soapBody, {
      headers: { 
        'Content-Type': 'text/xml; charset=utf-8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 30000, // Aumentar timeout a 30 segundos
      maxRedirects: 0,
      validateStatus: function (status) {
        // Aceptar solo status 200, rechazar otros
        return status === 200;
      }
    });
    return response.data;
  } catch (error) {
    // Manejo detallado de errores
    if (error.code === 'ECONNRESET') {
      throw new Error(`Error en recepción SRI: El servidor SRI cerró la conexión inesperadamente. Posible sobrecarga del servidor. Intenta nuevamente en unos minutos.`);
    } else if (error.code === 'ETIMEDOUT') {
      throw new Error(`Error en recepción SRI: Timeout de conexión. El servidor SRI tardó demasiado en responder.`);
    } else if (error.response) {
      // El servidor respondió con un código de error
      const status = error.response.status;
      const statusText = error.response.statusText;
      throw new Error(`Error en recepción SRI: El servidor respondió con ${status} ${statusText}. Verifica el XML enviado.`);
    } else {
      throw new Error(`Error en recepción SRI: ${error.message}`);
    }
  }
}

async function consultarAutorizacion(claveAcceso) {
  // Usar variable de entorno
  const urlAutorizacion = process.env.SRI_AUTORIZACION_URL;
  
  // Verificar que la URL esté configurada
  if (!urlAutorizacion) {
    throw new Error('❌ SRI_AUTORIZACION_URL no está configurada en .env\n' +
                    '💡 Agrega esta línea a tu .env:\n' +
                    'SRI_AUTORIZACION_URL=https://celcer.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl');
  }

  const soapBody = `
    <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ec="http://ec.gob.sri.ws.autorizacion">
       <soapenv:Header/>
       <soapenv:Body>
          <ec:autorizacionComprobante>
             <claveAccesoComprobante>${claveAcceso}</claveAccesoComprobante>
          </ec:autorizacionComprobante>
       </soapenv:Body>
    </soapenv:Envelope>
  `;

  try {
    const response = await axios.post(urlAutorizacion, soapBody, {
      headers: { 
        'Content-Type': 'text/xml; charset=utf-8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 30000, // Aumentar timeout a 30 segundos
      maxRedirects: 0,
      validateStatus: function (status) {
        // Aceptar solo status 200, rechazar otros
        return status === 200;
      }
    });
    return response.data;
  } catch (error) {
    // Manejo detallado de errores
    if (error.code === 'ECONNRESET') {
      throw new Error(`Error en autorización SRI: El servidor SRI cerró la conexión inesperadamente. Posible sobrecarga del servidor. Intenta nuevamente en unos minutos.`);
    } else if (error.code === 'ETIMEDOUT') {
      throw new Error(`Error en autorización SRI: Timeout de conexión. El servidor SRI tardó demasiado en responder.`);
    } else if (error.response) {
      // El servidor respondió con un código de error
      const status = error.response.status;
      const statusText = error.response.statusText;
      throw new Error(`Error en autorización SRI: El servidor respondió con ${status} ${statusText}. Verifica la clave de acceso.`);
    } else {
      throw new Error(`Error en autorización SRI: ${error.message}`);
    }
  }
}

// Exportar funciones para usar desde otros archivos
module.exports = {
  signXMLWithJar,
  enviarRecepcion,
  consultarAutorizacion
};

// Ejecutar solo si se llama directamente (node index.js)
if (require.main === module) {
  (async () => {
    const p12Path = path.resolve(__dirname, 'firma-sri-app', 'firma', 'firma.p12');
    const password = process.env.CERT_PASSWORD || 'TU_CONTRASEÑA_AQUI';
    const inputXmlPath = path.resolve(__dirname, 'firma-sri-app', 'doc', 'factura2.xml');
    const outputXmlPath = path.resolve(__dirname, 'factura_firmada2.xml');

    try {
      const signedXml = await signXMLWithJar(p12Path, password, inputXmlPath, outputXmlPath);
      console.log('✅ XML firmado: factura_firmada2.xml');

      const recepcionResp = await enviarRecepcion(signedXml);
      console.log('✅ Enviado al SRI');
      
      // Parsear respuesta de recepción
      const estadoMatch = recepcionResp.match(/<estado>(.*?)<\/estado>/);
      if (estadoMatch) {
        console.log('📄 Estado de recepción:', estadoMatch[1]);
      }
      
      // Mostrar mensajes de error si existen
      const mensajesRegex = /<mensaje>(.*?)<\/mensaje>/g;
      let mensaje;
      while ((mensaje = mensajesRegex.exec(recepcionResp)) !== null) {
        console.log('📌 Mensaje SRI:', mensaje[1]);
      }

      // ✅ CORREGIDO: Leer clave de acceso del XML firmado (no del original)
      const claveAccesoMatch = signedXml.match(/<claveAcceso>(\d+)<\/claveAcceso>/);
      if (!claveAccesoMatch) throw new Error('Clave de acceso no encontrada en XML firmado');
      
      const claveAcceso = claveAccesoMatch[1];
      console.log('🔑 Clave de acceso:', claveAcceso);
      
      // Esperar 5 segundos antes de consultar autorización
      console.log('⏳ Esperando 5 segundos para consultar autorización...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      const autorizacionResp = await consultarAutorizacion(claveAcceso);
      
      // Verificar si fue autorizado
      const numeroComprobantes = autorizacionResp.match(/<numeroComprobantes>(\d+)<\/numeroComprobantes>/);
      if (numeroComprobantes && numeroComprobantes[1] === '0') {
        console.log('⚠️  El SRI aún no ha autorizado el comprobante');
        console.log('💡 Esto es normal en ambiente de pruebas o si el proceso demora');
      }
      
      fs.writeFileSync('factura_autorizada.xml', autorizacionResp, 'utf8');
      console.log('✅ Respuesta de autorización guardada');
    } catch (err) {
      console.error('❌ Error:', err.message);
    }
  })();
}