# Usar imagen de Node.js con Java incluido
FROM node:18-bullseye

# Instalar Java (OpenJDK 11) y dependencias de Chromium/Chrome para Puppeteer
RUN apt-get update && \
    apt-get install -y \
      default-jre \
      fonts-liberation \
      libasound2 \
      libatk-bridge2.0-0 \
      libnss3 \
      libx11-xcb1 \
      libxcomposite1 \
      libxdamage1 \
      libxfixes3 \
      libxrandr2 \
      libgtk-3-0 \
      libxshmfence1 \
      libdrm2 \
      libgbm1 \
      libpango-1.0-0 \
      libcups2 && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# Verificar instalación de Java
RUN java -version

# Crear directorio de trabajo
WORKDIR /app

# Copiar archivos de configuración y Prisma antes de instalar
COPY package*.json ./
COPY tsup.config.ts ./
COPY tsconfig.json ./
COPY prisma ./prisma

# Instalar dependencias sin ejecutar postinstall (que requiere Prisma)
RUN npm install --ignore-scripts

# Descargar Chrome administrado por Puppeteer (necesario para generar PDFs)
RUN npx puppeteer browsers install chrome

# Generar Prisma Client
RUN npx prisma generate

# Copiar el resto del código fuente
COPY src ./src
COPY scripts ./scripts

# Build del proyecto (compila TypeScript y copia firma-sri-app)
RUN npm run build

# Asegurar permisos de ejecución para el script de firma en Linux (Render)
RUN chmod +x dist/firma-sri-app/firmar.sh || true

# Exponer puerto
EXPOSE 3000

# Variables de entorno por defecto
ENV NODE_ENV=production
ENV PORT=3000

# Comando de inicio
CMD ["node", "dist/index.js"]

