/**
 * Revisor de la foto del TIU. Analiza la imagen dentro del teléfono con modelos de visión de Google (MediaPipe);
 * la foto no se envía a ningún servidor. Requisitos: explora.upc.edu.pe, "Emisión de Carné Universitario" y "¿Cómo actualizo mi foto?"
 * y la lista del trámite "Foto Pregrado y EPE". Las manos fuera de la foto las pidió el autor del proyecto.
 */
export type Medidas = {
	ancho: number;
	alto: number;
	caras: number; // de la foto original
	giro: number;
	cabeceo: number;
	inclinacion: number; // cabeza, en grados
	desnivel: number; // diferencia de altura entre los dos hombros, en grados; 0 si el cabello los tapa y no se puede medir
	ojos: number;
	boca: number; // 0 abiertos / cerrada, 1 cerrados / abierta
	mirada: number; // 0 a la cámara, 1 hacia abajo, arriba o un lado
	sonrisa: number;
	dientes: number;
	mueca: number; // 0 expresión neutra, 1 muy marcada
	brillo: number;
	sombra: number; // luz en la cara: brillo de su parte clara (0 a 255) y diferencia entre los dos lados (0 a 1)
	recorte: number; // alto del encuadre final, en píxeles de la foto original
	cortado: number; // ancho de cabello que toca el borde de arriba de la foto original, respecto de la cara
	cabeza: number; // punto más alejado de la cabeza y el cabello: 1 es el borde del círculo del TIU
	fondo: number;
	blanco: number;
	hombros: number;
	lentes: number;
	accesorios: number;
	manos: number; // proporciones de 0 a 1
	color: number;
	nitidez: number;
	textura: number; // detalle fino de la piel respecto del cabello; 1 si no hay cabello para comparar
	tinta: number; // parte de la piel más azul o verde que roja, como la tinta de un sello
	tinte: number; // color del fondo, que debería ser blanco puro
};

const MEDIDAS_INICIALES: Medidas = {
	ancho: 0,
	alto: 0,
	caras: 0,
	giro: 0,
	cabeceo: 0,
	inclinacion: 0,
	desnivel: 0,
	ojos: 0,
	boca: 0,
	mirada: 0,
	sonrisa: 0,
	dientes: 0,
	mueca: 0,
	brillo: 0,
	sombra: 0,
	recorte: 0,
	cortado: 0,
	cabeza: 0,
	fondo: 0,
	blanco: 0,
	hombros: 0,
	lentes: 0,
	accesorios: 0,
	manos: 0,
	color: 0,
	nitidez: 0,
	textura: 1,
	tinta: 0,
	tinte: 0,
};

export function sonMedidas(valor: unknown): valor is Medidas {
	if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return false;
	const m = valor as Record<string, unknown>;
	return Object.keys(MEDIDAS_INICIALES).every((clave) => Number.isFinite(m[clave]));
}

/** Devuelve qué hay que corregir; vacío si cumple. Límites medidos con retratos de dominio público que cumplen y que no. */
export function revisar(m: Medidas): string[] {
	if (m.caras === 0) return ['No se ve una cara de frente.'];
	if (m.caras > 1) return ['Debes salir solo tú en la foto.'];
	const reglas: [boolean, string][] = [
		[
			m.ancho < 240 || m.alto < 288,
			'La foto es muy pequeña: necesita al menos 240 × 288 píxeles.',
		],
		[
			m.fondo < 0.1 || m.blanco < 0.997,
			'El fondo debe ser completamente blanco, sin sombras, colores ni objetos.',
		],
		[Math.abs(m.giro) > 8, 'Gira la cara hasta quedar de frente a la cámara.'],
		[m.cabeceo > 14, 'Levanta un poco la cabeza: está inclinada hacia adelante.'],
		[m.cabeceo < -12, 'Baja un poco la cabeza: está inclinada hacia atrás.'],
		[Math.abs(m.inclinacion) > 5, 'Endereza la cabeza.'],
		[
			Math.abs(m.desnivel) > 8,
			'Ponte recto, con los dos hombros a la misma altura y de frente.',
		],
		[m.ojos > 0.5, 'Abre bien los ojos: no deben salir cerrados ni semicerrados.'],
		[m.mirada > 0.65, 'Mira directo a la cámara.'],
		[
			m.boca > 0.2 || m.dientes > 0.25 || m.sonrisa > 0.8 || m.mueca > 0.6,
			'Pon una expresión neutra: sin sonreír y con la boca cerrada.',
		],
		[m.brillo < 90, 'La foto está muy oscura.'],
		[m.brillo > 240, 'La foto está muy brillante.'],
		[m.sombra > 0.3, 'Hay sombra en un lado de tu cara: usa una luz pareja.'],
		[m.recorte < 200, 'Acércate: tu cara sale muy pequeña en la foto.'],
		[m.cabeza > 1, 'Aléjate un poco: tu cabeza y tu cabello deben entrar completos.'],
		[m.hombros < 0.8, 'Deben verse tus hombros.'],
		[m.cortado > 0.15, 'Tu cabello sale cortado arriba: usa una foto donde se vea completo.'],
		[m.lentes > 0.005, 'Quítate los lentes.'],
		[m.accesorios > 0.03, 'Quítate la gorra, la capucha o los accesorios.'],
		[m.manos > 0.02, 'No deben verse manos, brazos ni hombros descubiertos (ropa sin mangas).'],
		[m.color < 8, 'La foto debe ser a color.'],
		[m.nitidez < 15, 'La foto está borrosa.'],
		// shortcut: solo atrapa filtros de belleza fuertes; los suaves se confunden con fotos comprimidas. Mejorarlo si UPC pone un revisor en su servidor.
		[
			m.textura < 0.075,
			'La piel sale borrada o suavizada: usa la foto original, sin filtro de belleza.',
		],
		// shortcut: ve tinta azul, morada o verde sobre la piel; la roja se confunde con la piel y sobre ropa no se distingue.
		[m.tinta > 0.012, 'Se ve tinta o un sello sobre tu cara o cuello: usa una foto limpia.'],
		[m.tinte > 4, 'La foto tiene un tinte de color: usa la original, sin filtros.'],
	];
	return reglas.filter(([falla]) => falla).map(([, texto]) => texto);
}

// Photoshop y Lightroom no están: los estudios los usan para preparar cualquier foto carné.
const APPS =
	/instagram|snapchat|snapseed|picsart|facetune|faceapp|remini|beautyplus|beautycam|meitu|youcam|b612|vsco|lensa|airbrush|canva|pixlr|midjourney|stable diffusion|comfyui|dall.?e|firefly|openai|chatgpt|google ai/i;
/** Muchas apps de filtros y de imágenes con IA firman la foto en sus datos. Si no hay firma no prueba nada: WhatsApp la borra. */
export const firmaDeEdicion = (exif?: Record<string, unknown> | null) =>
	['Software', 'ImageDescription', 'UserComment']
		.map((x) => String(exif?.[x] ?? '').match(APPS)?.[0])
		.find(Boolean);

export const URL_REVISOR = 'https://appassets.androidplatform.net/miupc-revisor/';

// El cliente Android sirve estos archivos del APK bajo el mismo origen local de la página.
export const PAGINA_REVISOR = `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'">
</head><body><script type="module">
const decir = (x) => window.ReactNativeWebView.postMessage(JSON.stringify(x));
// El navegador guarda el JPG en color de 24 bits pero sin resolución: se anota 300 dpi en su cabecera (bytes 13 a 17).
const a300dpi = (url) => {
  const i = url.indexOf(',') + 1, b = atob(url.slice(i, i + 24));
  return b.slice(6, 10) === 'JFIF' ? url.slice(0, i) + btoa(b.slice(0, 13) + String.fromCharCode(1, 1, 44, 1, 44)) + url.slice(i + 24) : url;
};
const W = 480, H = 576; // Doble de los 240 x 288 que pide UPC, para que se vea nítida en el teléfono.
try {
  const { FaceLandmarker, ImageSegmenter } = await import('./vision_bundle.mjs');
  const local = (nombre) => new URL(nombre, document.baseURI).href;
  const base = { wasmLoaderPath: local('vision_wasm_internal.js'), wasmBinaryPath: local('vision_wasm_internal.wasm') };
  const rostro = await FaceLandmarker.createFromOptions(base, { baseOptions: { modelAssetPath: local('face_landmarker.task'), delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 3, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
  const partes = await ImageSegmenter.createFromOptions(base, { baseOptions: { modelAssetPath: local('selfie_multiclass_256x256.tflite'), delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: true });
  window.revisar = async (src) => {
    try {
      const img = new Image(); // Sin decode(): se queda esperando si la vista está oculta.
      await new Promise((ok, mal) => { img.onload = ok; img.onerror = () => mal(new Error('imagen ilegible')); img.src = src; });
      const IW = img.naturalWidth, IH = img.naturalHeight;
      const lienzo = document.createElement('canvas'); lienzo.width = W; lienzo.height = H;
      const g = lienzo.getContext('2d', { willReadFrequently: true });
      // Dibuja la zona (ox, oy, alto) de la foto en proporción 5:6; lo que quede fuera de la foto va del color del fondo.
      const dibujar = (z, color) => { const f = H / z.alto; g.fillStyle = color; g.fillRect(0, 0, W, H); g.drawImage(img, -z.ox * f, -z.oy * f, IW * f, IH * f); };
      const alto0 = Math.max(IH, IW * 1.2);
      let zona = { ox: (IW - alto0 / 1.2) / 2, oy: (IH - alto0) / 2, alto: alto0 };
      dibujar(zona, '#fff');
      const visto = rostro.detect(lienzo), caras = visto.faceLandmarks.length, v = visto.faceLandmarks[0];
      let cortado = 0, eje = 0, cima = 0, barbilla = 0, relleno = '#fff';
      if (v && caras === 1) {
        const enFoto = (q) => ({ x: zona.ox + q.x * zona.alto / 1.2, y: zona.oy + q.y * zona.alto });
        const frente = enFoto(v[10]), barba = enFoto(v[152]), izq = enFoto(v[234]), der = enFoto(v[454]);
        const altoCara = barba.y - frente.y, anchoCara = der.x - izq.x;
        eje = (izq.x + der.x) / 2; cima = frente.y; barbilla = barba.y;
        // Primer encuadre amplio para ubicar el cabello; después, el de revisión.
        zona = { ox: eje - altoCara * 1.25, oy: frente.y - altoCara * 1.2, alto: altoCara * 3 };
        dibujar(zona, '#fff');
        const s = partes.segment(lienzo), q = s.categoryMask.getAsUint8Array(), M = s.categoryMask.width, N = s.categoryMask.height;
        const f = zona.alto / N, datos = g.getImageData(0, 0, W, H).data;
        const suma = [0, 0, 0]; let n = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < M; x++) {
          const fx = zona.ox + x * zona.alto / 1.2 / M, fy = zona.oy + y * f;
          if (fx < 0 || fy < 0 || fx >= IW || fy >= IH) continue;
          if (q[y * M + x] !== 0) { if (fy < cima && Math.abs(fx - eje) < anchoCara) cima = fy; }
          else { const i = (Math.floor(y * H / N) * W + Math.floor(x * W / M)) * 4; suma[0] += datos[i]; suma[1] += datos[i + 1]; suma[2] += datos[i + 2]; n++; }
        }
        s.close();
        if (cima < altoCara * .06) { // ¿El cabello llega al borde de la foto, o solo está muy cerca?
          const borde = document.createElement('canvas'); borde.width = IW; borde.height = 1;
          const b = borde.getContext('2d'); b.drawImage(img, 0, 0, IW, 1, 0, 0, IW, 1);
          const d = b.getImageData(0, 0, IW, 1).data; let toca = 0;
          for (let x = Math.max(0, Math.floor(eje - anchoCara * .6)); x < Math.min(IW, eje + anchoCara * .6); x++) if (Math.min(d[x * 4], d[x * 4 + 1], d[x * 4 + 2]) < 180) toca++;
          cortado = toca / anchoCara;
        }
        // La cabeza ocupa del 8 % al 70 % del alto: entra completa en el círculo y se ven los hombros.
        const alto = Math.min((barba.y - cima) / .62, (IH - cima) / .92);
        zona = { ox: eje - alto / 2.4, oy: cima - alto * .08, alto };
        if (n) relleno = 'rgb(' + suma.map((c) => Math.round(c / n)).join() + ')';
        dibujar(zona, relleno);
      }
      const px = g.getImageData(0, 0, W, H).data;
      const r = rostro.detect(lienzo), p = r.faceLandmarks[0];
      const m = { ...${JSON.stringify(MEDIDAS_INICIALES)}, ancho: IW, alto: IH, caras: p ? caras : 0, cortado };
      if (p) {
        const t = r.facialTransformationMatrixes[0].data, grados = 180 / Math.PI; // matriz 4x4 por columnas
        m.giro = Math.atan2(-t[2], Math.hypot(t[0], t[1])) * grados;
        m.cabeceo = Math.atan2(t[6], t[10]) * grados;
        m.inclinacion = Math.atan2(t[1], t[0]) * grados;
        const gesto = Object.fromEntries(r.faceBlendshapes[0].categories.map((c) => [c.categoryName, c.score]));
        const mayor = (...nombres) => Math.max(...nombres.map((x) => Math.max(gesto[x] ?? 0, gesto[x + 'Left'] ?? 0, gesto[x + 'Right'] ?? 0)));
        m.ojos = mayor('eyeBlink'); m.boca = mayor('jawOpen'); m.mirada = mayor('eyeLookDown', 'eyeLookUp', 'eyeLookIn', 'eyeLookOut');
        m.sonrisa = mayor('mouthSmile'); m.dientes = mayor('mouthUpperUp'); m.mueca = mayor('mouthPucker', 'mouthFunnel', 'mouthFrown', 'mouth', 'jaw', 'noseSneer', 'browInnerUp');
        const x0 = Math.max(1, Math.floor(p[234].x * W)), x1 = Math.min(W - 2, Math.ceil(p[454].x * W)), y0 = Math.max(1, Math.floor(p[10].y * H)), y1 = Math.min(H - 2, Math.ceil(p[152].y * H));
        const gris = (x, y) => { const i = (y * W + x) * 4; return px[i] * .299 + px[i + 1] * .587 + px[i + 2] * .114; };
        let n = 0, sColor = 0, s1 = 0, s2 = 0;
        const brillos = [], lados = [0, 0], cuenta = [0, 0], nariz = (x0 + x1) / 2, alto3 = y0 + (y1 - y0) * .3, alto8 = y0 + (y1 - y0) * .8;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const i = (y * W + x) * 4, l = 4 * gris(x, y) - gris(x - 1, y) - gris(x + 1, y) - gris(x, y - 1) - gris(x, y + 1);
          n++; sColor += Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]); s1 += l; s2 += l * l;
          // Luz: solo la franja de los pómulos, sin cabello ni barbilla.
          const aparte = Math.abs(x - nariz) / (x1 - x0);
          if (y > alto3 && y < alto8 && aparte < .36) {
            const v = gris(x, y), lado = x < nariz ? 0 : 1; brillos.push(v);
            if (aparte > .1) { lados[lado] += v; cuenta[lado]++; }
          }
        }
        brillos.sort((a, b) => a - b);
        m.brillo = brillos[Math.floor(brillos.length * .9)];
        const izquierda = lados[0] / (cuenta[0] || 1), derecha = lados[1] / (cuenta[1] || 1); m.sombra = Math.abs(izquierda - derecha) / (Math.max(izquierda, derecha) || 1);
        m.color = sColor / n; m.nitidez = s2 / n - (s1 / n) ** 2;
        const seg = partes.segment(lienzo), mascara = seg.categoryMask.getAsUint8Array(), M = seg.categoryMask.width, N = seg.categoryMask.height;
        const parte = (x, y) => mascara[Math.min(N - 1, Math.max(0, Math.round(y * N / H))) * M + Math.min(M - 1, Math.max(0, Math.round(x * M / W)))];
        let fondo = 0, seguro = 0, blanco = 0, abajo = 0, fila = 0, dentro = 0, extra = 0, bajo = 0, piel = 0;
        const menton = p[152].y * H, altoCara = y1 - y0, medio = (x0 + x1) / 2;
        // Hombros: se compara la altura de la ropa a la misma distancia a cada lado de la cara.
        const borde = (x) => { for (let y = Math.round(menton - altoCara * .3); y < H; y++) if (parte(x, y) === 4) return parte(x, y - 6) === 1 ? null : y; return null; }; // Si hay cabello justo encima, tapa el hombro: esa columna no cuenta.
        const angulos = [];
        for (let d = (x1 - x0) * .6; d <= (x1 - x0) * .95; d += 4) {
          const a = medio - d, b = medio + d;
          if (a < 0 || b >= W) break;
          const ya = borde(a), yb = borde(b);
          if (ya !== null && yb !== null) angulos.push(Math.atan2(yb - ya, 2 * d) * grados);
        }
        if (angulos.length > 4) m.desnivel = angulos.sort((a, b) => a - b)[angulos.length >> 1];
        // Los filtros de belleza borran la textura de la piel pero no la del cabello.
        let pieles = 0, sello = 0;
        const finos = [], pelos = [], tintes = [], percentil = (l, q) => l.sort((a, b) => a - b)[Math.floor(l.length * q)] ?? 0;
        for (let y = 8; y < H - 8; y++) for (let x = 8; x < W - 8; x++) {
          const c = parte(x, y);
          if (c === 2 || c === 3) { const i = (y * W + x) * 4; pieles++; if (Math.max(px[i + 1], px[i + 2]) > px[i] + 12) sello++; }
          if (c === 0 && !(x % 4 || y % 4)) { const i = (y * W + x) * 4; tintes.push(Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2])); }
          if (c !== 1 && !(c === 3 && parte(x - 7, y) === 3 && parte(x + 7, y) === 3 && parte(x, y - 7) === 3 && parte(x, y + 7) === 3)) continue;
          (c === 1 ? pelos : finos).push(Math.abs(4 * gris(x, y) - gris(x - 1, y) - gris(x + 1, y) - gris(x, y - 1) - gris(x, y + 1)));
        }
        m.tinte = percentil(tintes, .5); m.tinta = pieles ? sello / pieles : 0;
        const detallePelo = percentil(pelos, .75);
        if (detallePelo > 0 && pelos.length > finos.length * .15) m.textura = percentil(finos, .5) / detallePelo;
        const contorno = []; // borde de la cabeza y el cabello, en píxeles de la foto original
        const D = 10; // Deja fuera el borde entre persona y fondo, que siempre sale mezclado.
        for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
          const c = parte(x, y);
          if (y >= H * .96) { fila++; if (c !== 0) abajo++; }
          if (c !== 0 && y < menton && (parte(x - 3, y) === 0 || parte(x + 3, y) === 0 || parte(x, y - 3) === 0)) contorno.push([zona.ox + x * zona.alto / H, zona.oy + y * zona.alto / H]);
          if (y > menton + altoCara * .1) {
            bajo++;
            // Piel fuera de la zona del cuello: manos o brazos.
            if (c === 2 && (Math.abs(x - medio) > altoCara * .5 || y > menton + altoCara * .75)) piel++;
          }
          if (c === 0) {
            fondo++;
            if (parte(x - D, y) === 0 && parte(x + D, y) === 0 && parte(x, y - D) === 0 && parte(x, y + D) === 0) {
              const i = (y * W + x) * 4; seguro++;
              // Más estricto que SUNEDU (que acepta desde 220): los retratos que cumplen miden de 239 a 255 y casi sin color.
              const claro = Math.min(px[i], px[i + 1], px[i + 2]);
              if (claro >= 235 && Math.max(px[i], px[i + 1], px[i + 2]) - claro <= 10) blanco++;
            }
          }
          if (x >= x0 && x <= x1 && y >= y0 - (y1 - y0) * .5 && y <= y1) { dentro++; if (c === 5) extra++; }
        }
        seg.close();
        // Los lentes finos solo se distinguen de cerca: recorte de la cara enderezado, con 128 píxeles entre los ojos.
        const k = zona.alto / H, ox = zona.ox, oy = zona.oy;
        const dx = (p[263].x - p[33].x) * W, dy = (p[263].y - p[33].y) * H, z = 128 / (Math.hypot(dx, dy) * k);
        const cerca = document.createElement('canvas'); cerca.width = cerca.height = 256;
        const h = cerca.getContext('2d');
        h.translate(128, 128); h.rotate(-Math.atan2(dy, dx)); h.scale(z, z);
        h.drawImage(img, -(ox + (p[33].x + p[263].x) / 2 * W * k), -(oy + (p[33].y + p[263].y) / 2 * H * k));
        const ojos = partes.segment(cerca), extraOjos = ojos.confidenceMasks[5].getAsFloat32Array();
        let marco = 0; for (let y = 90; y < 175; y++) for (let x = 45; x < 211; x++) if (extraOjos[y * 256 + x] > .3) marco++;
        ojos.close(); m.lentes = marco / (85 * 166);
        m.fondo = fondo / (W * H / 4); m.blanco = seguro ? blanco / seguro : 0; m.hombros = abajo / fila; m.accesorios = extra / dentro;
        m.manos = bajo ? piel / bajo : 0;
        // Encuadre final: se abre si hace falta para que todo el cabello entre en el círculo del TIU (su diámetro es el alto de la foto).
        const tope = (IH - cima) / .92, encuadre = (alto) => ({ ox: eje - alto / 2.4, oy: cima - alto * .08, alto });
        const lejos = (puntos, z) => puntos.reduce((max, [x, y]) => Math.max(max, Math.hypot(x - eje, y - z.oy - z.alto / 2) / (z.alto / 2)), 0);
        let alto = zona.alto;
        while (alto < tope && lejos(contorno, encuadre(alto)) > .95) alto *= 1.02;
        zona = encuadre(Math.min(alto, tope));
        dibujar(zona, relleno);
        // Y se comprueba sobre la foto ya recortada que no quedó fuera nada de la cabeza.
        const fin = partes.segment(lienzo), q = fin.categoryMask.getAsUint8Array(), cabeza = [];
        for (let y = 0; y < N; y++) for (let x = 0; x < M; x++) {
          const fy = zona.oy + (y + .5) * zona.alto / N;
          if (fy < barbilla && [1, 3, 5].includes(q[y * M + x])) cabeza.push([zona.ox + (x + .5) * zona.alto / 1.2 / M, fy]);
        }
        fin.close();
        m.recorte = Math.round(zona.alto); m.cabeza = lejos(cabeza, zona);
      }
      decir({ tipo: 'medidas', medidas: m, foto: a300dpi(lienzo.toDataURL('image/jpeg', .9)) });
    } catch (e) { decir({ tipo: 'error', detalle: String(e && e.message || e) }); }
  };
  decir({ tipo: 'listo' });
} catch (e) { decir({ tipo: 'error', detalle: String(e && e.message || e) }); }
</script></body></html>`;
