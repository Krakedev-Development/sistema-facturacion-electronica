const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function createTestData() {
  try {
    console.log('🔧 Creando datos de prueba para autenticación...\n');
    
    // 1. Crear un rol de prueba
    console.log('1. Creando rol de prueba...');
    
    const roleResponse = await axios.post(`${BASE_URL}/api/roles`, {
      name: 'Administrador',
      code_role: 'ADMIN',
      description: 'Rol de administrador del sistema',
      is_active: true
    });
    
    console.log('✅ Rol creado:', roleResponse.data.data.name);
    const roleId = roleResponse.data.data.id_role;
    
    // 2. Crear una ciudad de prueba
    console.log('\n2. Creando ciudad de prueba...');
    
    const cityResponse = await axios.post(`${BASE_URL}/api/cities`, {
      name: 'Quito',
      is_active: true
    });
    
    console.log('✅ Ciudad creada:', cityResponse.data.data.name);
    const cityId = cityResponse.data.data.id_city;
    
    // 3. Crear un environment de prueba
    console.log('\n3. Creando environment de prueba...');
    
    const environmentResponse = await axios.post(`${BASE_URL}/api/environments`, {
      code: '1',
      name: 'PRUEBAS',
      description: 'Ambiente de pruebas',
      is_active: true
    });
    
    console.log('✅ Environment creado:', environmentResponse.data.data.name);
    const environmentId = environmentResponse.data.data.id_environment;
    
    // 4. Crear un tipo de identificación
    console.log('\n4. Creando tipo de identificación...');
    
    const identificationTypeResponse = await axios.post(`${BASE_URL}/api/identification-types`, {
      code: '04',
      name: 'RUC',
      description: 'Registro Único de Contribuyentes',
      is_active: true
    });
    
    console.log('✅ Tipo de identificación creado:', identificationTypeResponse.data.data.name);
    const identificationTypeId = identificationTypeResponse.data.data.id_identification_type;
    
    // 5. Crear una compañía con usuario
    console.log('\n5. Creando compañía con usuario...');
    
    const companyResponse = await axios.post(`${BASE_URL}/api/companies`, {
      // Datos de la compañía
      ruc: '1719329136001',
      business_name: 'EMPRESA DE PRUEBA S.A.',
      commercial_name: 'Empresa Prueba',
      legal_representative: 'Juan Pérez',
      matrix_address: 'Av. Principal 123, Quito',
      city_id: cityId,
      environment_id: environmentId,
      identification_type_id: identificationTypeId,
      required_accounting: false,
      phone_number: '022333444',
      email: 'contacto@empresaprueba.com',
      website: 'https://empresaprueba.com',
      
      // Datos del usuario
      user_full_name: 'Juan Pérez',
      user_email: 'admin@empresaprueba.com',
      user_identification: '1234567890',
      user_phone_number: '0987654321',
      role_id: roleId
    });
    
    console.log('✅ Compañía y usuario creados:');
    console.log('   Compañía:', companyResponse.data.data.company.business_name);
    console.log('   Usuario:', companyResponse.data.data.user.full_name);
    console.log('   Email:', companyResponse.data.data.user.email);
    console.log('   Identificación:', companyResponse.data.data.user.identification);
    
    console.log('\n🎉 Datos de prueba creados exitosamente!');
    console.log('\n📋 Credenciales para login:');
    console.log('   Email: admin@empresaprueba.com');
    console.log('   Contraseña: 1234567890');
    
    return {
      roleId,
      cityId,
      environmentId,
      identificationTypeId,
      companyId: companyResponse.data.data.company.id_company,
      userId: companyResponse.data.data.user.id_user
    };
    
  } catch (error) {
    console.error('❌ Error creando datos de prueba:', error.response?.data || error.message);
    
    if (error.response?.status === 409) {
      console.log('\n💡 Algunos datos ya existen. Continuando con las pruebas...');
    }
    
    throw error;
  }
}

async function testLoginWithTestData() {
  try {
    console.log('\n🔐 Probando login con datos de prueba...');
    
    const loginResponse = await axios.post(`${BASE_URL}/api/auth/token`, {
      email: 'admin@empresaprueba.com',
      password: '1234567890'
    });
    
    console.log('✅ Login exitoso!');
    console.log('   Token:', loginResponse.data.data.token.substring(0, 50) + '...');
    console.log('   Usuario:', loginResponse.data.data.user.full_name);
    console.log('   Compañía:', loginResponse.data.data.user.company_id);
    
    return loginResponse.data.data.token;
    
  } catch (error) {
    console.error('❌ Error en login:', error.response?.data || error.message);
    throw error;
  }
}

// Ejecutar creación de datos y prueba
createTestData()
  .then(() => testLoginWithTestData())
  .then(() => {
    console.log('\n🎉 Sistema de autenticación funcionando correctamente!');
    console.log('\n📝 Para probar manualmente:');
    console.log('   curl -X POST http://localhost:3000/api/auth/token \\');
    console.log('        -H "Content-Type: application/json" \\');
    console.log('        -d \'{"email":"admin@empresaprueba.com","password":"1234567890"}\'');
  })
  .catch(console.error);
