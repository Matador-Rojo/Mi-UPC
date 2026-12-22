import { enBlackboard, enElAula, type Elemento } from './blackboard';

/** Archivo que se abre desde el texto de una página. */
export type Archivo = { url: string; nombre: string; mime: string };
type Colores = {
	fondo: string;
	tarjeta: string;
	texto: string;
	suave: string;
	enlace: string;
	boton: string;
	sobreBoton: string;
	linea: string;
};

// El lector y su worker vienen en el APK. Las huellas también se comprueban al cargarlos.
const PDFJS = {
	base: 'https://appassets.androidplatform.net/miupc-pdf/',
	lector: [
		'legacy/build/pdf.min.mjs',
		'sha384-8Nzt4NtLKsO5Ksqwrdc+JzLh0297H8590bi0lcBPKcMRxReio/DNZsRsiBMZydqe',
	],
	motor: [
		'legacy/build/pdf.worker.min.mjs',
		'sha384-h2OX4gf3I6e1sZFfB/7wpAKzqaygzUba1e7GWT5x1gZqWrNDRIrSERQHlEFPSfu+',
	],
	/** Para imágenes escaneadas y perfiles de color. */
	apoyo: {
		'jbig2.wasm': 'sha384-iaCfit7ahDwR6i0sUBtQtjqoUs/cixFPu1hRkl4j14vBZ9WWoGkJhy0wQ9N9P5ED',
		'openjpeg.wasm': 'sha384-zUaz4HmvfKEHP9lus9TOMat1FFL0UcpbPw5V11mhoW2ma/L1IDw03o1QQqv7AkF2',
		'qcms_bg.wasm': 'sha384-crXlTk8667X5hvmJDxcg+vc2W/lXGdCsmhGFe3qJ0y9fW6iEm6GpGOa4EZ4oDKBP',
	},
};

/** Guion que dibuja un elemento del curso, con los colores de la app, en lugar de la página del aula. */
export function verEnElAula(
	curso: string,
	que: Elemento | Archivo,
	nota: string,
	C: Colores,
	oscuro: boolean,
	pdfLocal: boolean
) {
	const pedido =
		'tipo' in que
			? {
					curso,
					id: que.id,
					partes: que.partes ?? [que.id],
					archivo: que.tipo === 'archivo',
					titulo: que.titulo,
					nota,
					entregar: que.tipo === 'evaluacion' ? enBlackboard(curso, que) : '',
				}
			: { curso, directo: que, titulo: que.nombre, nota: '' };
	const { fondo, tarjeta, texto, suave, enlace, boton, sobreBoton, linea } = C;
	return enElAula(`
    decir({ yo, datos: true });
    (${DIBUJAR})(${JSON.stringify({ ...pedido, C: { fondo, tarjeta, texto, suave, enlace, boton, sobreBoton, linea }, oscuro, pdfLocal, PDFJS })}, leer, API, decir);`);
}

/** Corre dentro de la página: solo conoce lo que recibe. Va como texto porque Hermes no conserva el código de las funciones. */
const DIBUJAR = String.raw`async (P, leer, API, decir) => {
  const D = document, C = P.C;
  D.documentElement.lang = 'es';
  D.documentElement.innerHTML = '<head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=6"><style>' +
    'html{background:' + C.fondo + ';color-scheme:' + (P.oscuro ? 'dark' : 'light') + ';-webkit-text-size-adjust:100%}' +
    'body{margin:0;color:' + C.texto + ';font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}' +
    'main{padding:20px 16px 40px}h1{font-size:22px;line-height:1.3;margin:0 0 6px}.nota{color:' + C.suave + ';font-size:14.5px;margin:0 0 18px}' +
    'a[href]{color:' + C.enlace + '}img,video,iframe{max-width:100%;border:0;border-radius:10px}img{height:auto}video{width:100%;background:#000}iframe{width:100%;aspect-ratio:16/9;height:auto}audio{width:100%}' +
    'table{border-collapse:collapse;max-width:100%}td,th{vertical-align:top;padding:6px;border:1px solid ' + C.linea + '}pre{white-space:pre-wrap}' +
    '.archivo,.boton{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;min-height:52px;margin:10px 0;padding:12px 14px;border-radius:14px;font:600 15.5px/1.35 system-ui,sans-serif;text-align:left}' +
    '.archivo{background:' + C.tarjeta + ';border:1px solid ' + C.linea + ';color:' + C.texto + '}.archivo span{flex:1}.archivo small{color:' + C.enlace + ';font-size:12.5px}' +
    '.boton{background:' + C.boton + ';border:0;color:' + C.sobreBoton + ';justify-content:center}' +
    '.hoja{display:block;width:100%;background:#fff;margin:0 0 8px}main.pdf{padding:0}.espera{color:' + C.suave + ';padding:32px 0;text-align:center}' +
    '</style></head><body><main></main></body>';
  const main = D.querySelector('main');
  const crear = (etiqueta, texto, clase) => { const e = D.createElement(etiqueta); if (texto) e.textContent = texto; if (clase) e.className = clase; return e; };
  const esArchivo = (url) => { try { const u = new URL(url, location.origin); return u.origin === location.origin && u.pathname.startsWith('/bbcswebdav/'); } catch { return false; } };
  const extension = (nombre) => ((/\.(\w{1,6})$/.exec(nombre || '') || [])[1] || '').toLowerCase();
  const clase = (mime, nombre) => {
    const x = extension(nombre), m = (mime || '').toLowerCase();
    if (m.includes('pdf') || x === 'pdf') return 'pdf';
    if (m.startsWith('image/') || /^(png|jpe?g|gif|webp|svg)$/.test(x)) return 'imagen';
    if (m.startsWith('video/') || /^(mp4|m4v|mov|webm)$/.test(x)) return 'video';
    if (m.startsWith('audio/') || /^(mp3|m4a|wav|ogg)$/.test(x)) return 'audio';
    if (m.includes('html') || /^html?$/.test(x)) return 'web';
    if (m.startsWith('text/') || x === 'txt') return 'texto';
    return '';
  };
  const tarjeta = (a) => {
    const b = crear('button', '', 'archivo');
    b.append(crear('span', a.nombre), crear('small', (extension(a.nombre) || 'ver').toUpperCase()));
    b.onclick = () => decir({ archivo: a });
    return b;
  };
  const boton = (texto, accion) => { const b = crear('button', texto, 'boton'); b.onclick = accion; return b; };
  const encabezado = () => { main.className = ''; main.replaceChildren(crear('h1', P.titulo)); if (P.nota) main.append(crear('p', P.nota, 'nota')); };

  // Los enlaces no mueven esta página: la app los abre encima.
  D.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    e.preventDefault();
    if (/^https?:$/.test(a.protocol)) decir({ enlace: a.href });
  });

  const verPdf = async (data) => {
    const traer = async (ruta, integrity) => {
      const r = await fetch(P.PDFJS.base + ruta, { integrity, credentials: 'omit', redirect: 'error' });
      if (!r.ok) throw new Error(ruta);
      return r.arrayBuffer();
    };
    const modulo = async ([ruta, integrity]) => URL.createObjectURL(new Blob([await traer(ruta, integrity)], { type: 'text/javascript' }));
    const [lector, motor] = await Promise.all([modulo(P.PDFJS.lector), modulo(P.PDFJS.motor)]);
    const pdfjs = await import(lector);
    pdfjs.GlobalWorkerOptions.workerSrc = motor;
    class Apoyo {
      async fetch({ filename }) {
        const integrity = P.PDFJS.apoyo[filename];
        if (!integrity) throw new Error(filename);
        return new Uint8Array(await traer('wasm/' + filename, integrity));
      }
    }
    const doc = await pdfjs.getDocument({ data, BinaryDataFactory: Apoyo, useWorkerFetch: false }).promise;
    const primera = (await doc.getPage(1)).getViewport({ scale: 1 });
    main.className = 'pdf';
    main.replaceChildren();
    // Solo se dibujan las hojas cercanas a la pantalla: un PDF largo no entra entero en la memoria del teléfono.
    const turno = new WeakMap();
    const vigia = new IntersectionObserver((vistas) => vistas.forEach(async ({ target: hoja, isIntersecting }) => {
      const mio = {};
      turno.set(hoja, mio);
      if (!isIntersecting) { hoja.width = hoja.height = 0; return; }
      const pagina = await doc.getPage(Number(hoja.dataset.n));
      const base = pagina.getViewport({ scale: 1 });
      const ancho = Math.min(2200, Math.max(1100, main.clientWidth * (window.devicePixelRatio || 1) * 1.4));
      const viewport = pagina.getViewport({ scale: ancho / base.width });
      const lienzo = D.createElement('canvas');
      lienzo.width = viewport.width; lienzo.height = viewport.height;
      await pagina.render({ canvas: lienzo, viewport }).promise.catch(() => {});
      if (turno.get(hoja) !== mio) return;
      hoja.style.aspectRatio = base.width + '/' + base.height;
      hoja.width = lienzo.width; hoja.height = lienzo.height;
      hoja.getContext('2d').drawImage(lienzo, 0, 0);
    }), { rootMargin: '120% 0px' });
    for (let n = 1; n <= doc.numPages; n++) {
      const hoja = crear('canvas', '', 'hoja');
      hoja.width = hoja.height = 0;
      hoja.dataset.n = n;
      hoja.style.aspectRatio = primera.width + '/' + primera.height;
      hoja.setAttribute('role', 'img');
      hoja.setAttribute('aria-label', 'Página ' + n + ' de ' + doc.numPages);
      main.append(hoja);
      vigia.observe(hoja);
    }
  };

  const verArchivo = async ({ url, nombre, mime }) => {
    const guardar = (texto) => {
      encabezado();
      main.append(crear('p', texto), boton('Guardar en el teléfono', () => { location.href = url; }));
    };
    let tipo = clase(mime, nombre);
    if (tipo === 'video' || tipo === 'audio') {
      const v = crear(tipo);
      v.controls = v.playsInline = true;
      v.preload = 'metadata';
      v.onerror = () => guardar('Este ' + tipo + ' no se puede reproducir aquí.');
      v.src = url;
      encabezado();
      return main.append(v);
    }
    const r = await fetch(url);
    if (!r.ok) throw r.status;
    // El nombre verdadero suele estar recién en la dirección final.
    tipo = clase(r.headers.get('content-type'), '') || tipo || clase('', decodeURIComponent(new URL(r.url).pathname));
    if (tipo === 'pdf') {
      if (P.pdfLocal) return verPdf(await r.arrayBuffer());
      if (r.body) r.body.cancel();
      encabezado();
      return main.append(boton('Abrir PDF', () => decir({ enlace: new URL(url, location.origin).href })));
    }
    if (tipo === 'imagen') {
      const i = crear('img');
      i.alt = P.titulo;
      i.src = URL.createObjectURL(await r.blob());
      encabezado();
      return main.append(i);
    }
    if (tipo === 'texto') { encabezado(); return main.append(crear('pre', await r.text())); }
    if (r.body) r.body.cancel();
    if (tipo === 'web') { encabezado(); return main.append(boton('Abrir', () => decir({ enlace: new URL(url, location.origin).href }))); }
    // shortcut: PowerPoint, Word y Excel se guardan para abrirlos con otra app; mostrarlos aquí exige otro lector.
    guardar('La app todavía no muestra este tipo de archivo. Puedes guardarlo y abrirlo con otra app.');
  };

  const limpiar = (html) => {
    const d = new DOMParser().parseFromString(html, 'text/html');
    d.querySelectorAll('script,style,link,meta,base,form,object,embed,noscript,svg,math').forEach((e) => e.remove());
    d.querySelectorAll('*').forEach((e) => {
      for (const { name, value } of [...e.attributes]) {
        if (/^on|^srcdoc$/i.test(name) || (/^(href|src|poster|action|formaction)$/i.test(name) && !/^(https?:|\/|data:image\/)/i.test(value.trim()))) e.removeAttribute(name);
      }
      e.removeAttribute('width'); e.removeAttribute('height');
      e.style.position = e.style.width = e.style.height = e.style.minWidth = '';
      // Los colores del profesor están pensados para fondo blanco.
      if (P.oscuro) { e.style.color = e.style.background = e.style.backgroundColor = ''; e.removeAttribute('color'); e.removeAttribute('bgcolor'); }
    });
    const nombres = [];
    d.querySelectorAll('a[href],iframe').forEach((e) => {
      const url = e.getAttribute('href') || e.getAttribute('src') || '';
      if (!esArchivo(url)) {
        if (e.tagName === 'IFRAME') {
          // sandbox sin allow-top-navigation: un video incrustado no puede reemplazar la página del aula.
          if (/^https:/.test(url)) { e.allowFullscreen = true; e.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation'); } else e.remove();
        }
        return;
      }
      let dato = {};
      try { dato = JSON.parse(e.getAttribute('data-bbfile') || '{}'); } catch {}
      const nombre = [dato.linkName, dato.displayName, dato.fileName, e.title, e.textContent.trim()].find((x) => x && !/^https?:/.test(x)) || 'Contenido adjunto';
      nombres.push(nombre);
      const a = { url: new URL(url, location.origin).href, nombre, mime: dato.mimeType || '' };
      if (clase(a.mime, a.nombre) === 'imagen') {
        const i = crear('img');
        i.alt = nombre; i.src = a.url;
        e.replaceWith(i);
      } else e.replaceWith(tarjeta(a));
    });
    return { nodos: [...d.body.childNodes], nombres, vacio: !d.body.textContent.trim() && !d.body.querySelector('img,iframe,video,audio,button') };
  };

  const dibujar = async () => {
    encabezado();
    const espera = crear('p', 'Cargando…', 'espera');
    main.append(espera);
    try {
      if (P.directo) return await verArchivo(P.directo);
      const ruta = API + '/courses/' + P.curso + '/contents/';
      const adjuntos = async (id) => (await leer(ruta + id + '/attachments')).results.map((a) =>
        ({ url: location.origin + ruta + id + '/attachments/' + a.id + '/download', nombre: a.fileName, mime: a.mimeType || '' }));
      if (P.archivo) {
        const lista = await adjuntos(P.id);
        if (lista.length === 1) return await verArchivo(lista[0]);
        espera.remove();
        return main.append(...(lista.length ? lista.map(tarjeta) : [crear('p', 'El aula virtual no entregó este archivo.')]));
      }
      const partes = await Promise.all(P.partes.map(async (id) => {
        const [x, extra] = await Promise.all([leer(ruta + id), adjuntos(id).catch(() => [])]);
        const texto = limpiar((x.contentHandler && x.contentHandler.instructions) || x.body || '');
        return { ...texto, extra: extra.filter((a) => !texto.nombres.includes(a.nombre)) };
      }));
      espera.remove();
      for (const p of partes) main.append(...p.nodos, ...p.extra.map(tarjeta));
      if (partes.every((p) => p.vacio && !p.extra.length)) main.append(crear('p', P.entregar ? 'El profesor no dejó instrucciones escritas.' : 'Esta página está vacía.', 'nota'));
      if (P.entregar) main.append(boton('Entregar o ver tu entrega', () => decir({ enlace: P.entregar })));
    } catch (e) {
      encabezado();
      main.append(crear('p', e === 403 || e === 404 ? 'El aula virtual ya no deja ver este contenido.' : 'No se pudo abrir. Revisa tu conexión e intenta de nuevo.'), boton('Reintentar', dibujar));
    }
  };
  dibujar();
}`;
