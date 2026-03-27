import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de base de datos con datos reales...\n');

  // ========================================
  // 1. CIUDAD
  // ========================================
  console.log('🏙️ Creando ciudad Quito...');
  const quito = await prisma.city.upsert({
    where: { name: 'Quito' },
    update: {},
    create: {
      name: 'Quito',
      is_active: true,
    },
  });
  console.log('✅ Ciudad creada:', quito.name, '\n');

  // ========================================
  // 2. ROLES
  // ========================================
  console.log('👥 Creando roles...');
  const adminRole = await prisma.role.upsert({
    where: { code_role: 'ADMIN' },
    update: {},
    create: {
      name: 'Administrador',
      code_role: 'ADMIN',
      description: 'Administrador del sistema con acceso completo',
      is_active: true,
    },
  });

  const accountantRole = await prisma.role.upsert({
    where: { code_role: 'ACCOUNTANT' },
    update: {},
    create: {
      name: 'Contador',
      code_role: 'ACCOUNTANT',
      description: 'Contador con acceso a facturación',
      is_active: true,
    },
  });

  const userRole = await prisma.role.upsert({
    where: { code_role: 'USER' },
    update: {},
    create: {
      name: 'Usuario',
      code_role: 'USER',
      description: 'Usuario estándar',
      is_active: true,
    },
  });
  console.log('✅ Roles creados: ADMIN, ACCOUNTANT, USER\n');

  // ========================================
  // 3. AMBIENTES (Códigos de ambiente SRI)
  // ========================================
  console.log('🌍 Creando ambientes...');
  const envPruebas = await prisma.environment.upsert({
    where: { code: '1' },
    update: {},
    create: {
      code: '1',
      name: 'PRUEBAS',
      description: 'Ambiente de pruebas para validar comprobantes electrónicos',
      is_active: true,
    },
  });

  const envProduccion = await prisma.environment.upsert({
    where: { code: '2' },
    update: {},
    create: {
      code: '2',
      name: 'PRODUCCIÓN',
      description: 'Ambiente de producción para emitir comprobantes electrónicos oficiales',
      is_active: true,
    },
  });
  console.log('✅ Ambientes creados: PRUEBAS (1), PRODUCCIÓN (2)\n');

  // ========================================
  // 4. TIPOS DE IDENTIFICACIÓN
  // ========================================
  console.log('🆔 Creando tipos de identificación...');
  const tipoRuc = await prisma.identificationType.upsert({
    where: { code: '04' },
    update: {},
    create: {
      code: '04',
      name: 'RUC',
      description: 'Registro Único de Contribuyentes',
      is_active: true,
    },
  });

  const tipoCedula = await prisma.identificationType.upsert({
    where: { code: '05' },
    update: {},
    create: {
      code: '05',
      name: 'CÉDULA',
      description: 'Cédula de Identidad',
      is_active: true,
    },
  });

  const tipoPasaporte = await prisma.identificationType.upsert({
    where: { code: '06' },
    update: {},
    create: {
      code: '06',
      name: 'PASAPORTE',
      description: 'Pasaporte',
      is_active: true,
    },
  });

  const tipoConsumidorFinal = await prisma.identificationType.upsert({
    where: { code: '07' },
    update: {},
    create: {
      code: '07',
      name: 'VENTA A CONSUMIDOR FINAL',
      description: 'Venta a Consumidor Final',
      is_active: true,
    },
  });

  const tipoIdentificacionExterior = await prisma.identificationType.upsert({
    where: { code: '08' },
    update: {},
    create: {
      code: '08',
      name: 'IDENTIFICACIÓN DEL EXTERIOR',
      description: 'Identificación del Exterior',
      is_active: true,
    },
  });
  console.log('✅ Tipos de identificación creados: RUC (04), CÉDULA (05), PASAPORTE (06), CONSUMIDOR FINAL (07), EXTERIOR (08)\n');

  // ========================================
  // 5. TIPOS DE IMPUESTOS Y TARIFAS
  // ========================================
  console.log('💰 Creando catálogo de impuestos...');
  
  // IVA (Impuesto al Valor Agregado)
  const taxTypeIVA = await prisma.taxType.upsert({
    where: { code: '2' },
    update: {},
    create: {
      code: '2',
      name: 'IVA',
      description: 'Impuesto al Valor Agregado',
      is_active: true,
    },
  });

  // ICE (Impuesto a los Consumos Especiales)
  const taxTypeICE = await prisma.taxType.upsert({
    where: { code: '1' },
    update: {},
    create: {
      code: '1',
      name: 'ICE',
      description: 'Impuesto a los Consumos Especiales',
      is_active: true,
    },
  });

  // IRBPNR (Impuesto Redimible Botellas Plásticas No Retornables)
  const taxTypeIRBPNR = await prisma.taxType.upsert({
    where: { code: '3' },
    update: {},
    create: {
      code: '3',
      name: 'IRBPNR',
      description: 'Impuesto Redimible Botellas Plásticas No Retornables',
      is_active: true,
    },
  });

  console.log('✅ Tipos de impuestos creados: IVA, ICE, IRBPNR');

  // Tarifas de IVA
  const ivaRate15 = await prisma.taxRate.upsert({
    where: {
      tax_type_id_code_percentage: {
        tax_type_id: taxTypeIVA.id_tax_type,
        code_percentage: '4',
      },
    },
    update: {},
    create: {
      tax_type_id: taxTypeIVA.id_tax_type,
      code_percentage: '4',
      calc_mode: 'PERCENT',
      percent_value: 15.00,
      description: 'IVA 15%',
      is_active: true,
    },
  });

  const ivaRate12 = await prisma.taxRate.upsert({
    where: {
      tax_type_id_code_percentage: {
        tax_type_id: taxTypeIVA.id_tax_type,
        code_percentage: '2',
      },
    },
    update: {},
    create: {
      tax_type_id: taxTypeIVA.id_tax_type,
      code_percentage: '2',
      calc_mode: 'PERCENT',
      percent_value: 12.00,
      description: 'IVA 12%',
      is_active: true,
    },
  });

  const ivaRate0 = await prisma.taxRate.upsert({
    where: {
      tax_type_id_code_percentage: {
        tax_type_id: taxTypeIVA.id_tax_type,
        code_percentage: '0',
      },
    },
    update: {},
    create: {
      tax_type_id: taxTypeIVA.id_tax_type,
      code_percentage: '0',
      calc_mode: 'PERCENT',
      percent_value: 0.00,
      description: 'IVA 0%',
      is_active: true,
    },
  });

  const ivaRateNoObjeto = await prisma.taxRate.upsert({
    where: {
      tax_type_id_code_percentage: {
        tax_type_id: taxTypeIVA.id_tax_type,
        code_percentage: '6',
      },
    },
    update: {},
    create: {
      tax_type_id: taxTypeIVA.id_tax_type,
      code_percentage: '6',
      calc_mode: 'PERCENT',
      percent_value: 0.00,
      description: 'No objeto de IVA',
      is_active: true,
    },
  });

  const ivaRateExento = await prisma.taxRate.upsert({
    where: {
      tax_type_id_code_percentage: {
        tax_type_id: taxTypeIVA.id_tax_type,
        code_percentage: '7',
      },
    },
    update: {},
    create: {
      tax_type_id: taxTypeIVA.id_tax_type,
      code_percentage: '7',
      calc_mode: 'PERCENT',
      percent_value: 0.00,
      description: 'Exento de IVA',
      is_active: true,
    },
  });

  // Tarifas de ICE (ejemplos comunes)
  const iceRate10 = await prisma.taxRate.upsert({
    where: {
      tax_type_id_code_percentage: {
        tax_type_id: taxTypeICE.id_tax_type,
        code_percentage: '3051',
      },
    },
    update: {},
    create: {
      tax_type_id: taxTypeICE.id_tax_type,
      code_percentage: '3051',
      calc_mode: 'PERCENT',
      percent_value: 10.00,
      description: 'ICE 10% - Bebidas alcohólicas',
      is_active: true,
    },
  });

  const iceRate75 = await prisma.taxRate.upsert({
    where: {
      tax_type_id_code_percentage: {
        tax_type_id: taxTypeICE.id_tax_type,
        code_percentage: '3610',
      },
    },
    update: {},
    create: {
      tax_type_id: taxTypeICE.id_tax_type,
      code_percentage: '3610',
      calc_mode: 'PERCENT',
      percent_value: 75.00,
      description: 'ICE 75% - Cigarrillos',
      is_active: true,
    },
  });

  // Tarifas de IRBPNR (específico por unidad)
  const irbpnrRateSpecific = await prisma.taxRate.upsert({
    where: {
      tax_type_id_code_percentage: {
        tax_type_id: taxTypeIRBPNR.id_tax_type,
        code_percentage: '5001',
      },
    },
    update: {},
    create: {
      tax_type_id: taxTypeIRBPNR.id_tax_type,
      code_percentage: '5001',
      calc_mode: 'SPECIFIC',
      specific_value: 0.02,
      description: 'IRBPNR 0.02 USD por envase',
      is_active: true,
    },
  });

  console.log('✅ Tarifas de impuestos creadas');
  console.log('   - IVA: 15%, 12%, 0%, No objeto, Exento');
  console.log('   - ICE: 10%, 75%');
  console.log('   - IRBPNR: $0.02 por envase\n');

  // ========================================
  // 5. EMPRESA (Datos reales del sender)
  // ========================================
  console.log('🏢 Creando empresa...');
  const company = await prisma.company.upsert({
    where: { ruc: '1719329136001' },
    update: {},
    create: {
      ruc: '1719329136001',
      business_name: 'CHAVEZ NIETO STEFANNY ALEXANDRA',
      commercial_name: 'CHAVEZ NIETO STEFANNY ALEXANDRA',
      legal_representative: 'CHAVEZ NIETO STEFANNY ALEXANDRA',
      matrix_address: 'Calle: ALEMANIA Numero: N31-70 Interseccion: VANCOUVER',
      city_id: quito.id_city,
      environment_id: envPruebas.id_environment, // Por defecto en PRUEBAS
      identification_type_id: tipoRuc.id_identification_type, // RUC (04)
      phone_number: '022226353',
      email: 'contabilidad.kotkasoft@gmail.com',
      is_active: true,
    },
  });
  console.log('✅ Empresa creada:', company.business_name);
  console.log('   RUC:', company.ruc, '\n');

  // ========================================
  // 4. ESTABLECIMIENTO (Código 001)
  // ========================================
  console.log('🏪 Creando establecimiento...');
  const establishment = await prisma.establishment.upsert({
    where: {
      company_id_establishment_number: {
        company_id: company.id_company,
        establishment_number: '001',
      },
    },
    update: {},
    create: {
      company_id: company.id_company,
      establishment_number: '001',
      name: 'MATRIZ',
      address: 'Calle: ALEMANIA Numero: N31-70 Interseccion: VANCOUVER',
      regime: 'RÉGIMEN GENERAL',
      phone_number: '022226353',
      email: 'contabilidad.kotkasoft@gmail.com',
      is_active: true,
    },
  });
  console.log('✅ Establecimiento creado:', establishment.name);
  console.log('   Código:', establishment.establishment_number);
  console.log('   ID:', establishment.id_establishment, '\n');

  // ========================================
  // 5. PUNTO DE EMISIÓN (Código 001)
  // ========================================
  console.log('💰 Creando punto de emisión...');
  const emissionPoint = await prisma.emissionPoint.upsert({
    where: {
      establishment_id_emission_number: {
        establishment_id: establishment.id_establishment,
        emission_number: '001',
      },
    },
    update: {},
    create: {
      establishment_id: establishment.id_establishment,
      emission_number: '001',
      name: 'CAJA 1',
      current_serial: '000000014', // Siguiente secuencial según tus datos
      initial_serial: '000000001',
      is_active: true,
    },
  });
  console.log('✅ Punto de emisión creado:', emissionPoint.name);
  console.log('   Código:', emissionPoint.emission_number);
  console.log('   Secuencial actual:', emissionPoint.current_serial);
  console.log('   ID:', emissionPoint.id_emission_point, '\n');

  // ========================================
  // 6. USUARIO ADMINISTRADOR
  // ========================================
  console.log('👤 Creando usuario administrador...');
  
  // Contraseña: admin123 (cambiar en producción)
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@kotkasoft.com' },
    update: {},
    create: {
      company_id: company.id_company,
      role_id: adminRole.id_role,
      full_name: 'Stefanny Alexandra Chavez Nieto',
      email: 'admin@kotkasoft.com',
      identification: '1719329136001', // Mismo RUC que la empresa
      password_hash: hashedPassword,
      phone_number: '022226353',
      is_active: true,
    },
  });
  console.log('✅ Usuario administrador creado');
  console.log('   Email:', adminUser.email);
  console.log('   Identificación:', adminUser.identification);
  console.log('   Password: admin123');
  console.log('   ID:', adminUser.id_user, '\n');

  // ========================================
  // 7. TIPOS DE DOCUMENTOS (SRI)
  // ========================================
  console.log('📄 Creando tipos de documentos...');
  const documentTypes = [
    {
      code: '01',
      name: 'FACTURA',
      description: 'Factura de venta',
    },
    {
      code: '03',
      name: 'LIQUIDACION DE COMPRA',
      description: 'Liquidación de compra de bienes y servicios',
    },
    {
      code: '04',
      name: 'NOTA DE CREDITO',
      description: 'Nota de crédito',
    },
    {
      code: '05',
      name: 'NOTA DE DEBITO',
      description: 'Nota de débito',
    },
    {
      code: '06',
      name: 'GUIA DE REMISION',
      description: 'Guía de remisión',
    },
    {
      code: '07',
      name: 'COMPROBANTE DE RETENCION',
      description: 'Comprobante de retención',
    },
  ];

  let facturaType;
  for (const type of documentTypes) {
    const created = await prisma.documentType.upsert({
      where: { code: type.code },
      update: {},
      create: {
        code: type.code,
        name: type.name,
        description: type.description,
        is_active: true,
      },
    });
    if (type.code === '01') facturaType = created;
  }
  console.log(`✅ ${documentTypes.length} tipos de documentos creados\n`);

  // ========================================
  // 8. TIPOS DE CONTRIBUYENTES
  // ========================================
  console.log('📋 Creando tipos de contribuyentes...');
  const taxPayerTypes = [
    {
      code: '01',
      name: 'PERSONA_NATURAL',
      description: 'Persona natural sin actividad empresarial',
    },
    {
      code: '02',
      name: 'SOCIEDAD',
      description: 'Persona jurídica o sociedad',
    },
    {
      code: '03',
      name: 'RISE',
      description: 'Régimen Impositivo Simplificado Ecuatoriano',
    },
    {
      code: '04',
      name: 'PERSONA_NATURAL_OBLIGADA',
      description: 'Persona natural obligada a llevar contabilidad',
    },
    {
      code: '05',
      name: 'CONTRIBUYENTE_ESPECIAL',
      description: 'Contribuyente especial del SRI',
    },
  ];

  let personaNaturalType;
  for (const type of taxPayerTypes) {
    const created = await prisma.taxPayerType.upsert({
      where: { code: type.code },
      update: {},
      create: {
        code: type.code,
        name: type.name,
        description: type.description,
        is_active: true,
      },
    });
    if (type.code === '01') personaNaturalType = created;
  }
  console.log(`✅ ${taxPayerTypes.length} tipos de contribuyentes creados\n`);

  // ========================================
  // 9. MÉTODOS DE PAGO
  // ========================================
  console.log('💳 Creando métodos de pago...');
  const paymentMethods = [
    {
      code: '01',
      name: 'SIN UTILIZACION DEL SISTEMA FINANCIERO',
      description: 'Efectivo, otros no detallados',
    },
    {
      code: '15',
      name: 'COMPENSACION DE DEUDAS',
      description: 'Compensación de deudas',
    },
    {
      code: '16',
      name: 'TARJETA DE DEBITO',
      description: 'Pago con tarjeta de débito',
    },
    {
      code: '17',
      name: 'DINERO ELECTRONICO',
      description: 'Dinero electrónico',
    },
    {
      code: '18',
      name: 'TARJETA PREPAGO',
      description: 'Tarjeta prepago',
    },
    {
      code: '19',
      name: 'TARJETA DE CREDITO',
      description: 'Pago con tarjeta de crédito',
    },
    {
      code: '20',
      name: 'OTROS CON UTILIZACION DEL SISTEMA FINANCIERO',
      description: 'Transferencias, depósitos, otros',
    },
    {
      code: '21',
      name: 'ENDOSO DE TITULOS',
      description: 'Endoso de títulos',
    },
  ];

  for (const method of paymentMethods) {
    await prisma.paymentMethod.upsert({
      where: { code: method.code },
      update: {},
      create: {
        code: method.code,
        name: method.name,
        description: method.description,
        is_active: true,
      },
    });
  }
  console.log(`✅ ${paymentMethods.length} métodos de pago creados\n`);

  // ========================================
  // 10. CONFIGURACIONES DEL SISTEMA
  // ========================================
  console.log('⚙️ Creando configuraciones del sistema...');
  const systemConfigs = [
    {
      key: 'SRI_RECEPTION_URL_PROD',
      value: 'https://cel.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl',
      description: 'URL de recepción de comprobantes del SRI - Producción',
    },
    {
      key: 'SRI_AUTHORIZATION_URL_PROD',
      value: 'https://cel.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl',
      description: 'URL de autorización de comprobantes del SRI - Producción',
    },
    {
      key: 'SRI_RECEPTION_URL_TEST',
      value: 'https://celc.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl',
      description: 'URL de recepción de comprobantes del SRI - Pruebas',
    },
    {
      key: 'SRI_AUTHORIZATION_URL_TEST',
      value: 'https://celc.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl',
      description: 'URL de autorización de comprobantes del SRI - Pruebas',
    },
    {
      key: 'DEFAULT_ENVIRONMENT',
      value: '1', // 1 = PRUEBAS, 2 = PRODUCCION
      description: 'Ambiente por defecto: 1 = Pruebas, 2 = Producción',
    },
    {
      key: 'DEFAULT_EMISSION_TYPE',
      value: '1',
      description: 'Tipo de emisión: 1 = Normal, 2 = Contingencia',
    },
    {
      key: 'DEFAULT_CURRENCY',
      value: 'DOLAR',
      description: 'Moneda por defecto',
    },
    {
      key: 'IVA_RATE_0',
      value: '0',
      description: 'Porcentaje de IVA 0%',
    },
    {
      key: 'IVA_RATE_12',
      value: '12',
      description: 'Porcentaje de IVA 12%',
    },
    {
      key: 'IVA_RATE_15',
      value: '15',
      description: 'Porcentaje de IVA 15%',
    },
  ];

  for (const config of systemConfigs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: {},
      create: {
        key: config.key,
        value: config.value,
        description: config.description,
        is_active: true,
      },
    });
  }
  console.log(`✅ ${systemConfigs.length} configuraciones creadas\n`);

  // ========================================
  // 11. CLIENTE (Datos reales del customer)
  // ========================================
  console.log('👤 Creando cliente...');
  const customer = await prisma.customer.upsert({
    where: {
      company_id_identification: {
        company_id: company.id_company,
        identification: '1714616123',
      },
    },
    update: {},
    create: {
      company_id: company.id_company,
      identification_type_id: tipoCedula.id_identification_type, // CÉDULA (05)
      identification: '1714616123',
      business_name: 'MOSQUERA VIZUETE SANTIAGO FERNANDO',
      address: 'Quito',
      city_id: quito.id_city,
      tax_payer_type_id: personaNaturalType?.id_tax_payer_type, // ✅ Usa el tipo de contribuyente
      is_active: true,
    },
  });
  console.log('✅ Cliente creado:', customer.business_name);
  console.log('   Identificación:', customer.identification);
  console.log('   Tipo contribuyente:', personaNaturalType?.name, '\n');

  // ========================================
  // 12. CATEGORÍA DE PRODUCTOS
  // ========================================
  console.log('📦 Creando categoría de productos...');
  const category = await prisma.productCategory.upsert({
    where: {
      company_id_name: {
        company_id: company.id_company,
        name: 'PRODUCTOS GENERALES',
      },
    },
    update: {},
    create: {
      company_id: company.id_company,
      name: 'PRODUCTOS GENERALES',
      description: 'Productos y servicios generales',
      is_active: true,
    },
  });
  console.log('✅ Categoría creada:', category.name, '\n');

  // ========================================
  // 13. PRODUCTO (Datos reales del detail)
  // ========================================
  console.log('🛍️ Creando producto...');
  const product = await prisma.product.upsert({
    where: {
      company_id_main_code: {
        company_id: company.id_company,
        main_code: 'PR001',
      },
    },
    update: {},
    create: {
      company_id: company.id_company,
      category_id: category.id_category,
      main_code: 'PR001',
      auxiliary_code: '',
      name: 'PRUEBA',
      description: 'Producto de prueba',
      unit_measure: 'UNIDAD',
      current_price: 1.00,
      cost_price: 0.80,
      stock_quantity: 100,
      min_stock: 10,
      has_iva: true,
      iva_percentage: 15, // Según tariffCodeIva: "4" = 15%
      has_ice: false,
      ice_percentage: 0,
      is_active: true,
    },
  });
  console.log('✅ Producto creado:', product.name);
  console.log('   Código:', product.main_code);
  console.log('   Precio:', product.current_price);
  console.log('   IVA:', product.iva_percentage + '%', '\n');

  // ========================================
  // 14. ASIGNAR IMPUESTOS AL PRODUCTO
  // ========================================
  console.log('💸 Asignando impuestos al producto...');
  
  // Asignar IVA 15% por defecto
  const productTaxIVA = await prisma.productTax.upsert({
    where: {
      product_id_tax_rate_id: {
        product_id: product.id_product,
        tax_rate_id: ivaRate15.id_tax_rate,
      },
    },
    update: {},
    create: {
      product_id: product.id_product,
      tax_rate_id: ivaRate15.id_tax_rate,
      is_default: true,
      sort_order: 2, // IVA se calcula después de ICE
    },
  });

  console.log('✅ Impuestos asignados al producto:');
  console.log('   - IVA 15% (código: 4, tipo: 2)');
  console.log('\n💡 Nota: Puedes agregar más impuestos (ICE, IRBPNR) según necesites');
  console.log('   Ejemplo:');
  console.log('   - ICE 10%: { tax_rate_id: iceRate10.id_tax_rate, sort_order: 1 }');
  console.log('   - IRBPNR: { tax_rate_id: irbpnrRateSpecific.id_tax_rate, sort_order: 3 }\n');

  // ========================================
  // RESUMEN
  // ========================================
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🎉 ¡SEED COMPLETADO EXITOSAMENTE!');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log('📊 DATOS CREADOS:');
  console.log('   ✅ 1 Ciudad: Quito');
  console.log('   ✅ 3 Roles: Admin, Contador, Usuario');
  console.log('   ✅ 1 Empresa: CHAVEZ NIETO STEFANNY ALEXANDRA');
  console.log('   ✅ 1 Establecimiento: MATRIZ (001)');
  console.log('   ✅ 1 Punto de Emisión: CAJA 1 (001)');
  console.log('   ✅ 1 Usuario: admin@kotkasoft.com');
  console.log('   ✅ 6 Tipos de Documentos (Factura, Nota Crédito, etc.)');
  console.log('   ✅ 5 Tipos de Contribuyentes');
  console.log('   ✅ 8 Métodos de Pago');
  console.log('   ✅ 10 Configuraciones del Sistema');
  console.log('   ✅ 1 Cliente: MOSQUERA VIZUETE SANTIAGO FERNANDO');
  console.log('   ✅ 1 Categoría: PRODUCTOS GENERALES');
  console.log('   ✅ 1 Producto: PRUEBA (PR001)');
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🔐 CREDENCIALES DE ACCESO');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('   Email:    admin@kotkasoft.com');
  console.log('   Password: admin123');
  console.log('   Rol:      Administrador');
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📋 IDs IMPORTANTES PARA TUS APIs');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`   Company ID:        ${company.id_company}`);
  console.log(`   Establishment ID:  ${establishment.id_establishment}`);
  console.log(`   Emission Point ID: ${emissionPoint.id_emission_point}`);
  console.log(`   User ID:           ${adminUser.id_user}`);
  console.log(`   Customer ID:       ${customer.id_customer}`);
  console.log(`   Product ID:        ${product.id_product}`);
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📝 EJEMPLO DE FACTURA (JSON)');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(JSON.stringify({
    establishment_id: establishment.id_establishment,
    payload: {
      environmentType: "1",
      sender: {
        identification: company.ruc,
        identificationType: "04",
        socialReason: company.business_name,
        mainAddress: company.matrix_address,
        specialContributor: "",
        requiredAccounting: false
      },
      voucher: {
        sequentialDocument: emissionPoint.current_serial,
        typeDocument: "01",
        addressEstablishment: establishment.address,
        pointCode: emissionPoint.emission_number,
        establishmentCode: establishment.establishment_number,
        propina: 0.00,
        totalSinImpuesto: 1.00,
        totalDiscount: 0.00,
        total: 1.15
      },
      customer: {
        identification: customer.identification,
        identificationType: customer.identification_type,
        socialReason: customer.business_name,
        address: customer.address
      },
      details: [
        {
          mainCode: product.main_code,
          auxiliaryCode: product.auxiliary_code,
          description: product.name,
          unitValue: product.current_price,
          amount: 1.0,
          discount: 0.00,
          tariffCodeIva: "4",
          valueIva: 0.15,
          subtotal: 1.00,
          total: 1.15
        }
      ],
      paymentForms: [
        {
          type: "01",
          total: 1.15,
          timeUnit: "dias",
          plazo: "0"
        }
      ],
      additionalAttributes: [
        {
          attribute: "Telefono",
          value: company.phone_number
        },
        {
          attribute: "Email",
          value: company.email
        }
      ]
    }
  }, null, 2));
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🚀 LISTO PARA PROBAR TUS APIs!');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
  console.log('💡 Próximos pasos:');
  console.log('   1. Implementa el endpoint de login (POST /api/auth/login)');
  console.log('   2. Implementa el endpoint de crear factura (POST /api/invoices)');
  console.log('   3. Implementa el endpoint de firmar factura (POST /api/invoices/:id/sign)');
  console.log('   4. Implementa el endpoint de autorizar factura (POST /api/invoices/:id/authorize)');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Error durante el seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

