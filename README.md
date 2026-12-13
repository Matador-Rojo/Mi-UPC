<p align="center">
  <img src="assets/logo-upc-rojo.png" alt="Logo UPC" width="96" />
</p>

<h1 align="center">Mi UPC</h1>

<p align="center">
  Prototipo en versión <strong>alfa</strong>. Por ahora todavía no cuenta con instalador (APK), así que se ejecuta y prueba desde <strong>Expo Go</strong>.
</p>

## Requisitos

- [Node.js](https://nodejs.org/) instalado en tu computadora.
- La app **Expo Go** instalada en tu celular (Android o iPhone).
- Tu computadora y tu celular conectados a la **misma red Wi-Fi**.

## Cómo abrirlo en Expo Go

Abre una terminal dentro de la carpeta del proyecto y ejecuta estos dos comandos:

1. Instala las dependencias (solo la primera vez):

```powershell
npm install
```

2. Inicia el servidor y muestra el código QR:

```powershell
npx expo start
```

3. Escanea el código QR que aparece en la consola:
   - **Android:** abre **Expo Go** y toca **Scan QR code**.
   - **iPhone:** abre la **Cámara** del teléfono y apunta al código QR para abrirlo en **Expo Go**.

## ¿Se queda cargando o no conecta en Expo Go? (Windows)

Si la app se demora en cargar o no logra conectarse al servidor, suele ser porque el Firewall de Windows está bloqueando el puerto `8081`.

Abre **PowerShell como Administrador** y ejecuta este comando:

```powershell
New-NetFirewallRule -DisplayName "Expo Mi UPC" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow -Profile Any
```

Después vuelve a ejecutar `npx expo start` y escanea el código QR nuevamente desde **Expo Go**.
