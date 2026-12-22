# Licencias y créditos

Este documento actualiza los créditos y licencias de los recursos utilizados en Mi UPC, desde la primera versión hasta la v1.2.0. El autor confirmó las licencias y los permisos de uso de los recursos indicados para este proyecto. Cada recurso conserva su titularidad y se rige por sus propios términos.

## Código adaptado

`src/upc/miupc.ts` y `src/aula/blackboard.ts` adaptan código de [campus-cli](https://github.com/alejooroncoy/campus-cli).

ISC License

Copyright (c) 2026 Alejandro Oroncoy

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.

## Tipografías

Public Sans se usa bajo la [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/).

Los íconos de `assets/fonts/Phosphor.ttf` y `assets/fonts/Phosphor-Fill.ttf` son una parte de [Phosphor Icons](https://github.com/phosphor-icons/web) 2.1.2, Copyright (c) 2020 Phosphor Icons, bajo [licencia MIT](https://github.com/phosphor-icons/web/blob/master/LICENSE).

Los planos de `assets/planos/` y `src/pantallas/servicios/planos.ts` se dibujan con datos de [OpenStreetMap](https://www.openstreetmap.org/copyright), © colaboradores de OpenStreetMap, bajo la [Open Database License](https://opendatacommons.org/licenses/odbl/). La app muestra ese crédito debajo del plano. Se generan con `scripts/planos.py`.

Las variantes comerciales de Solano Gothic MVB se usan con la licencia confirmada para Mi UPC.

- `assets/fonts/Solano-Bold.otf` (Solano Gothic MVB Std Bold Caps) se usa en el nombre del TIU.
- `assets/fonts/Solano-Pro-Bold.otf` (Solano Gothic MVB Pro Bold) se usa en el título del TIU y en los títulos y cifras de la app.

## Recursos de la UPC

La Universidad Peruana de Ciencias Aplicadas (UPC) conserva la titularidad del logotipo, del paisaje original del TIU y de la imagen de perfil sin foto. Los permisos de uso para Mi UPC abarcan los siguientes recursos, según lo confirmado por el autor.

- `assets/logo-upc.png` se basa en el vector del Portal del Estudiante. Las variantes de `assets/iconos/` y `assets/dibujos/marca.png` usan ese logotipo.
- `assets/fondo-tiu-claro.json` es la versión redibujada en vector del paisaje animado del TIU.
- `assets/sin-foto.jpg` y `assets/sin-foto-oscuro.jpg` son la silueta de perfil y su variante oscura.

## Revisor de fotos y visor de PDF

- El APK incluye MediaPipe Tasks Vision 1.4.0 y los modelos Face Landmarker e Image Segmenter publicados por Google. Se usa [Apache 2.0](assets/revisor/LICENSE) y se conservan los [avisos de terceros](assets/revisor/NOTICE) del paquete. El análisis de la foto se realiza en el teléfono. [Modelo Face Landmarker](https://huggingface.co/litert-community/MediaPipe-FaceLandmarker) · [Ficha del modelo de segmentación](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Multiclass%20Segmentation.pdf)
- El APK incluye PDF.js 6.5.438 de Mozilla bajo [Apache 2.0](assets/pdfjs/LICENSE). Los avisos de los componentes WASM usados por el lector se conservan en [la carpeta `wasm`](assets/pdfjs/wasm).

## Apariencia

`expo-system-ui` y `expo-blur`, el cristal del menú, son módulos de Expo con licencia MIT. Los demás dibujos de `assets/dibujos/`, `assets/fondos/` y `assets/navidad/` son propios del proyecto.

## Almacenamiento local

`expo-sqlite`, `expo-file-system`, `expo-secure-store`, `expo-notifications`, `expo-background-task` y `expo-task-manager` son módulos de Expo con licencia MIT. El cifrado de SQLite usa [SQLCipher Community Edition](https://github.com/sqlcipher/sqlcipher/blob/master/LICENSE), de Zetetic, bajo BSD de tres cláusulas.
