import { PrismaClient } from '@prisma/client';
import { AuthService } from '../src/services/authService';

const prisma = new PrismaClient();
const authService = new AuthService();

async function createTestData() {
  try {
    console.log('🔧 Creando datos de prueba usando Prisma...\n');
    
    // 1. Crear rol
    console.log('1. Creando rol de prueba...');
    const role = await prisma.role.upsert({
      where: { code_role: 'ADMIN' },
      update: {},
      create: {
        name: 'Administrador',
        code_role: 'ADMIN',
        description: 'Rol de administrador del sistema',
        is_active: true
      }
    });
    console.log('✅ Rol creado:', role.name);
    
    // 2. Crear ciudad
    console.log('\n2. Creando ciudad de prueba...');
    const city = await prisma.city.upsert({
      where: { name: 'Quito' },
      update: {},
      create: {
        name: 'Quito',
        is_active: true
      }
    });
    console.log('✅ Ciudad creada:', city.name);
    
    // 3. Crear environment
    console.log('\n3. Creando environment de prueba...');
    const environment = await prisma.environment.upsert({
      where: { code: '1' },
      update: {},
      create: {
        code: '1',
        name: 'PRUEBAS',
        description: 'Ambiente de pruebas',
        is_active: true
      }
    });
    console.log('✅ Environment creado:', environment.name);
    
    // 4. Crear tipo de identificación
    console.log('\n4. Creando tipo de identificación...');
    const identificationType = await prisma.identificationType.upsert({
      where: { code: '04' },
      update: {},
      create: {
        code: '04',
        name: 'RUC',
        description: 'Registro Único de Contribuyentes',
        is_active: true
      }
    });
    console.log('✅ Tipo de identificación creado:', identificationType.name);
    
    // 5. Crear compañía
    console.log('\n5. Creando compañía de prueba...');
    const company = await prisma.company.upsert({
      where: { ruc: '1719329136001' },
      update: {},
      create: {
        ruc: '1719329136001',
        business_name: 'EMPRESA DE PRUEBA S.A.',
        commercial_name: 'Empresa Prueba',
        legal_representative: 'Juan Pérez',
        matrix_address: 'Av. Principal 123, Quito',
        city_id: city.id_city,
        environment_id: environment.id_environment,
        identification_type_id: identificationType.id_identification_type,
        required_accounting: false,
        phone_number: '022333444',
        email: 'contacto@empresaprueba.com',
        website: 'https://empresaprueba.com',
        is_active: true
      }
    });
    console.log('✅ Compañía creada:', company.business_name);
    
    // 6. Crear usuario usando el servicio de autenticación
    console.log('\n6. Creando usuario de prueba...');
    try {
      const user = await authService.createUser({
        company_id: company.id_company,
        role_id: role.id_role,
        full_name: 'Juan Pérez',
        email: 'admin@empresaprueba.com',
        identification: '1234567890',
        phone_number: '0987654321',
        password: '1234567890' // Usar la identificación como contraseña
      });
      
      console.log('✅ Usuario creado:', user.full_name);
      console.log('   Email:', user.email);
      console.log('   Identificación:', user.identification);
      
    } catch (error: any) {
      if (error.message.includes('Ya existe un usuario con ese email')) {
        console.log('⚠️ Usuario ya existe, continuando...');
      } else {
        throw error;
      }
    }
    
    console.log('\n🎉 Datos de prueba creados exitosamente!');
    console.log('\n📋 Credenciales para login:');
    console.log('   Email: admin@empresaprueba.com');
    console.log('   Contraseña: 1234567890');
    
    return {
      roleId: role.id_role,
      cityId: city.id_city,
      environmentId: environment.id_environment,
      identificationTypeId: identificationType.id_identification_type,
      companyId: company.id_company
    };
    
  } catch (error: any) {
    console.error('❌ Error creando datos de prueba:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Ejecutar creación de datos
createTestData()
  .then(() => {
    console.log('\n✅ Datos de prueba listos. Ahora puedes probar el login.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
