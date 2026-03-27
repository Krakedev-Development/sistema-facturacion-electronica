/**
 * Configuración de Puppeteer para Render
 * Optimizada para entornos de producción con recursos limitados
 */

export const PUPPETEER_CONFIG = {
  // Configuración de launch
  launch: {
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu',
      '--disable-web-security',
      '--disable-features=VizDisplayCompositor',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-extensions',
      '--disable-plugins',
      '--disable-default-apps',
      '--disable-sync',
      '--disable-translate',
      '--hide-scrollbars',
      '--mute-audio',
      '--no-default-browser-check',
      '--no-pings',
      '--disable-logging',
      '--disable-permissions-api',
      '--disable-notifications',
      '--disable-popup-blocking',
      '--disable-prompt-on-repost',
      '--disable-hang-monitor',
      '--disable-client-side-phishing-detection',
      '--disable-component-extensions-with-background-pages',
      '--disable-background-networking',
      '--disable-sync-preferences',
      '--metrics-recording-only',
      '--no-report-upload',
      '--safebrowsing-disable-auto-update',
      '--enable-automation',
      '--password-store=basic',
      '--use-mock-keychain',
      '--memory-pressure-off',
      '--max_old_space_size=4096',
      // Configuración adicional para Render
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-ipc-flooding-protection',
      '--disable-hang-monitor',
      '--disable-prompt-on-repost',
      '--disable-sync',
      '--disable-translate',
      '--disable-extensions',
      '--disable-plugins',
      '--disable-default-apps',
      '--disable-sync-preferences',
      '--disable-background-networking',
      '--disable-component-extensions-with-background-pages',
      '--disable-client-side-phishing-detection',
      '--disable-popup-blocking',
      '--disable-prompt-on-repost',
      '--disable-hang-monitor',
      '--disable-permissions-api',
      '--disable-notifications',
      '--disable-logging',
      '--no-pings',
      '--no-default-browser-check',
      '--mute-audio',
      '--hide-scrollbars',
      '--disable-translate',
      '--disable-sync',
      '--disable-default-apps',
      '--disable-plugins',
      '--disable-extensions',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling',
      '--disable-features=VizDisplayCompositor',
      '--disable-web-security',
      '--disable-gpu',
      '--no-zygote',
      '--no-first-run',
      '--disable-accelerated-2d-canvas',
      '--disable-dev-shm-usage',
      '--disable-setuid-sandbox',
      '--no-sandbox'
    ],
    headless: true,
    timeout: 300000, // 5 minutos
    protocolTimeout: 300000, // 5 minutos
    slowMo: 0,
    devtools: false,
    ignoreDefaultArgs: ['--disable-extensions'],
    ignoreHTTPSErrors: true,
    defaultViewport: {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1
    }
  },

  // Configuración de página
  page: {
    timeout: 300000, // 5 minutos
    navigationTimeout: 300000, // 5 minutos
    waitUntil: 'networkidle0' as const,
    waitForSelectorTimeout: 300000, // 5 minutos
    waitForFunctionTimeout: 300000, // 5 minutos
    waitForResponseTimeout: 300000, // 5 minutos
    waitForRequestTimeout: 300000, // 5 minutos
    waitForSelectorOptions: {
      timeout: 300000,
      visible: true
    }
  },

  // Configuración de PDF
  pdf: {
    format: 'A4' as const,
    printBackground: true,
    margin: {
      top: '16mm',
      right: '14mm',
      bottom: '16mm',
      left: '14mm'
    },
    timeout: 300000, // 5 minutos
    preferCSSPageSize: false,
    displayHeaderFooter: false,
    scale: 1
  },

  // Configuración de Render específica
  render: {
    // Timeouts más agresivos para Render
    timeout: 120000, // 2 minutos
    protocolTimeout: 120000, // 2 minutos
    navigationTimeout: 120000, // 2 minutos
    pageTimeout: 120000, // 2 minutos
    pdfTimeout: 120000, // 2 minutos
    // Configuración optimizada para Render
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-web-security',
      '--disable-features=VizDisplayCompositor',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-extensions',
      '--disable-plugins',
      '--disable-default-apps',
      '--disable-sync',
      '--disable-translate',
      '--hide-scrollbars',
      '--mute-audio',
      '--no-default-browser-check',
      '--no-pings',
      '--disable-logging',
      '--disable-permissions-api',
      '--disable-notifications',
      '--disable-popup-blocking',
      '--disable-prompt-on-repost',
      '--disable-hang-monitor',
      '--disable-client-side-phishing-detection',
      '--disable-component-extensions-with-background-pages',
      '--disable-background-networking',
      '--disable-sync-preferences',
      '--metrics-recording-only',
      '--no-report-upload',
      '--safebrowsing-disable-auto-update',
      '--enable-automation',
      '--password-store=basic',
      '--use-mock-keychain',
      '--memory-pressure-off',
      '--max_old_space_size=2048'
    ],
    headless: true,
    devtools: false,
    ignoreDefaultArgs: ['--disable-extensions'],
    ignoreHTTPSErrors: true,
    defaultViewport: {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1
    }
  },

  // Configuración específica para Render
  renderSpecific: {
    // Variables de entorno para Render
    env: {
      NODE_ENV: process.env.NODE_ENV || 'production',
      RENDER: process.env.RENDER || 'false',
      // Configurar Chrome para Render
      CHROME_BIN: process.env.CHROME_BIN || '/usr/bin/google-chrome-stable',
      PUPPETEER_SKIP_CHROMIUM_DOWNLOAD: 'true',
      PUPPETEER_EXECUTABLE_PATH: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/google-chrome-stable'
    }
  }
};

/**
 * Obtener configuración optimizada para el entorno actual
 */
export function getPuppeteerConfig() {
  const isRender = process.env.RENDER === 'true' || process.env.NODE_ENV === 'production';
  
  if (isRender) {
    console.log('🚀 Usando configuración optimizada para Render');
    return {
      ...PUPPETEER_CONFIG.launch,
      args: [
        ...PUPPETEER_CONFIG.launch.args,
        '--single-process', // Importante para Render
        '--no-zygote'
      ]
    };
  }
  
  console.log('💻 Usando configuración para desarrollo local');
  return {
    ...PUPPETEER_CONFIG.launch,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox'
    ]
  };
}

/**
 * Configurar timeouts para una página
 */
export async function configurePageTimeouts(page: any) {
  await page.setDefaultTimeout(PUPPETEER_CONFIG.page.timeout);
  await page.setDefaultNavigationTimeout(PUPPETEER_CONFIG.page.navigationTimeout);
  
  // Configurar viewport
  await page.setViewport(PUPPETEER_CONFIG.launch.defaultViewport);
  
  // Configurar user agent
  await page.setUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  console.log('⏱️ Timeouts configurados:', {
    timeout: PUPPETEER_CONFIG.page.timeout,
    navigationTimeout: PUPPETEER_CONFIG.page.navigationTimeout
  });
}
