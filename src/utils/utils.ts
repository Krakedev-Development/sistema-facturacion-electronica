export type GenerateAccessKey = {
  date: Date;
  /*
  FACTURA 01
  LIQUIDACIÓN DE COMPRA DE
  BIENES Y PRESTACIÓN DE
  SERVICIOS 03
  NOTA DE CRÉDITO 04
  NOTA DE DÉBITO 05
  GUÍA DE REMISIÓN 06
  COMPROBANTE DE RETENCIÓN 07
  */
  codDoc: "01" | "03" | "04" | "05" | "06" | "07";
  ruc: string;
  environment: "1" | "2";
  establishment: string;
  emissionPoint: string;
  sequential: string;
};

export function generateAccessKey(accessKeyData: GenerateAccessKey) {
  // Validaciones previas
  validateAccessKeyData(accessKeyData);
  
  let accessKey = "";
  accessKey += formatDateToDDMMYYYY(accessKeyData.date); // Fecha de emisión (8 dígitos)
  accessKey += accessKeyData.codDoc; // Tipo de comprobante (2 dígitos)
  accessKey += accessKeyData.ruc; // Número de RUC (13 dígitos)
  accessKey += accessKeyData.environment; // Tipo de ambiente (1 dígito)
  accessKey += accessKeyData.establishment; // Establecimiento (3 dígitos)
  accessKey += accessKeyData.emissionPoint; // Punto de emisión (3 dígitos)
  accessKey += accessKeyData.sequential; // Secuencial (9 dígitos)
  accessKey += generateRandomEightDigitNumber(); // Código numérico (8 dígitos)
  accessKey += "1"; // Tipo de emisión (1 dígito)
  
  // Debug: Mostrar la longitud y contenido de cada parte
  console.log('🔍 DEBUG - Generación de clave de acceso:');
  console.log(`   Fecha (${formatDateToDDMMYYYY(accessKeyData.date).length}): ${formatDateToDDMMYYYY(accessKeyData.date)}`);
  console.log(`   CodDoc (${accessKeyData.codDoc.length}): ${accessKeyData.codDoc}`);
  console.log(`   RUC (${accessKeyData.ruc.length}): ${accessKeyData.ruc}`);
  console.log(`   Ambiente (${accessKeyData.environment.length}): ${accessKeyData.environment}`);
  console.log(`   Estab (${accessKeyData.establishment.length}): ${accessKeyData.establishment}`);
  console.log(`   PtoEmi (${accessKeyData.emissionPoint.length}): ${accessKeyData.emissionPoint}`);
  console.log(`   Secuencial (${accessKeyData.sequential.length}): ${accessKeyData.sequential}`);
  console.log(`   Código numérico (8): generado`);
  console.log(`   Tipo emisión (1): 1`);
  console.log(`   Longitud total antes del verificador: ${accessKey.length}`);
  
  // Validar que la clave tenga la longitud correcta antes de calcular el verificador
  if (accessKey.length !== 48) {
    throw new Error(`La clave de acceso debe tener 48 dígitos antes del verificador, actual: ${accessKey.length}`);
  }
  
  const verificador = generateVerificatorDigit(accessKey); // Dígito verificador (1 dígito)
  accessKey += verificador;
  
  console.log(`   Verificador: ${verificador}`);
  console.log(`   Longitud final: ${accessKey.length}`);
  
  // Validar longitud final
  if (accessKey.length !== 49) {
    throw new Error(`La clave de acceso final debe tener 49 dígitos, actual: ${accessKey.length}`);
  }
  
  return accessKey;
}

/**
 * Valida los datos de entrada para la generación de clave de acceso
 */
function validateAccessKeyData(data: GenerateAccessKey) {
  if (!data.date || isNaN(data.date.getTime())) {
    throw new Error('Fecha de emisión inválida');
  }
  
  if (!data.codDoc || !['01', '03', '04', '05', '06', '07'].includes(data.codDoc)) {
    throw new Error('Código de documento inválido');
  }
  
  if (!data.ruc || data.ruc.length !== 13 || !/^\d{13}$/.test(data.ruc)) {
    throw new Error('RUC debe tener exactamente 13 dígitos numéricos');
  }
  
  if (!data.environment || !['1', '2'].includes(data.environment)) {
    throw new Error('Ambiente debe ser 1 (pruebas) o 2 (producción)');
  }
  
  if (!data.establishment || data.establishment.length !== 3 || !/^\d{3}$/.test(data.establishment)) {
    throw new Error('Establecimiento debe tener exactamente 3 dígitos numéricos');
  }
  
  if (!data.emissionPoint || data.emissionPoint.length !== 3 || !/^\d{3}$/.test(data.emissionPoint)) {
    throw new Error('Punto de emisión debe tener exactamente 3 dígitos numéricos');
  }
  
  if (!data.sequential || data.sequential.length !== 9 || !/^\d{9}$/.test(data.sequential)) {
    throw new Error('Secuencial debe tener exactamente 9 dígitos numéricos');
  }
}

function formatDateToDDMMYYYY(date: Date) {
  let day = date.getDate();
  let month = date.getMonth() + 1; // getMonth() returns 0-11
  let year = date.getFullYear();

  // Validar que la fecha sea válida
  if (day < 1 || day > 31 || month < 1 || month > 12 || year < 2000 || year > 2100) {
    throw new Error('Fecha fuera del rango válido (01/01/2000 - 31/12/2100)');
  }

  // Pad day and month with a leading zero if they are less than 10
  const finalDay = day < 10 ? "0" + day : day.toString();
  const finalMonth = month < 10 ? "0" + month : month.toString();

  return `${finalDay}${finalMonth}${year}`;
}

function generateRandomEightDigitNumber(): string {
  const min = 10000000;
  const max = 99999999;
  const number = Math.floor(Math.random() * (max - min + 1)) + min;
  return number.toString();
}

function generateVerificatorDigit(accessKey: string) {
  if (accessKey.length !== 48) {
    throw new Error(`La clave debe tener exactamente 48 dígitos para calcular el verificador, actual: ${accessKey.length}`);
  }
  
  // Implementación exacta del algoritmo PHP proporcionado
  const arrayCadena = accessKey.split('');
  const longitudCadena = accessKey.length;
  let suma = 0;
  let multiplo = 2;
  
  // Iterar de derecha a izquierda (como en PHP)
  for (let i = longitudCadena - 1; i >= 0; i--) {
    const digit = parseInt(arrayCadena[i]);
    if (isNaN(digit)) {
      throw new Error(`Carácter no numérico encontrado en la posición ${i}: ${arrayCadena[i]}`);
    }
    
    suma += digit * multiplo;
    multiplo++;
    
    if (multiplo > 7) {
      multiplo = 2;
    }
  }
  
  const modulo = suma % 11;
  let resultado = 11 - modulo;
  
  if (resultado === 11) {
    resultado = 0;
  }
  
  if (resultado === 10) {
    resultado = 1;
  }
  
  return resultado.toString();
}
