// Firma el APK de release con la llave propia, no con la de pruebas que pone Expo.
// La llave y sus claves viven fuera del repositorio, en %USERPROFILE%\.gradle\gradle.properties:
//   MIUPC_STORE_FILE, MIUPC_STORE_PASSWORD, MIUPC_KEY_ALIAS, MIUPC_KEY_PASSWORD
// Sin esas líneas el armado de release se detiene ("missing required property storeFile"):
// nunca sale firmado con la llave de pruebas,
// porque una actualización solo se instala si va firmada con la misma llave que la primera.
const { withAppBuildGradle } = require('expo/config-plugins');

const BLOQUE = `        release {
            if (findProperty('MIUPC_STORE_FILE')) {
                storeFile file(findProperty('MIUPC_STORE_FILE'))
                storePassword findProperty('MIUPC_STORE_PASSWORD')
                keyAlias findProperty('MIUPC_KEY_ALIAS')
                keyPassword findProperty('MIUPC_KEY_PASSWORD')
            }
        }
`;

module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    let g = c.modResults.contents;
    if (!g.includes('MIUPC_STORE_FILE')) {
      g = g.replace(/signingConfigs \{\n/, (m) => m + BLOQUE);
      g = g.replace(
        /(\n\s*release \{\n(?:\s*\/\/.*\n)*\s*)signingConfig signingConfigs\.debug/,
        '$1signingConfig signingConfigs.release',
      );
    }
    if (!g.includes('MIUPC_STORE_FILE') || !g.includes('signingConfig signingConfigs.release')) {
      throw new Error('plugins/firma.js: cambió la plantilla de build.gradle; revisa el bloque de firma.');
    }
    c.modResults.contents = g;
    return c;
  });
