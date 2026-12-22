<div align="center">

<p>
  <img src="assets/iconos/claro.png" alt="Mi UPC" width="110" />
</p>

<h1>Mi UPC</h1>

<p>
  App alternativa, rápida y sin servidor propio de <strong>Mi UPC</strong> para Android (React Native + Expo):
  horario, notas, cursos de Blackboard, TIU disponible sin internet, íconos personalizables y actualización verificada desde GitHub Releases.
</p>

<p>
  <a href="https://github.com/Matador-Rojo/Mi-UPC/releases/latest"><img src="https://img.shields.io/github/v/release/Matador-Rojo/Mi-UPC?label=release&style=flat-square&labelColor=0B1020&color=E50A17" alt="Última versión"></a>
  <a href="https://github.com/Matador-Rojo/Mi-UPC/releases"><img src="https://img.shields.io/github/downloads/Matador-Rojo/Mi-UPC/total?label=descargas&style=flat-square&labelColor=0B1020&color=E50A17" alt="Descargas"></a>
  <a href="https://github.com/Matador-Rojo/Mi-UPC/actions/workflows/prs.yaml"><img src="https://img.shields.io/github/actions/workflow/status/Matador-Rojo/Mi-UPC/prs.yaml?branch=master&label=checks&style=flat-square&labelColor=0B1020&color=E50A17" alt="PR Checks"></a>
  <img src="https://img.shields.io/badge/Android-APK%20firmado-E50A17?style=flat-square&labelColor=0B1020" alt="Android APK">
  <img src="https://img.shields.io/badge/React%20Native-Expo-1E2447?style=flat-square&labelColor=0B1020&color=42526A" alt="React Native + Expo">
  <a href="LICENCIAS.md"><img src="https://img.shields.io/badge/licencias-ver%20detalle-1E2447?style=flat-square&labelColor=0B1020&color=42526A" alt="Licencias"></a>
</p>

<p>
  <a href="https://github.com/Matador-Rojo/Mi-UPC/releases/latest">
    <img src="https://img.shields.io/badge/Descargar%20APK%20(Android)-GitHub%20Releases-E50A17?style=for-the-badge&logo=android&logoColor=white" alt="Descargar APK para Android">
  </a>
</p>

<p>
  <a href="#por-qué-mi-upc">Por qué Mi UPC</a> ·
  <a href="#qué-incluye">Qué incluye</a> ·
  <a href="#íconos-del-aplicativo">Íconos</a> ·
  <a href="#arquitectura">Arquitectura</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="#instalación-en-android-apk">Instalar APK</a> ·
  <a href="#compilación-y-desarrollo">Compilar</a>
</p>

</div>

---

## Por qué Mi UPC

La app oficial suele cerrar la sesión ante cortes breves de internet, tarda en abrir o falla al mostrar el TIU justo al entrar al campus. **Mi UPC** nace como un prototipo estudiantil liviano y directo:

- **Sin servidor propio:** tu teléfono consulta directamente los servicios de Microsoft, Mi UPC, Fotos UPC y Blackboard. En Android, el lector PDF viene en el APK y los documentos se descargan de Blackboard. El actualizador consulta GitHub Releases.
- **Sin publicidad ni telemetría propia:** las copias para uso sin conexión se guardan en el dispositivo.
- **Pensada para funcionar sin conexión:** el TIU, el horario y los datos ya consultados siguen abriendo aunque no tengas señal en el campus.
- **APK nativo propio con auto-actualización:** se compila y firma en GitHub Actions. La app comprueba la firma del APK y la huella **SHA-256** antes de abrir el instalador de Android.

## Qué incluye

**Acceso y sesión**

- Inicio de sesión institucional con **Microsoft OAuth 2.0 + PKCE (`S256`)** dentro de la propia app.
- Recuperación automática del flujo si Android cierra el WebView por falta de memoria mientras buscas tu código de verificación (`Web.tsx`).
- Renovación silenciosa sin cerrar la cuenta ante cortes momentáneos de red.

**TIU virtual y foto del alumno**

- **TIU virtual disponible sin internet** hasta **48 horas** después de la última comprobación de matrícula, siempre en modo claro y con fondo vectorial animado (`Lottie`).
- **Foto automática desde Fotos UPC** con el mismo inicio de sesión de Microsoft (descarga el JPG aprobado y lo guarda por cuenta en el teléfono, incluso en modo avión).
- **Cambio manual de foto** en **Perfil → Ajustes → Foto del TIU** con MediaPipe. En Android el revisor y sus modelos vienen en el APK, así que la revisión funciona sin internet y la foto se procesa en el teléfono.

**Vida académica**

- **Inicio:** el aula de tu próxima clase en grande, horario de hoy y mañana, entregas cercanas, avisos y accesos rápidos. El horario completo se ve por día, semana o lista, con un color propio por curso.
- **Cursos:** cursos del ciclo con profesor, notas, simulador de promedio, horario y asistencia. El contenido del aula virtual se abre dentro de la app: carpetas, páginas, PDFs, imágenes, videos, enlaces y evaluaciones sin salir al navegador.
- **Académico:** avance de la carrera, requisitos para egresar, historial de notas, malla y calendario.
- **Servicios:** aula virtual completa, pagos, trámites, reservas, sede, buses y demás servicios de la UPC. La app muestra el estado; pagar, reservar o pedir se hace en la página de la UPC.

**Personalización y herramientas**

- **Tema Claro, Carmesí, Oscuro, Negro o Sistema** desde **Perfil → Tema**. La app empieza en claro y el TIU siempre se muestra en claro.
- **Avisos del teléfono** de clases, exámenes, entregas y pagos desde **Perfil → Avisos del teléfono**. Empiezan apagados y los programa el propio teléfono, sin servidor. La campana de Inicio junta los que ya llegaron.
- **Modo navideño** con nieve y luces, y **animaciones** que se pueden apagar, desde **Perfil → Ajustes**.
- **8 íconos intercambiables** desde **Perfil → Ajustes → Ícono de la app** (con cambio nativo mediante `<activity-alias>` en Android).
- **Actualizador propio** en **Perfil → Ajustes → Actualizaciones** conectado a GitHub Releases con verificación estricta **SHA-256**.
- **Registro de eventos técnico** en **Perfil → Ayuda → Reportar un problema** para diagnóstico local, con saneado automático que redacta correos, códigos de alumno y tokens.

## Íconos del aplicativo

El ícono predeterminado es **Claro** y puedes cambiar entre los 8 (uno por tema y su versión navideña) en cualquier momento desde **Perfil → Ajustes → Ícono de la app**:

<div align="center">

|                              Claro _(predeterminado)_                               |                                       Carmesí                                        |                                        Oscuro                                         |                                        Negro                                        |
| :---------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------: |
|         <img src="assets/iconos/claro.png" alt="Ícono Claro" width="96" />          |         <img src="assets/iconos/rojo.png" alt="Ícono Carmesí" width="96" />          |         <img src="assets/iconos/oscuro.png" alt="Ícono Oscuro" width="96" />          |         <img src="assets/iconos/negro.png" alt="Ícono Negro" width="96" />          |
| <img src="assets/iconos/navidad-claro.png" alt="Ícono Claro navideño" width="96" /> | <img src="assets/iconos/navidad-rojo.png" alt="Ícono Carmesí navideño" width="96" /> | <img src="assets/iconos/navidad-oscuro.png" alt="Ícono Oscuro navideño" width="96" /> | <img src="assets/iconos/navidad-negro.png" alt="Ícono Negro navideño" width="96" /> |

</div>

## Arquitectura

La app corre **100 % en el dispositivo** (React Native + Expo + módulos nativos Kotlin inyectados por plugins en `prebuild`). No existe backend propio.

### Mapa general

```mermaid
flowchart TB
  subgraph Phone["Teléfono Android (APK nativo Mi UPC)"]
    UI["Pantallas React Native<br/>Bienvenida · Inicio · Cursos · TIU · Académico · Servicios · Perfil"]
    Web["WebViews internos (Web.tsx)<br/>Acceso · FotosUpc · Aula · Revisor MediaPipe"]
    Store["Almacenamiento local<br/>expo-sqlite (kv-store)"]
    Native["Módulos nativos Kotlin (plugins/)<br/>ActualizadorApk · IconosApp"]
    UI --> Web
    UI --> Store
    UI --> Native
  end

  MS["Microsoft Entra ID<br/>OAuth 2.0 + PKCE"]
  UPC["APIs oficiales Mi UPC<br/>Perfil · Horario · Cursos · Notas · Pagos"]
  Fotos["Fotos UPC + Amazon S3<br/>Foto aprobada del TIU"]
  BB["Blackboard Learn<br/>Cursos y materiales"]
  GH["GitHub Releases<br/>APK firmado + SHA256SUMS"]

  Web -->|"Login institucional"| MS
  UI -->|"Consultas autenticadas"| UPC
  Web -->|"Sesión compartida + descarga JPG"| Fotos
  Web -->|"Cursos, PDFs y archivos"| BB
  Native -->|"Descarga + verificación SHA-256"| GH
```

### Flujo de actualización verificada

```mermaid
flowchart LR
  Check["Perfil → Ajustes<br/>consulta GitHub Releases"] --> VerifyMeta["Valida versión mayor<br/>y URL HTTPS oficial"]
  VerifyMeta --> Hash["Lee SHA256SUMS / .sha256"]
  Hash --> Download["Descarga APK en cacheDir<br/>(ActualizadorModule.kt)"]
  Download --> Compare{"¿SHA-256 coincide?"}
  Compare -->|"Sí"| Install["FileProvider + ACTION_VIEW<br/>Instalador de Android"]
  Compare -->|"No"| Abort["Borra archivo y cancela"]
```

### Cómo se guardan tus datos

El código actual guarda las siguientes copias y preferencias en SQLite cifrado con SQLCipher. La clave se guarda en el almacén seguro del dispositivo y la primera apertura migra los datos de versiones anteriores. Las copias de seguridad de la app están desactivadas en Android.

| Clave local              | Contenido                                                                                   | Se borra al cerrar sesión   |
| ------------------------ | ------------------------------------------------------------------------------------------- | --------------------------- |
| `datos-v1`               | Perfil, horario, historial y última fecha de comprobación                                   | Sí                          |
| `foto:<usuario>`         | Foto manual elegida por el alumno para el TIU                                               | No _(solo al quitarla)_     |
| `foto-upc:v1:<usuario>`  | Foto oficial descargada desde Fotos UPC                                                     | No                          |
| `modo`                   | Tema elegido (`claro`, `rojo` para Carmesí, `oscuro`, `negro` o `sistema`)                  | No                          |
| `animaciones`, `navidad` | Si hay animaciones y si está el modo navideño                                               | No                          |
| `icono_app`              | Ícono activo del aplicativo (`claro`, `rojo`, `oscuro`, `negro` y sus versiones `navidad_`) | No                          |
| `cursos:<usuario>…`      | Cursos, contenido y entregas del aula virtual                                               | Sí                          |
| `avisos-telefono`        | Qué avisos del teléfono están activados                                                     | No                          |
| `registro-eventos:v1`    | Últimos 80 eventos técnicos saneados _(sin correos, códigos ni tokens)_                     | No _(limpiable en Ajustes)_ |

> [!NOTE]
> Tu contraseña se escribe exclusivamente en la página oficial de Microsoft. La app nunca la solicita, intercepta, guarda ni registra.

En Android, **Perfil → Borrar datos de este teléfono** restablece la app con confirmación. El borrado incluye las fotos guardadas, la cuenta recordada, los ajustes y los datos locales de las páginas internas. Los archivos que guardaste en Descargas y tus datos en la UPC se conservan.

## Roadmap

Cada versión pasa por formato (`prettier`), lint (`expo lint`), tipado estricto (`tsc --noEmit`), pruebas unitarias (`node --test`) y compilación nativa en GitHub Actions antes de publicarse.

Para repetir la prueba de Android, el script usa un emulador aislado llamado `miupc_revision` en modo avión y un APK de depuración con JavaScript incluido. Restablece únicamente la app de prueba del emulador, siembra datos inventados de la versión anterior y comprueba la base cifrada, las notas, la foto conservada y el revisor sin internet.

```powershell
python scripts/prueba-android.py emulator-5562 android/app/build/outputs/apk/debug/app-debug.apk
```

| Versión          | Estado         | Qué incluye                                                                                                                                                                                                            |
| ---------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v1.0.0**       | Publicada      | Primera versión APK firmada: inicio con Microsoft, horario, historial de notas, cursos de Blackboard dentro de la app, TIU sin internet y actualizador SHA-256                                                         |
| **v1.0.1**       | Publicada      | Mejoras de adaptabilidad del TIU en pantallas chicas y letra grande, alfiler vectorial y mejoras de estabilidad                                                                                                        |
| **v1.0.2**       | Publicada      | Descarga automática de foto desde **Fotos UPC** con un solo inicio de sesión (hasta 3 MB), **Registro de eventos** técnico, fondo vectorial Lottie y cabecera `Solano-Pro-Bold`                                        |
| **v1.0.3**       | Publicada      | Encuadre `contain` en la foto del TIU, limpieza de activos sin uso, ESLint/Prettier/React Compiler y ajustes de releases                                                                                               |
| **v1.0.4**       | Publicada      | Nuevo ícono minimalista de Mi UPC, **4 íconos intercambiables** (Claro, Oscuro, Claro navideño y Oscuro navideño) mediante `<activity-alias>` nativo y aviso navideño al iniciar sesión                                |
| **v1.0.5**       | Publicada      | Pantalla de inicio animada sobre el fondo Atmosférico y arranque nativo de Android sin ícono con borde                                                                                                                 |
| **v1.0.6**       | Publicada      | Nueva animación de entrada con la flama de la UPC y haces de luz en los modos claro y oscuro. Limpieza de archivos y dependencias sin uso                                                                              |
| **v1.0.7**       | Publicada      | El TIU mide en Android las 48 horas sin conexión y, tras un reinicio, usa la hora satelital disponible o pide actualizar por internet                                                                                  |
| **v1.0.8**       | Publicada      | Verificación de la firma del APK, protección de la pantalla del TIU y controles de seguridad en las páginas internas                                                                                                   |
| **v1.0.9**       | Publicada      | Tema Claro, Oscuro o Sistema, aviso de novedades y confirmación antes de aplicar un ícono nuevo                                                                                                                        |
| **v1.1.0**       | Publicada      | Rediseño de Inicio, Cursos, Académico y Perfil, pestaña nueva de Servicios, horario por día, semana y lista, simulador de promedio, malla, plano de cada sede, avisos del teléfono y datos locales cifrados            |
| **v1.2.0**       | En preparación | Diseño nuevo en toda la app con cuatro temas (Claro, Carmesí, Oscuro y Negro), menú flotante de cristal, un color por curso, 8 íconos, modo navideño, animaciones de entrada nuevas y código reorganizado por carpetas |
| **Más adelante** | En evaluación  | Una mascota por facultad, widget de próxima clase y soporte para iOS                                                                                                                                                   |

## Instalación en Android (APK)

1. Abre [GitHub Releases](https://github.com/Matador-Rojo/Mi-UPC/releases/latest) y descarga `MiUPC-*.apk`.
2. Abre el archivo en tu teléfono y habilita **Permitir desde esta fuente** cuando Android lo solicite.
3. Para futuras versiones ya no necesitas volver a GitHub: actualiza directo desde **Perfil → Ajustes → Actualizaciones**.

<details>
<summary><b>Verificar integridad del APK (SHA-256)</b></summary>

Cada release incluye su archivo `.sha256` y `SHA256SUMS`:

```powershell
# Windows (PowerShell)
Get-FileHash .\MiUPC-1.1.0.apk -Algorithm SHA256
```

```bash
# Linux / macOS
sha256sum -c MiUPC-1.1.0.apk.sha256
```

</details>

## Compilación y desarrollo

La app se compila y prueba directamente como **APK nativo de Android** (no usa Expo Go, ya que incluye módulos nativos propios en Kotlin para el actualizador y el cambio dinámico de ícono).

### Requisitos locales

- **Node.js** 22+
- **Android SDK** (`ANDROID_HOME`) y **JDK 17** (por ejemplo el JBR de Android Studio en `JAVA_HOME`)
- Para firmar un release local: llave `.jks` y propiedades de firma en `%USERPROFILE%\.gradle\gradle.properties` (siempre fuera del repositorio)

### Validaciones antes de subir cambios

```powershell
npm ci
npm run format:check
npm run lint
npx tsc --noEmit
npm test
```

### Armar el APK en Windows (PowerShell)

```powershell
npx expo prebuild --platform android --clean
cd android; .\gradlew.bat assembleRelease
```

El APK firmado se genera en `android/app/build/outputs/apk/release/app-release.apk`. En GitHub, los pull requests ejecutan `PR Checks` (`.github/workflows/prs.yaml`) y cada etiqueta `vX.Y.Z` dispara `Release Build` (`.github/workflows/version.yml`), que compila, firma con la llave protegida del entorno `release`, calcula `SHA256SUMS` y crea el borrador en Releases.

## Estructura del proyecto

```text
.
├── index.tsx                 # Punto de entrada
├── app.json                  # Configuración de Expo, versión y plugins nativos
├── assets/
│   ├── dibujos/              # Dibujos propios: cursos, pantallas vacías y el ícono del TIU
│   ├── fondos/               # Degradados de cada tema
│   ├── fonts/                # Solano (autorizada) y los íconos de Phosphor
│   ├── iconos/               # 8 íconos de la app con sus capas para Android (-fg y -bg)
│   ├── navidad/              # Nieve y luces del modo navideño
│   ├── planos/               # Planos de cada sede
│   ├── pdfjs/ y revisor/     # Lector de PDF y revisor de fotos, sin internet
│   └── fondo-tiu-claro.json  # Animación vectorial del TIU
├── plugins/                  # Lo que se agrega a Android al armar: actualizador, íconos, arranque, reloj del TIU, seguridad y firma
├── scripts/                  # Planos de las sedes y prueba en el emulador
└── src/
    ├── app/                  # Cómo se une todo: sesión, navegación, ajustes y actualizaciones
    ├── pantallas/            # Una carpeta por sección, con sus propias piezas
    │   ├── entrada/          # Animación, portada, activar la cuenta e inicio de sesión
    │   ├── inicio/           # Próxima clase, pendientes y avisos
    │   ├── horario/          # Día, semana y lista
    │   ├── cursos/           # Tus cursos, notas con simulador y contenido del aula virtual
    │   ├── academico/        # Promedio, historial, malla, calendario y requisitos
    │   ├── servicios/        # Pagos, trámites, reservas y plano de la sede
    │   ├── perfil/           # Datos, tema, íconos, avisos, foto del TIU y ayuda
    │   └── tiu/              # TIU virtual sin internet
    ├── diseno/               # Colores, letras, animaciones y piezas que usan todas las pantallas
    ├── navidad/              # Modo navideño
    ├── upc/                  # Consultas a Mi UPC y Fotos UPC, y las reglas de sus datos
    ├── aula/                 # Conexión con el aula virtual y lector de su contenido
    ├── telefono/             # Datos cifrados, avisos, ícono, actualizador y reloj del TIU
    └── web/                  # Páginas externas dentro de la app
```

Cada pantalla vive en su carpeta y solo usa piezas de `diseno/`. Lo que habla con la UPC está en `upc/` y `aula/`, sin pantallas, y lo propio de Android, en `telefono/` y `plugins/`. Las pruebas (`*.test.ts`) van junto al archivo que comprueban. Para empezar a leer: `src/app/Aplicacion.tsx`.

## Licencias y avisos

- Proyecto independiente de prototipo estudiantil, no afiliado oficialmente a la Universidad Peruana de Ciencias Aplicadas (UPC).
- Consulta los créditos, las licencias de terceros y los permisos de uso de los recursos de la UPC en [LICENCIAS.md](LICENCIAS.md).
