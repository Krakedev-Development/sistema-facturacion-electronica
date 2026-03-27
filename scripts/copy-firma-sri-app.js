const fs = require('fs');
const path = require('path');

// Función para copiar directorios recursivamente
function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (let entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Copiar firma-sri-app desde src a dist
const srcPath = path.join(__dirname, '..', 'src', 'sri-firma-xml', 'firma-sri-app');
const destPath = path.join(__dirname, '..', 'dist', 'firma-sri-app');

if (fs.existsSync(srcPath)) {
  console.log('📁 Copiando firma-sri-app...');
  copyDir(srcPath, destPath);
  console.log('✅ firma-sri-app copiado exitosamente');
} else {
  console.log('⚠️  firma-sri-app no encontrado en src, continuando...');
}
