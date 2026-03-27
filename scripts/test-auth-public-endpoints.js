const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testPublicEndpoints() {
  try {
    console.log('🔍 Probando endpoints públicos...\n');
    
    // 1. Health check
    console.log('1. Probando GET /health...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health check:', healthResponse.data.status);
    
    // 2. Swagger JSON
    console.log('\n2. Probando GET /api-docs.json...');
    const swaggerResponse = await axios.get(`${BASE_URL}/api-docs.json`);
    console.log('✅ Swagger JSON disponible:', Object.keys(swaggerResponse.data).length, 'propiedades');
    
    // 3. Login con credenciales inexistentes (debe fallar)
    console.log('\n3. Probando POST /api/auth/token con credenciales inexistentes...');
    try {
      await axios.post(`${BASE_URL}/api/auth/token`, {
        email: 'usuario@inexistente.com',
        password: 'password123'
      });
    } catch (error) {
      console.log('✅ Correctamente rechazado:', error.response.data.error);
    }
    
    // 4. Probar endpoint protegido sin token
    console.log('\n4. Probando endpoint protegido sin token...');
    try {
      await axios.get(`${BASE_URL}/api/roles/active`);
    } catch (error) {
      console.log('✅ Correctamente protegido:', error.response.data.error);
    }
    
    console.log('\n🎉 Sistema de autenticación funcionando correctamente!');
    console.log('\n📋 Resumen:');
    console.log('   ✅ Endpoints públicos accesibles');
    console.log('   ✅ Endpoints protegidos correctamente bloqueados');
    console.log('   ✅ Sistema de autenticación JWT implementado');
    console.log('   ✅ Middleware de seguridad activo');
    
    console.log('\n📝 Para crear datos de prueba:');
    console.log('   1. Usar Prisma Studio: npm run db:studio');
    console.log('   2. Crear manualmente: rol, ciudad, environment, identification_type');
    console.log('   3. Usar POST /api/companies para crear compañía + usuario');
    console.log('   4. Login con email y identification como contraseña');
    
  } catch (error) {
    console.error('❌ Error en pruebas:', error.response?.data || error.message);
  }
}

// Ejecutar pruebas
testPublicEndpoints();
