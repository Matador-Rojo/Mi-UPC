// Lectura de Blackboard (aula virtual), sin dependencias de React Native.
// Rutas y dirección de acceso adaptadas de campus-cli (ISC, © 2026 Alejandro Oroncoy). Ver LICENCIAS.md.
// Solo lectura: este archivo no entrega tareas ni responde exámenes.
import { hostDe } from '../upc/miupc.ts';

export const AULA = 'https://aulavirtual.upc.edu.pe';
/** Página mínima del aula: desde ella se leen los datos con la sesión que guarda el WebView. */
export const PAGINA_LIGERA = `${AULA}/learn/api/public/v1/system/version`;
/** Entra con la misma cuenta de Microsoft de la app. Si Microsoft la recuerda, no pregunta nada. */
export const ENTRAR_AULA = `${AULA}/auth-saml/saml/login?apId=_4893_1&redirectUrl=${encodeURIComponent(`${AULA}/ultra`)}`;

export type CursoAula = {
	id: string;
	nombre: string;
	detalle: string;
	grupo: 'Este ciclo' | 'Anteriores' | 'Otros';
};
type MensajeAula =
	| { yo: Record<string, unknown>; datos: unknown }
	| { estado: number }
	| { archivo: { url: string; nombre: string; mime: string } }
	| { enlace: string };

const esObjeto = (x: unknown): x is Record<string, unknown> =>
	!!x && typeof x === 'object' && !Array.isArray(x);

export function leerMensajeAula(texto: string): MensajeAula | null {
	let mensaje: unknown;
	try {
		mensaje = JSON.parse(texto);
	} catch {
		return null;
	}
	if (!esObjeto(mensaje)) return null;
	if ('archivo' in mensaje) {
		const a = mensaje.archivo;
		return esObjeto(a) &&
			typeof a.url === 'string' &&
			esArchivoDelAula(a.url) &&
			typeof a.nombre === 'string' &&
			typeof a.mime === 'string'
			? { archivo: { url: a.url, nombre: a.nombre, mime: a.mime } }
			: null;
	}
	if ('enlace' in mensaje) {
		const enlace = mensaje.enlace;
		if (typeof enlace !== 'string') return null;
		try {
			const url = new URL(enlace);
			return (url.protocol === 'https:' || url.protocol === 'http:') &&
				!url.username &&
				!url.password
				? { enlace: url.href }
				: null;
		} catch {
			return null;
		}
	}
	if ('estado' in mensaje) {
		const estado = mensaje.estado;
		return typeof estado === 'number' && Number.isInteger(estado) ? { estado } : null;
	}
	const { yo, datos } = mensaje;
	return esObjeto(yo) && (datos === true || esObjeto(datos)) ? { yo, datos } : null;
}

/**
 * Arma lo que corre dentro de la página del aula, con su sesión. Responde con `yo` (para confirmar de quién es el aula) y `datos`,
 * o con `estado`, el código de la falla; 0 es sin conexión.
 */
export const enElAula = (cuerpo: string) => `(async () => {
  const decir = (x) => window.ReactNativeWebView.postMessage(JSON.stringify(x));
  const leer = async (ruta, repetir = true) => {
    const r = await fetch(ruta, { headers: { accept: 'application/json' } }).catch(() => null);
    if (repetir && (!r || r.status >= 500)) {
      await new Promise((listo) => setTimeout(listo, 1500));
      return leer(ruta, false);
    }
    if (!r || !r.ok) throw r ? r.status : 0;
    return r.json();
  };
  const leerTodo = async (ruta) => {
    const todo = [];
    for (let i = 0; ruta && i < 10; i++) {
      const pagina = await leer(ruta);
      todo.push(...pagina.results);
      ruta = pagina.paging && pagina.paging.nextPage;
    }
    return todo;
  };
  const API = '/learn/api/public/v1';
  try {
    const perfil = await leer(API + '/users/me');
    const yo = { contact: perfil.contact, name: perfil.name && { other: perfil.name.other } };
    ${cuerpo}
  } catch (e) {
    decir({ estado: typeof e === 'number' ? e : -1 });
  }
})(); true;`;

export const LEER_CURSOS = enElAula(`
    const cursos = await leerTodo(API + '/users/' + perfil.id + '/courses?expand=course&limit=100');
    const ids = [...new Set(cursos.map((c) => c.course && c.course.termId).filter(Boolean))];
    const ciclos = await Promise.all(ids.map((id) => leer(API + '/terms/' + id).catch(() => null)));
    decir({ yo, datos: { cursos, ciclos } });`);

/** Todo el árbol del curso en una sola lectura, sin los textos: esos se leen al abrir cada uno. */
export const leerCurso = (id: string) =>
	enElAula(`
    const [elementos, columnas] = await Promise.all([
      leerTodo(API + '/courses/${id}/contents?recursive=true&limit=200&fields=id,parentId,title,description,position,contentHandler.id,contentHandler.file,contentHandler.url'),
      leerTodo('/learn/api/public/v2/courses/${id}/gradebook/columns?limit=100&fields=contentId,grading.due,score.possible').catch(() => []),
    ]);
    decir({ yo, datos: { elementos, columnas } });`);

/** Android firma los mensajes de la página solo con el origen, sin barra final; iPhone, con la dirección completa. */
export const esDelAula = (url: string) => url === AULA || url.startsWith(`${AULA}/`);

/** Blackboard recuerda su propia sesión: hay que confirmar que sea del alumno que entró a la app. */
export function esMiAula(yo: unknown, alumno: { codUsuario: string; codAlumno: string }) {
	if (!esObjeto(yo)) return false;
	const igual = (a: unknown, b: string) =>
		typeof a === 'string' && a.toUpperCase() === b.toUpperCase();
	const contacto = esObjeto(yo.contact) ? yo.contact.email : null;
	const otro = esObjeto(yo.name) ? yo.name.other : null;
	return (
		igual(contacto, `${alumno.codUsuario}@upc.edu.pe`) ||
		(typeof otro === 'string' && igual(otro.split('_').pop(), alumno.codAlumno))
	);
}

export function aCursos(
	r: { cursos: unknown[]; ciclos: unknown[] },
	ahora = Date.now()
): CursoAula[] {
	const ciclos = new Map(r.ciclos.map((c: any) => [c?.id, c]));
	const lista: (CursoAula & { inicio: number })[] = [];
	for (const { course: c, availability } of r.cursos as any[]) {
		// El id termina en una dirección web: solo se acepta con la forma que usa Blackboard.
		if (!/^_\d+_\d+$/.test(c?.id) || typeof c.name !== 'string') continue;
		if (
			[availability?.available, c.availability?.available].some(
				(x) => x === 'No' || x === 'Disabled'
			)
		)
			continue;
		const ciclo = ciclos.get(c.termId),
			dura = ciclo?.availability?.duration;
		const [, nombre, modalidad] = /^(.*?)(?:\s+-\s+(Presencial|Virtual|Semipresencial))?$/.exec(
			c.name.trim()
		) ?? [, c.name];
		const periodo = /^(\d{4})(\d{2})/.exec(ciclo?.name ?? '');
		const seccion = /^[^-]+-\d{4}-(\w+)$/.exec(c.courseId ?? '')?.[1];
		const vigente = !dura?.end || Date.parse(dura.end) > ahora;
		lista.push({
			id: c.id,
			nombre: nombre!,
			detalle: [
				modalidad,
				seccion && `Sección ${seccion}`,
				!vigente && periodo && `${periodo[1]}-${periodo[2]}`,
			]
				.filter(Boolean)
				.join(' · '),
			grupo: !ciclo ? 'Otros' : vigente ? 'Este ciclo' : 'Anteriores',
			inicio: Date.parse(dura?.start) || 0,
		});
	}
	return lista
		.sort((a, b) => b.inicio - a.inicio || a.nombre.localeCompare(b.nombre, 'es'))
		.map(({ inicio, ...c }) => c);
}

export type Elemento = {
	id: string;
	padre: string;
	titulo: string;
	tipo: 'carpeta' | 'pagina' | 'archivo' | 'enlace' | 'evaluacion' | 'herramienta';
	/** Tipo de archivo, sitio del enlace o cantidad de elementos. */
	detalle?: string;
	texto?: string;
	hijos?: Elemento[];
	/** Documentos que forman una página. */
	partes?: string[];
	url?: string;
	vence?: string;
	puntos?: number;
};

const ES_ID = /^_\d+_\d+$/;
const CLASES: [RegExp, string][] = [
	[/pdf/i, 'PDF'],
	[/^video|\.(mp4|mov|m4v|webm)$/i, 'Video'],
	[/^audio|\.(mp3|m4a|wav)$/i, 'Audio'],
	[/^image|\.(png|jpe?g|gif|webp)$/i, 'Imagen'],
	[/presentation|powerpoint|\.pptx?$/i, 'PowerPoint'],
	[/wordprocessing|msword|\.docx?$/i, 'Word'],
	[/spreadsheet|excel|\.xlsx?$/i, 'Excel'],
];
export function claseDeArchivo(nombre = '', mime = '') {
	const clase = CLASES.find(([regla]) => regla.test(mime) || regla.test(nombre))?.[1];
	return clase ?? (/\.(\w{1,6})$/.exec(nombre)?.[1]?.toUpperCase() || 'Archivo');
}

/** Ordena lo que entrega Blackboard en el árbol que ve el alumno. Una carpeta que solo guarda documentos es, para él, una página. */
export function aContenido({
	elementos,
	columnas,
}: {
	elementos: any[];
	columnas: any[];
}): Elemento[] {
	const validos = elementos
		.filter((x) => ES_ID.test(x?.id) && ES_ID.test(x.parentId))
		.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
	const ids = new Set(validos.map((x) => x.id));
	const notas = new Map(columnas.filter((c) => c?.contentId).map((c) => [c.contentId, c]));
	const hijosDe = new Map<string, any[]>();
	for (const x of validos) hijosDe.set(x.parentId, [...(hijosDe.get(x.parentId) ?? []), x]);

	const convertir = (x: any, carpeta?: string): Elemento => {
		const clase = String(x.contentHandler?.id ?? '').replace('resource/x-bb-', '');
		const titulo =
			x.title && x.title !== 'ultraDocumentBody'
				? String(x.title).trim()
				: (carpeta ?? 'Sin título');
		const base = {
			id: x.id,
			padre: x.parentId,
			titulo,
			texto:
				typeof x.description === 'string' && x.description.trim()
					? x.description.trim()
					: undefined,
		};
		if (clase === 'lesson' || clase === 'folder') {
			const dentro = hijosDe.get(x.id) ?? [];
			const esDocumento = (h: any) => h.contentHandler?.id === 'resource/x-bb-document';
			if (dentro.length && dentro.every(esDocumento))
				return {
					...base,
					texto: undefined,
					tipo: 'pagina',
					partes: dentro.map((h) => h.id),
				};
			const hijos = dentro.map((h) => convertir(h, titulo));
			return {
				...base,
				tipo: 'carpeta',
				hijos,
				detalle: hijos.length === 1 ? '1 elemento' : `${hijos.length || 'Sin'} elementos`,
			};
		}
		if (clase === 'document')
			return { ...base, texto: undefined, tipo: 'pagina', partes: [x.id] };
		if (clase === 'file')
			return {
				...base,
				tipo: 'archivo',
				detalle: claseDeArchivo(
					x.contentHandler.file?.fileName,
					x.contentHandler.file?.mimeType
				),
			};
		if (clase === 'asmt-test-link' || clase === 'assignment') {
			const nota = notas.get(x.id);
			return {
				...base,
				texto: undefined,
				tipo: 'evaluacion',
				vence: nota?.grading?.due,
				puntos: nota?.score?.possible || undefined,
			};
		}
		const url = x.contentHandler?.url;
		if (clase === 'externallink' && /^https?:\/\//i.test(url))
			return {
				...base,
				tipo: 'enlace',
				url,
				detalle: new URL(url).hostname.replace(/^www\./, ''),
			};
		return { ...base, tipo: 'herramienta', detalle: 'Se abre con su propia página' };
	};
	return validos.filter((x) => !ids.has(x.parentId)).map((x) => convertir(x));
}

/** Dirección de un elemento en la web del aula: para entregar y para lo que solo existe ahí. */
export const enBlackboard = (curso: string, x: { id: string; padre: string }) =>
	`${AULA}/ultra/redirect?redirectType=nautilus&courseId=${curso}&contentId=${x.id}&parentId=${x.padre}`;

/** Los archivos del aula pueden venir también del servidor de archivos de Blackboard. */
export function esArchivoDelAula(url: string) {
	return esDelAula(url) || /(^|\.)blackboard\.com$/.test(hostDe(url));
}
