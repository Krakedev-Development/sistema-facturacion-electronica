const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testNewAuthSystem() {
  try {
    console.log('🔐 Probando nuevo sistema de autenticación...\n');
    
    // 1. Probar endpoint de login
    console.log('1. Probando POST /api/auth/token...');
    
    const loginResponse = await axios.post(`${BASE_URL}/api/auth/token`, {
      email: 'admin@empresa.com',
      password: '1234567890' // Usar la identificación como contraseña
    });
    
    console.log('✅ Login exitoso:');
    console.log('   Token:', loginResponse.data.data.token.substring(0, 50) + '...');
    console.log('   Usuario:', loginResponse.data.data.user.full_name);
    console.log('   Email:', loginResponse.data.data.user.email);
    console.log('   Compañía ID:', loginResponse.data.data.user.company_id);
    console.log('   Rol ID:', loginResponse.data.data.user.role_id);
    
    const token = loginResponse.data.data.token;
    
    // 2. Probar endpoint protegido con token
    console.log('\n2. Probando endpoint protegido con token...');
    
    const protectedResponse = await axios.get(`${BASE_URL}/api/auth/me`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Endpoint protegido accedido:');
    console.log('   Usuario:', protectedResponse.data.data.user.full_name);
    console.log('   Estado:', protectedResponse.data.data.user.is_active ? 'Activo' : 'Inactivo');
    
    // 3. Probar endpoint protegido sin token
    console.log('\n3. Probando endpoint protegido sin token...');
    
    try {
      await axios.get(`${BASE_URL}/api/auth/me`);
    } catch (error) {
      console.log('✅ Correctamente bloqueado sin token:', error.response.data.error);
    }
    
    // 4. Probar endpoint protegido con token inválido
    console.log('\n4. Probando endpoint protegido con token inválido...');
    
    try {
      await axios.get(`${BASE_URL}/api/auth/me`, {
        headers: {
          'Authorization': 'Bearer token-invalido'
        }
      });
    } catch (error) {
      console.log('✅ Correctamente bloqueado con token inválido:', error.response.data.error);
    }
    
    // 5. Probar cambio de contraseña
    console.log('\n5. Probando cambio de contraseña...');
    
    try {
      const changePasswordResponse = await axios.post(`${BASE_URL}/api/auth/change-password`, {
        currentPassword: '1234567890',
        newPassword: 'nuevaPassword123'
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('✅ Contraseña cambiada exitosamente:', changePasswordResponse.data.message);
      
      // Probar login con nueva contraseña
      console.log('\n6. Probando login con nueva contraseña...');
      
      const newLoginResponse = await axios.post(`${BASE_URL}/api/auth/token`, {
        email: 'admin@empresa.com',
        password: 'nuevaPassword123'
      });
      
      console.log('✅ Login con nueva contraseña exitoso');
      
    } catch (error) {
      console.log('⚠️ Error en cambio de contraseña:', error.response?.data?.error || error.message);
    }
    
    console.log('\n🎉 Todas las pruebas de autenticación completadas!');
    
  } catch (error) {
    console.error('❌ Error en prueba de autenticación:', error.response?.data || error.message);
    
    if (error.response?.status === 401) {
      console.log('\n💡 Sugerencias:');
      console.log('   - Verificar que existe un usuario con email "admin@empresa.com"');
      console.log('   - Verificar que la contraseña es "1234567890"');
      console.log('   - Verificar que el usuario está activo en la base de datos');
    }
  }
}

// Función para crear un usuario de prueba
async function createTestUser() {
  try {
    console.log('\n🔧 Creando usuario de prueba...');
    
    // Primero necesitamos crear una compañía y rol
    // Por ahora solo mostramos la estructura necesaria
    console.log('📋 Para crear un usuario de prueba, necesitas:');
    console.log('   1. Un rol activo en la tabla "roles"');
    console.log('   2. Una ciudad en la tabla "cities"');
    console.log('   3. Usar POST /api/companies para crear compañía + usuario');
    
  } catch (error) {
    console.error('❌ Error creando usuario de prueba:', error.message);
  }
}

// Ejecutar pruebas
testNewAuthSystem()
  .then(() => createTestUser())
  .catch(console.error);
