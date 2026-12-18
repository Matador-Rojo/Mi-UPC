<div align="center">

<p>
  <img src="assets/logo-upc-rojo.png" alt="Mi UPC" width="92" />
</p>

<h1>Mi UPC</h1>

<p>
  App alternativa de <strong>Mi UPC</strong> para Android (React Native + Expo): horario, notas, cursos de Blackboard y TIU disponible sin internet, con actualización automática desde GitHub Releases.
</p>

<p>
  <a href="https://github.com/Matador-Rojo/Mi-UPC/releases/latest"><img src="https://img.shields.io/github/v/release/Matador-Rojo/Mi-UPC?label=release&style=flat-square&labelColor=141B32&color=E50A17" alt="Última versión"></a>
  <a href="https://github.com/Matador-Rojo/Mi-UPC/releases"><img src="https://img.shields.io/github/downloads/Matador-Rojo/Mi-UPC/total?label=descargas&style=flat-square&labelColor=141B32&color=E50A17" alt="Descargas"></a>
  <img src="https://img.shields.io/badge/Android-APK%20propio-E50A17?style=flat-square&labelColor=141B32" alt="Android APK">
  <a href="LICENCIAS.md"><img src="https://img.shields.io/badge/licencias-ver%20detalle-141B32?style=flat-square&labelColor=141B32&color=42526A" alt="Licencias"></a>
</p>

<p>
  <a href="https://github.com/Matador-Rojo/Mi-UPC/releases/latest">
    <img src="https://img.shields.io/badge/Descargar%20APK%20(Android)-GitHub%20Releases-E50A17?style=for-the-badge&logo=android&logoColor=white" alt="Descargar APK para Android">
  </a>
</p>

<p>
  <a href="#instalación-en-android-apk">Instalar APK</a> ·
  <a href="#qué-incluye">Qué incluye</a> ·
  <a href="#desarrollo-y-expo-go">Expo Go</a> ·
  <a href="#estructura-del-proyecto">Estructura</a> ·
  <a href="LICENCIAS.md">Licencias</a>
</p>

</div>

---

## Qué incluye

- **TIU virtual sin internet:** abre hasta **48 horas** después de la última actualización de matrícula. La primera vez permite iniciar sesión con tu cuenta de Mi UPC desde el propio TIU para descargar y guardar tu foto en el teléfono; a partir de ahí se muestra directamente.
- **Inicio de sesión institucional con Microsoft:** dentro de la propia app, con recuperación si Android cierra la página por falta de memoria.
- **Horario** e **historial de notas**.
- **Cursos de Blackboard dentro de la app:** carpetas, páginas, archivos, PDF, imágenes, enlaces y evaluaciones sin salir al navegador.
- **Modo claro y modo oscuro** en toda la app (también en el TIU).
- **Actualización automática:** consulta GitHub Releases, verifica la huella **SHA-256** antes de instalar y abre el instalador de Android desde **Perfil → Ajustes → Actualizaciones**.

## Privacidad

- **Sin servidor propio ni IA externa:** la app se conecta directamente a los servicios oficiales de Microsoft, Mi UPC y Blackboard.
- **Tu contraseña** se escribe únicamente en la página oficial de Microsoft; la app nunca la pide, guarda ni registra.
- **La foto del TIU** queda guardada por cuenta en este teléfono incluso al cerrar sesión. Si la foto está guardada, el TIU la lee sin conectarse ni volver a pedir permiso. Puedes eliminarla borrando los datos de la aplicación. La vigencia de la matrícula se comprueba por separado.

## Instalación en Android (APK)

1. Ve a [GitHub Releases](https://github.com/Matador-Rojo/Mi-UPC/releases/latest) y descarga el archivo `MiUPC-*.apk`.
2. Abre el archivo en tu teléfono y concede el permiso para instalar aplicaciones de fuentes desconocidas cuando Android lo solicite.
3. A partir de esta versión podrás actualizar directamente desde **Perfil → Ajustes → Actualizaciones**.

### Verificar integridad (SHA-256)

Cada release incluye su archivo `.sha256` y `SHA256SUMS`. Puedes comprobar la huella antes de instalar:

```powershell
# Windows (PowerShell)
Get-FileHash .\MiUPC-1.0.0.apk -Algorithm SHA256
```

```bash
# Linux / macOS
sha256sum -c MiUPC-1.0.0.apk.sha256
```

## Desarrollo y Expo Go

### Requisitos

- [Node.js](https://nodejs.org/) instalado en tu computadora.
- **Expo Go** en tu celular (Android o iPhone), en la **misma red Wi-Fi** que la PC.

### Ejecutar en Expo Go

```powershell
npm install
npx expo start
```

Escanea el código QR desde **Expo Go** (Android) o la **Cámara** (iPhone).

> **¿Se queda cargando en Windows?** Si el Firewall bloquea el puerto `8081`, abre **PowerShell como Administrador** y ejecuta:
>
> ```powershell
> New-NetFirewallRule -DisplayName "Expo Mi UPC" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow -Profile Any
> ```

### Foto del TIU

Cuando el alumno tiene matrícula vigente y aún no hay foto guardada para su cuenta, la pantalla de **TIU** muestra el botón **Iniciar sesión en Mi UPC**. Al pulsarlo, abre el inicio de sesión de Microsoft con código de autorización y PKCE (`S256`) usando el cliente público móvil de Mi UPC (`openid profile user.read`, sin `offline_access`), valida que la identidad coincida con la cuenta activa y descarga la foto una sola vez desde `data_alumno/v4/foto` con las cabeceras de la app oficial (`Authorization`, `ssoToken`, `Content-Type` y `plataforma: app`).

El token temporal se usa únicamente en memoria y no se guarda en el dispositivo. La imagen solo se almacena en SQLite (bajo `foto-upc:v1:<cuenta>`) tras comprobar su formato y lectura. En las siguientes aperturas —incluso sin internet o tras volver a entrar con la misma cuenta— el TIU muestra la foto guardada directamente sin pedir iniciar sesión de nuevo.

### Pruebas y compilación del APK

```powershell
npx tsc --noEmit
npm test
```

Para armar el APK de release localmente (requiere Android SDK y las propiedades de firma en `%USERPROFILE%\.gradle\gradle.properties`, fuera del repositorio):

```powershell
npx expo prebuild --platform android --clean
cd android; .\gradlew.bat assembleRelease
```

## Estructura del proyecto

```text
.
├── App.tsx                  # Arranque, navegación principal y gestión de actualizaciones
├── app.json                 # Configuración de Expo, versión y plugins de Android
├── assets/                  # Íconos, fuentes, animación del TIU y gráficos del menú
├── plugins/
│   ├── actualizador.js      # Módulo nativo Android (FileProvider + SHA-256 + ACTION_VIEW)
│   ├── cmake.js             # Configuración de CMake para Windows
│   └── firma.js             # Firma local de release (lee la llave fuera del repo)
├── src/
│   ├── Bienvenida.tsx       # Portada, activación de cuenta y visor web interno
│   ├── Acceso.tsx           # Inicio de sesión OAuth/PKCE con Microsoft
│   ├── AccesoFotoTiu.tsx    # Inicio de sesión de Mi UPC en el TIU para la primera descarga de la foto
│   ├── Web.tsx              # WebView con recuperación ante cierres por memoria
│   ├── Horario.tsx          # Horario de clases (Inicio)
│   ├── Cursos.tsx / Curso.tsx / Aula.tsx / visor.ts  # Blackboard integrado
│   ├── Tiu.tsx              # TIU sin internet y foto institucional
│   ├── Notas.tsx            # Historial de notas (Académico)
│   ├── Perfil.tsx           # Datos del alumno, ayuda, modo oscuro y actualizaciones
│   ├── actualizador.ts / instalador.ts               # Actualizador desde GitHub Releases
│   ├── miupc.ts / blackboard.ts                      # Consultas y reglas de datos
│   └── estilo.ts / Avisos.tsx / Menu.tsx             # Sistema visual claro/oscuro
└── LICENCIAS.md             # Licencias de terceros y avisos de activos
```

## Licencias y avisos

- Proyecto independiente de prototipo estudiantil, no afiliado oficialmente a la UPC.
- Consulta [LICENCIAS.md](LICENCIAS.md) para ver el detalle completo de licencias de terceros (código adaptado de `campus-cli`, tipografías, MediaPipe, PDF.js y activos gráficos).
