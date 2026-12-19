export const PORTAL_FOTOS = 'https://fotos.upc.edu.pe';
export const PAGINA_FOTOS = PORTAL_FOTOS + '/actualizar-tiu';
export const PAGINA_ACCESO_FOTOS = PAGINA_FOTOS + '/login';
const ORIGENES_S3 = [
	'https://ue1-s3-upc-webfotosbe-prod.s3.amazonaws.com',
	'https://ue1-s3-upc-webfotosbe-prod.s3.us-east-1.amazonaws.com',
];
export const MAX_BYTES_FOTO = 3_000_000;
const MAX_B64_FOTO = 4_100_000;
const EXT_IMAGEN = /\.(jpe?g|png|webp)$/i;

/** Pulsa el botón Ingresar real cuando Nuxt hidrata, evitando clics repetidos que rompen MSAL. */
export const ENTRAR_EN_FOTOS = `(() => {
  if (location.origin + location.pathname !== ${JSON.stringify(PAGINA_ACCESO_FOTOS)} || window.__miUpcEntrando) return;
  window.__miUpcEntrando = true;
  let intentos = 0, ultimoClic = 0;
  const parar = () => { clearInterval(reloj); mirar.disconnect(); };
  const pulsar = () => {
    if (location.origin + location.pathname !== ${JSON.stringify(PAGINA_ACCESO_FOTOS)}) return parar();
    if (ultimoClic && Date.now() - ultimoClic < 1500) return;
    if (!document.querySelector('h1')?.textContent?.trim()) return;
    const botones = [...document.querySelectorAll('button, a, [role="button"]')].filter(e =>
      !e.disabled && e.getClientRects().length > 0 &&
      (typeof getComputedStyle !== 'function' || getComputedStyle(e).pointerEvents !== 'none') &&
      e.textContent?.trim() === 'Ingresar'
    );
    if (botones.length !== 1) return;
    ultimoClic = Date.now();
    mirar.disconnect();
    botones[0].click();
  };
  const mirar = new MutationObserver(pulsar);
  mirar.observe(document, { subtree: true, childList: true, characterData: true });
  const reloj = setInterval(() => { if (++intentos >= 16) parar(); else pulsar(); }, 400);
  pulsar();
})(); true;`;

export function esUrlFotoS3(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	try {
		const u = new URL(raw);
		return u.protocol === 'https:' &&
			ORIGENES_S3.includes(u.origin) &&
			!u.username &&
			!u.password &&
			EXT_IMAGEN.test(u.pathname)
			? u.href
			: null;
	} catch {
		return null;
	}
}

export function origenFotos(url: string) {
	try {
		const u = new URL(url);
		return u.protocol === 'https:' && !u.username && !u.password ? u.origin : '';
	} catch {
		return '';
	}
}

/** Android firma los mensajes de la página solo con el origen; iPhone, con la dirección completa. */
export function esMensajeDeFotos(url: string, enPagina: boolean) {
	if (origenFotos(url) !== PORTAL_FOTOS) return false;
	return url === PORTAL_FOTOS ? enPagina : new URL(url).pathname === '/actualizar-tiu';
}

/** Valida la cuenta activa en Fotos UPC y devuelve de inmediato el enlace de la última foto aprobada. */
export function guionFotos(cuenta: string) {
	return `(() => {
    if (location.origin !== ${JSON.stringify(PORTAL_FOTOS)} || location.pathname !== '/actualizar-tiu' || window.__miUpcFoto) return;
    window.__miUpcFoto = true;
    const cuenta = ${JSON.stringify(cuenta.toUpperCase())};
    const origenes = ${JSON.stringify(ORIGENES_S3)};
    let identidad = '', termino = false;
    const norm = s => s.trim().replace(/\\s+/g, ' ');
    const responder = r => {
      if (termino) return;
      termino = true;
      observer.disconnect();
      window.ReactNativeWebView.postMessage(JSON.stringify(r));
    };
    const validarCuentaLocal = () => {
      if (typeof localStorage === 'undefined') return '';
      try {
        const codigos = new Set();
        for (let i = 0; i < localStorage.length; i++) {
          const raw = localStorage.getItem(localStorage.key(i) || '');
          if (!raw || raw[0] !== '{') continue;
          const obj = JSON.parse(raw);
          if (obj?.homeAccountId && obj.environment === 'login.microsoftonline.com' && typeof obj.username === 'string') {
            const m = /^([Uu][a-zA-Z0-9]{9})@upc\\.edu\\.pe$/i.exec(obj.username.trim());
            if (m) codigos.add(m[1].toUpperCase());
          }
        }
        return codigos.size === 1 ? ([...codigos][0] === cuenta ? cuenta : 'OTRA') : '';
      } catch { return ''; }
    };
    const revisar = () => {
      if (termino) return;
      for (const el of document.querySelectorAll('header span, nav span, [role="banner"] span')) {
        const cod = /^([Uu][a-zA-Z0-9]{9})\\s*\\(/.exec(norm(el.textContent || ''));
        if (cod) {
          if (cod[1].toUpperCase() !== cuenta) return responder({ estado: 'otraCuenta' });
          identidad = cuenta;
        }
      }
      if (!identidad) {
        const local = validarCuentaLocal();
        if (local === 'OTRA') return responder({ estado: 'otraCuenta' });
        if (local === cuenta) identidad = cuenta;
      }
      if (identidad !== cuenta) return;
      const imagenes = [...document.images].filter(img => {
        const titulo = img.parentElement?.parentElement?.parentElement?.previousElementSibling;
        return titulo && norm(titulo.textContent || '') === 'Aprobadas';
      });
      if (!imagenes.length) return;
      const fotos = imagenes.map(img => {
        const fecha = /^(\\d{2})\\/(\\d{2})\\/(\\d{4})$/.exec(norm(img.parentElement?.parentElement?.textContent || ''));
        const src = (typeof img.getAttribute === 'function' ? img.getAttribute('src') : '') || img.currentSrc || '';
        return { url: src, fecha: fecha ? fecha[3] + fecha[2] + fecha[1] : '' };
      }).filter(f => f.url && !f.url.endsWith('/grayscale.svg'));
      if (!fotos.length) return;
      if (fotos.some(f => !f.fecha)) return responder({ estado: 'sinFecha' });
      fotos.sort((a, b) => b.fecha.localeCompare(a.fecha));
      if (fotos.length > 1 && fotos[0].fecha === fotos[1].fecha) return responder({ estado: 'sinFecha' });
      let url;
      try { url = new URL(fotos[0].url, location.origin); } catch { return responder({ estado: 'sinImagen', detalle: 'url_invalida' }); }
      const ext = (/\\.([a-z0-9]+)$/i.exec(url.pathname)?.[1] || 'sin_ext').toLowerCase();
      if (!origenes.includes(url.origin) || url.username || url.password || !/\\.(jpe?g|png|webp)$/i.test(url.pathname)) {
        return responder({ estado: 'sinImagen', detalle: 'origen=' + url.hostname + ' ext=' + ext });
      }
      responder({ estado: 'descargar', cuenta: identidad, url: url.href, detalle: 'ext=' + ext + ' n=' + fotos.length });
    };
    const observer = new MutationObserver(revisar);
    observer.observe(document, { subtree: true, childList: true, characterData: true });
    setTimeout(() => responder({ estado: identidad ? 'sinAprobada' : 'sinCuenta' }), 12000);
    revisar();
  })(); true;`;
}

/** Valida los bytes reales (JPEG, PNG o WebP) y normaliza el prefijo data URL aunque S3 responda octet-stream. */
export function normalizarFotoDataUrl(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const i = raw.indexOf(';base64,');
	if (!raw.startsWith('data:') || i < 5) return null;
	const b64 = raw.slice(i + 8).replace(/\s+/g, '');
	if (b64.length < 6 || b64.length > MAX_B64_FOTO || !/^[a-zA-Z0-9+/]+={0,2}$/.test(b64)) {
		return null;
	}
	const tipo = b64.startsWith('/9j/')
		? 'image/jpeg'
		: b64.startsWith('iVBOR')
			? 'image/png'
			: b64.startsWith('UklGR')
				? 'image/webp'
				: null;
	return tipo ? `data:${tipo};base64,${b64}` : null;
}

export function fotoValidada(mensaje: unknown, cuenta: string): string | null {
	if (typeof mensaje !== 'object' || !mensaje || !('cuenta' in mensaje) || !('foto' in mensaje)) {
		return null;
	}
	if (mensaje.cuenta !== cuenta.toUpperCase()) return null;
	return normalizarFotoDataUrl(mensaje.foto);
}

/** Quita correos, códigos de alumno, tokens y parámetros de consulta antes de guardar un evento técnico. */
export function limpiarEvento(texto: string): string {
	return texto
		.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g, '[correo]')
		.replace(/\b[Uu][a-zA-Z0-9]{8,9}\b/g, '[cuenta]')
		.replace(/eyJ[A-Za-z0-9_-]{10,}(?:\.[A-Za-z0-9_-]+)*/g, '[token]')
		.replace(/\?[^\s]+/g, '?[…]')
		.replace(/[A-Za-z0-9+/]{80,}={0,2}/g, '[datos]')
		.slice(0, 180);
}
