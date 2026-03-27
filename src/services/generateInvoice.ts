import { create } from "xmlbuilder2";
import { Invoice, InvoiceInput } from "../baseData/invoice/invoice";
import { generateAccessKey } from "../utils/utils";

export function generateInvoiceXml(invoice: Invoice) {
  const document = create(invoice);
  // Generar XML sin formato (sin saltos de línea) para el SRI
  const xml = document.end({ prettyPrint: false });
  // Agregar manualmente la declaración de encoding UTF-8
  return xml.replace('<?xml version="1.0"?>', '<?xml version="1.0" encoding="UTF-8"?>');
}

export function generateInvoice(invoiceData: InvoiceInput) {
  // Validaciones previas
  validateInvoiceData(invoiceData);
  
  // Parsear fecha en formato DD/MM/YYYY correctamente
  const [day, month, year] = invoiceData.infoFactura.fechaEmision.split('/');
  const emissionDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  
  // Validar que la fecha sea válida
  if (isNaN(emissionDate.getTime())) {
    throw new Error('Formato de fecha inválido. Debe ser DD/MM/YYYY');
  }
  
  // Usar la clave de acceso proporcionada en los datos, no generar una nueva
  const accessKey = invoiceData.infoTributaria.claveAcceso;

  // Crear infoTributaria con el orden correcto según SRI (sin nombreComercial)
  const infoTributaria = {
    ambiente: invoiceData.infoTributaria.ambiente,
    tipoEmision: invoiceData.infoTributaria.tipoEmision,
    razonSocial: invoiceData.infoTributaria.razonSocial,
    ruc: invoiceData.infoTributaria.ruc,
    claveAcceso: accessKey,
    codDoc: invoiceData.infoTributaria.codDoc,
    estab: invoiceData.infoTributaria.estab,
    ptoEmi: invoiceData.infoTributaria.ptoEmi,
    secuencial: invoiceData.infoTributaria.secuencial,
    dirMatriz: invoiceData.infoTributaria.dirMatriz,
    ...(invoiceData.infoTributaria.regimenMicroempresas && { regimenMicroempresas: invoiceData.infoTributaria.regimenMicroempresas }),
    ...(invoiceData.infoTributaria.agenteRetencion && { agenteRetencion: invoiceData.infoTributaria.agenteRetencion }),
    ...(invoiceData.infoTributaria.contribuyenteRimpe && { contribuyenteRimpe: invoiceData.infoTributaria.contribuyenteRimpe }),
  };

  // Estructura de infoFactura según esquema XSD del SRI (orden correcto)
  const infoFactura = {
    fechaEmision: invoiceData.infoFactura.fechaEmision,
    dirEstablecimiento: invoiceData.infoFactura.dirEstablecimiento,
    obligadoContabilidad: invoiceData.infoFactura.obligadoContabilidad || "NO",
    tipoIdentificacionComprador: invoiceData.infoFactura.tipoIdentificacionComprador,
    razonSocialComprador: invoiceData.infoFactura.razonSocialComprador,
    identificacionComprador: invoiceData.infoFactura.identificacionComprador,
    totalSinImpuestos: invoiceData.infoFactura.totalSinImpuestos,
    totalDescuento: invoiceData.infoFactura.totalDescuento,
    totalConImpuestos: invoiceData.infoFactura.totalConImpuestos,
    propina: Math.floor(parseFloat(invoiceData.infoFactura.propina || "0")).toString(), // Entero
    importeTotal: invoiceData.infoFactura.importeTotal,
    moneda: invoiceData.infoFactura.moneda,
    pagos: processPagos(invoiceData.infoFactura.pagos),
  };

  // Procesar detalles para asegurar formato correcto
  const detalles = processDetails(invoiceData.detalles);

  const invoice: Invoice = {
    factura: {
      "@id": "comprobante",
      "@version": "1.1.0",
      infoTributaria: infoTributaria,
      infoFactura: infoFactura,
      detalles: detalles,
      ...(invoiceData.reembolsos && { reembolsos: invoiceData.reembolsos }),
      ...(invoiceData.retenciones && { retenciones: invoiceData.retenciones }),
      ...(invoiceData.infoSustitutivaGuiaRemision && { infoSustitutivaGuiaRemision: invoiceData.infoSustitutivaGuiaRemision }),
      ...(invoiceData.otrosRubrosTerceros && { otrosRubrosTerceros: invoiceData.otrosRubrosTerceros }),
      ...(invoiceData.tipoNegociable && { tipoNegociable: invoiceData.tipoNegociable }),
      ...(invoiceData.maquinaFiscal && { maquinaFiscal: invoiceData.maquinaFiscal }),
      ...(invoiceData.infoAdicional && { infoAdicional: invoiceData.infoAdicional }),
    },
  };

  // Generar el XML
  const xml = generateInvoiceXml(invoice);

  return { invoice, accessKey, xml };
}

/**
 * Valida los datos de entrada de la factura
 */
function validateInvoiceData(invoiceData: InvoiceInput) {
  // Validar RUC
  if (!invoiceData.infoTributaria.ruc || invoiceData.infoTributaria.ruc.length !== 13) {
    throw new Error('RUC debe tener exactamente 13 dígitos');
  }

  // Validar establecimiento y punto de emisión
  if (!invoiceData.infoTributaria.estab || invoiceData.infoTributaria.estab.length !== 3) {
    throw new Error('Establecimiento debe tener exactamente 3 dígitos');
  }

  if (!invoiceData.infoTributaria.ptoEmi || invoiceData.infoTributaria.ptoEmi.length !== 3) {
    throw new Error('Punto de emisión debe tener exactamente 3 dígitos');
  }

  // Validar secuencial
  if (!invoiceData.infoTributaria.secuencial || invoiceData.infoTributaria.secuencial.length !== 9) {
    throw new Error('Secuencial debe tener exactamente 9 dígitos');
  }

  // Validar fecha
  if (!invoiceData.infoFactura.fechaEmision || !/^\d{2}\/\d{2}\/\d{4}$/.test(invoiceData.infoFactura.fechaEmision)) {
    throw new Error('Fecha de emisión debe tener formato DD/MM/YYYY');
  }

  // Validar totales
  if (parseFloat(invoiceData.infoFactura.totalSinImpuestos) < 0) {
    throw new Error('Total sin impuestos no puede ser negativo');
  }

  if (parseFloat(invoiceData.infoFactura.importeTotal) < 0) {
    throw new Error('Importe total no puede ser negativo');
  }

  // Validar detalles
  if (!invoiceData.detalles || !invoiceData.detalles.detalle || invoiceData.detalles.detalle.length === 0) {
    throw new Error('La factura debe tener al menos un detalle');
  }

  // Validar que los totales coincidan con los detalles
  validateTotals(invoiceData);
}

/**
 * Valida que los totales coincidan con la suma de los detalles
 */
function validateTotals(invoiceData: InvoiceInput) {
  let totalSinImpuestosCalculado = 0;
  let totalDescuentoCalculado = 0;
  let totalImpuestosCalculado = 0;

  invoiceData.detalles.detalle.forEach((detalle, index) => {
    const precioTotal = parseFloat(detalle.precioTotalSinImpuesto);
    const descuento = parseFloat(detalle.descuento);
    
    if (isNaN(precioTotal) || isNaN(descuento)) {
      throw new Error(`Detalle ${index + 1}: Valores numéricos inválidos`);
    }

    totalSinImpuestosCalculado += precioTotal;
    totalDescuentoCalculado += descuento;

    // Calcular impuestos del detalle
    if (detalle.impuestos && detalle.impuestos.impuesto) {
      detalle.impuestos.impuesto.forEach(impuesto => {
        const valor = parseFloat(impuesto.valor);
        if (!isNaN(valor)) {
          totalImpuestosCalculado += valor;
        }
      });
    }
  });

  const totalSinImpuestosDeclarado = parseFloat(invoiceData.infoFactura.totalSinImpuestos);
  const totalDescuentoDeclarado = parseFloat(invoiceData.infoFactura.totalDescuento);
  
  // Tolerancia de 0.01 para diferencias por redondeo
  if (Math.abs(totalSinImpuestosCalculado - totalSinImpuestosDeclarado) > 0.01) {
    throw new Error(`Total sin impuestos declarado (${totalSinImpuestosDeclarado}) no coincide con la suma de detalles (${totalSinImpuestosCalculado.toFixed(2)})`);
  }

  if (Math.abs(totalDescuentoCalculado - totalDescuentoDeclarado) > 0.01) {
    throw new Error(`Total descuento declarado (${totalDescuentoDeclarado}) no coincide con la suma de detalles (${totalDescuentoCalculado.toFixed(2)})`);
  }
}

/**
 * Procesa los pagos para eliminar plazo y unidadTiempo
 */
function processPagos(pagos: any) {
  if (!pagos || !pagos.pago) {
    return pagos;
  }

  return {
    pago: pagos.pago.map((pago: any) => ({
      formaPago: pago.formaPago,
      total: pago.total,
      // Eliminamos plazo y unidadTiempo según especificación
    }))
  };
}

/**
 * Procesa los detalles para asegurar formato correcto
 */
function processDetails(detalles: any) {
  if (!detalles || !detalles.detalle) {
    return detalles;
  }

  return {
    detalle: detalles.detalle.map((detalle: any) => ({
      codigoPrincipal: detalle.codigoPrincipal,
      descripcion: detalle.descripcion,
      // Eliminamos unidadMedida según especificación
      cantidad: parseFloat(detalle.cantidad).toFixed(1), // Un decimal (1.0)
      precioUnitario: Math.floor(parseFloat(detalle.precioUnitario)).toString(), // Entero
      descuento: parseFloat(detalle.descuento).toFixed(2),
      precioTotalSinImpuesto: parseFloat(detalle.precioTotalSinImpuesto).toFixed(2),
      impuestos: processTaxes(detalle.impuestos),
    }))
  };
}

/**
 * Procesa los impuestos para asegurar formato correcto
 */
function processTaxes(impuestos: any) {
  if (!impuestos || !impuestos.impuesto) {
    return impuestos;
  }

  return {
    impuesto: impuestos.impuesto.map((impuesto: any) => ({
      codigo: impuesto.codigo,
      codigoPorcentaje: impuesto.codigoPorcentaje,
      tarifa: parseFloat(impuesto.tarifa).toFixed(1), // Un decimal (15.0)
      baseImponible: parseFloat(impuesto.baseImponible).toFixed(2),
      valor: parseFloat(impuesto.valor).toFixed(2),
      ...(impuesto.valorDevolucionIva && { valorDevolucionIva: parseFloat(impuesto.valorDevolucionIva).toFixed(2) }),
    }))
  };
}
