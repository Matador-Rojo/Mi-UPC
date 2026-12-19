export const PORTAL_FOTOS = 'https://fotos.upc.edu.pe';
export const PAGINA_FOTOS = PORTAL_FOTOS + '/actualizar-tiu';
export const PAGINA_ACCESO_FOTOS = PAGINA_FOTOS + '/login';
const ORIGEN_S3 = 'https://ue1-s3-upc-webfotosbe-prod.s3.amazonaws.com';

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
			u.origin === ORIGEN_S3 &&
			!u.username &&
			!u.password &&
			/\.jpg$/i.test(u.pathname)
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
      });
      if (fotos.some(f => !f.fecha)) return responder({ estado: 'sinFecha' });
      fotos.sort((a, b) => b.fecha.localeCompare(a.fecha));
      if (fotos.length > 1 && fotos[0].fecha === fotos[1].fecha) return responder({ estado: 'sinFecha' });
      let url;
      try { url = new URL(fotos[0].url, location.origin); } catch { return responder({ estado: 'sinImagen' }); }
      if (url.origin !== ${JSON.stringify(ORIGEN_S3)} || url.username || url.password || !/\\.jpg$/i.test(url.pathname)) {
        return responder({ estado: 'sinImagen' });
      }
      responder({ estado: 'descargar', cuenta: identidad, url: url.href });
    };
    const observer = new MutationObserver(revisar);
    observer.observe(document, { subtree: true, childList: true, characterData: true });
    setTimeout(() => responder({ estado: identidad ? 'sinAprobada' : 'sinCuenta' }), 12000);
    revisar();
  })(); true;`;
}

export function fotoValidada(mensaje: unknown, cuenta: string): string | null {
	if (typeof mensaje !== 'object' || !mensaje || !('cuenta' in mensaje) || !('foto' in mensaje))
		return null;
	const foto = mensaje.foto;
	// /9j/ es la cabecera FF D8 FF de un JPEG.
	return mensaje.cuenta === cuenta.toUpperCase() &&
		typeof foto === 'string' &&
		foto.length <= 666_691 &&
		/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]*={0,2}$/.test(foto)
		? foto
		: null;
}
