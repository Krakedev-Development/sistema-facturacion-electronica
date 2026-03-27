const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function debugUsers() {
  try {
    console.log('🔍 Verificando usuarios en la base de datos...\n');
    
    // Obtener todos los usuarios
    const users = await prisma.user.findMany({
      select: {
        id_user: true,
        email: true,
        full_name: true,
        is_active: true,
        password_hash: true,
        company_id: true,
        role_id: true,
        identification: true,
        created_at: true,
        last_login: true
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    console.log(`📊 Total de usuarios encontrados: ${users.length}\n`);

    if (users.length === 0) {
      console.log('❌ No hay usuarios en la base de datos');
      return;
    }

    // Mostrar información de cada usuario
    users.forEach((user, index) => {
      console.log(`👤 Usuario ${index + 1}:`);
      console.log(`   ID: ${user.id_user}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Nombre: ${user.full_name}`);
      console.log(`   Activo: ${user.is_active ? '✅ Sí' : '❌ No'}`);
      console.log(`   Identificación: ${user.identification || 'No especificada'}`);
      console.log(`   Company ID: ${user.company_id}`);
      console.log(`   Role ID: ${user.role_id}`);
      console.log(`   Password Hash: ${user.password_hash ? '✅ Existe' : '❌ No existe'}`);
      console.log(`   Creado: ${user.created_at}`);
      console.log(`   Último login: ${user.last_login || 'Nunca'}`);
      console.log('   ' + '-'.repeat(50));
    });

    // Verificar usuarios activos
    const activeUsers = users.filter(user => user.is_active);
    console.log(`\n✅ Usuarios activos: ${activeUsers.length}`);

    // Verificar usuarios con contraseña
    const usersWithPassword = users.filter(user => user.password_hash);
    console.log(`🔐 Usuarios con contraseña: ${usersWithPassword.length}`);

    // Verificar usuarios activos con contraseña
    const activeUsersWithPassword = users.filter(user => user.is_active && user.password_hash);
    console.log(`🎯 Usuarios activos con contraseña: ${activeUsersWithPassword.length}`);

    if (activeUsersWithPassword.length > 0) {
      console.log('\n📋 Usuarios que pueden hacer login:');
      activeUsersWithPassword.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.email} (${user.full_name})`);
      });
    }

  } catch (error) {
    console.error('❌ Error al verificar usuarios:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugUsers();
