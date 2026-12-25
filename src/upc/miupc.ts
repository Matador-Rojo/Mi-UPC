// Lógica de sesión y lectura de Mi UPC, sin dependencias de React Native.
// Adaptado de campus-cli (ISC, © 2026 Alejandro Oroncoy). Ver LICENCIAS.md.
// Solo lectura: este archivo no crea, paga, reserva ni modifica nada en UPC.

export const PORTAL = 'https://estudiante.upc.edu.pe';
const API = 'https://mibe.upc.edu.pe';
/** Servidor aparte de los trámites; no recibe la clave del portal. */
export const API_TRAMITES = 'https://tramitesbe.upc.edu.pe';
const TENANT = '0e0cb060-09ad-49f5-a005-68b9b49aa1f6';
export const AUTORIDAD = `https://login.microsoftonline.com/${TENANT}`;
// Emisor publicado por Microsoft en los metadatos OpenID Connect v2 de este tenant.
const EMISOR = `${AUTORIDAD}/v2.0`;
const CLIENTE = '96437ad2-7878-4bf1-9418-3ddad181b672';
export const REDIRECCION = `${PORTAL}/auth/`;

/** Servidor de una dirección https, en minúsculas; vacío si no es https o es ambigua (usuario, puerto, `\`). */
export const hostDe = (url: string) =>
	(/^https:\/\/([^/?#@:\\]+)(?:[/?#]|$)/i.exec(url)?.[1] ?? '').toLowerCase();

/** Lo único que una página puede abrir: web cifrada y páginas internas, nunca otras apps. */
export const esCargable = (url: string) => /^(https|about|data|blob):/i.test(url);

/** El inicio de sesión de la UPC es solo de Microsoft (sin otro proveedor): nada más puede cargarse ahí. */
export const esPaginaDeAcceso = (url: string) =>
	url.startsWith('about:') ||
	/(^|\.)(microsoftonline\.com|microsoft\.com|live\.com|windowsazure\.com|aka\.ms|msauth\.net|msftauth\.net)$/.test(
		hostDe(url)
	);

export type Fila = Record<string, any>;
export type Acceso = { token: string; vence: number; codigo: string };
export type Alumno = {
	codUsuario: string;
	codAlumno: string;
	idBanner: string;
	nombre: string;
	nombreEnTiu?: string;
	carrera: string;
	campus: string;
	ciclo: string;
	estado: string;
};
export type Clase = {
	fecha: string;
	inicio: string;
	fin: string;
	curso: string;
	aula: string | null;
	edificio: string | null;
	campus: string | null;
	modalidad: string | null;
	/** Nombre de la prueba, si no es una clase. */
	examen?: string;
};
export type Horario = { clases: Clase[]; feriados: Record<string, string> };
export type Curso = {
	codigo: string;
	nombre: string;
	creditos: number | null;
	nota: string | null;
	estado: string | null;
};
export type Periodo = {
	periodo: string;
	cursos: Curso[];
	/** 0 es un cero de verdad; sin definir todavía, `null`. */
	promedio: number | null;
	/** Por qué UPC no publica el promedio: son talleres que no cuentan, o el ciclo aún no cierra y se calculó con las notas. */
	sinPublicar?: 'no cuenta' | 'sin cerrar';
	acumulado: number | null;
	merito: string | null;
	tercio: string | null;
};
export type Programa = { nombre: string; promedio: number | null; periodos: Periodo[] };

/** La sesión ya no sirve: hay que renovarla. Cualquier otro error conserva la sesión y los datos. */
export class ErrorSesion extends Error {}
export class ErrorUpc extends Error {}
/** Ni siquiera se llegó a la UPC. */
export class ErrorRed extends ErrorUpc {}

export const objeto = (v: unknown): v is Fila => !!v && typeof v === 'object' && !Array.isArray(v);
export const filas = (v: unknown): Fila[] => {
	if (!Array.isArray(v) || !v.every(objeto))
		throw new ErrorUpc('Mi UPC devolvió una respuesta que no reconozco.');
	return v;
};
export const texto = (v: unknown): string | null =>
	typeof v === 'string' && v.trim() ? v.trim() : null;
export const numero = (v: unknown): number | null => {
	const n = typeof v === 'string' && v.trim() ? Number(v) : v;
	return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

// --- Inicio de sesión (OAuth con PKCE en la página de Microsoft UPC) ---

export const base64Url = (b64: string) =>
	b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function urlAcceso(o: {
	reto: string;
	estado: string;
	nonce: string;
	silencioso: boolean;
	pedirClave?: boolean;
	codigo?: string;
}) {
	const p = new URLSearchParams({
		client_id: CLIENTE,
		redirect_uri: REDIRECCION,
		response_type: 'code',
		response_mode: 'fragment',
		scope: 'openid profile User.Read',
		code_challenge: o.reto,
		code_challenge_method: 'S256',
		state: o.estado,
		nonce: o.nonce,
	});
	if (o.silencioso) p.set('prompt', 'none');
	else if (o.pedirClave) p.set('prompt', 'login');
	if (o.codigo) p.set('login_hint', `${o.codigo.toLowerCase()}@upc.edu.pe`);
	return `${AUTORIDAD}/oauth2/v2.0/authorize?${p}`;
}

export function leerRetorno(
	url: string,
	estado: string
): { code: string } | { error: 'interaccion' | 'fallo' } {
	const p = new URLSearchParams(url.split('#')[1] ?? '');
	if (p.get('state') !== estado) return { error: 'fallo' };
	const code = p.get('code');
	if (code) return { code };
	return { error: /_required$/.test(p.get('error') ?? '') ? 'interaccion' : 'fallo' };
}

/** Solo para el id_token recibido directamente de Microsoft en el canje HTTPS del código. */
export function leerIdentidad(idToken: string, nonce: string, ahora = Date.now()): string {
	let c: Fila;
	try {
		const b = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
		c = JSON.parse(atob(b.padEnd(Math.ceil(b.length / 4) * 4, '=')));
	} catch {
		throw new ErrorSesion('Microsoft devolvió una identidad ilegible.');
	}
	if (
		!objeto(c) ||
		!nonce ||
		c.nonce !== nonce ||
		c.aud !== CLIENTE ||
		c.iss !== EMISOR ||
		c.tid !== TENANT ||
		!Number.isFinite(c.exp) ||
		!(c.exp * 1000 > ahora) ||
		(c.nbf !== undefined && (!Number.isFinite(c.nbf) || c.nbf * 1000 > ahora + 60_000))
	) {
		throw new ErrorSesion('La identidad no corresponde a este inicio de sesión.');
	}
	const m =
		typeof c.preferred_username === 'string' &&
		/^(u[a-z0-9]{9})@upc\.edu\.pe$/i.exec(c.preferred_username);
	if (!m) throw new ErrorSesion('Entra con tu correo de estudiante UPC.');
	return m[1].toUpperCase();
}

/** Una lectura se repite una vez: al volver a la app la red tarda un momento, y UPC a veces falla solo un instante. */
async function pedir(
	url: string,
	opciones: RequestInit = {},
	repetir = !opciones.method
): Promise<Response> {
	const control = new AbortController();
	const reloj = setTimeout(() => control.abort(), 20_000);
	const r = await fetch(url, { ...opciones, signal: control.signal }).catch(() => null);
	clearTimeout(reloj);
	if (repetir && !control.signal.aborted && (!r || r.status >= 500)) {
		await new Promise((listo) => setTimeout(listo, 1_500));
		return pedir(url, opciones, false);
	}
	if (!r) throw new ErrorRed('No hay conexión con UPC.');
	return r;
}
/** Una página pública de la UPC, sin la sesión del alumno. */
export async function leerPagina(url: string) {
	const r = await pedir(url, { credentials: 'omit' });
	if (!r.ok) throw new ErrorUpc('La UPC no entregó esa página.');
	return r.text();
}
async function json(r: Response): Promise<Fila> {
	const v = await r.json().catch(() => null);
	if (!objeto(v)) throw new ErrorUpc('UPC devolvió una respuesta que no reconozco.');
	return v;
}

export async function canjearCodigo(
	code: string,
	verificador: string,
	nonce: string
): Promise<Acceso> {
	const r = await pedir(`${AUTORIDAD}/oauth2/v2.0/token`, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded', origin: PORTAL },
		body: new URLSearchParams({
			client_id: CLIENTE,
			redirect_uri: REDIRECCION,
			grant_type: 'authorization_code',
			code,
			code_verifier: verificador,
		}).toString(),
	});
	if (r.status >= 500) throw new ErrorUpc('Microsoft no responde. Intenta de nuevo.');
	const t = await json(r);
	if (
		!r.ok ||
		typeof t.access_token !== 'string' ||
		typeof t.id_token !== 'string' ||
		!(t.expires_in > 0)
	) {
		const codigo = Array.isArray(t.error_codes) ? ` (AADSTS${t.error_codes[0]})` : '';
		throw new ErrorSesion(`Microsoft no completó el inicio de sesión${codigo}.`);
	}
	return {
		token: t.access_token,
		vence: Date.now() + t.expires_in * 1000,
		codigo: leerIdentidad(t.id_token, nonce),
	};
}

// --- Lectura de Mi UPC ---

let claveWeb: string | null = null;
/** Clave pública que el portal web entrega a cualquier navegador. Se lee cada vez que arranca la app. */
async function claveDelPortal(): Promise<string> {
	if (claveWeb) return claveWeb;
	const r = await pedir(`${PORTAL}/`);
	const clave = r.ok ? (await r.text()).match(/\bapiKey:"([^"\\]{1,200})"/)?.[1] : undefined;
	if (!clave) throw new ErrorUpc('El portal de Mi UPC cambió o no está disponible.');
	return (claveWeb = clave);
}

export async function leer(
	acceso: Acceso,
	ruta: string,
	params: Record<string, string>,
	sinCache = false,
	/** `sinDatos` reconoce la respuesta con que UPC dice "no tienes nada", que llega marcada como falla. */
	{ origen = API, sinDatos }: { origen?: string; sinDatos?: (b: Fila) => boolean } = {}
): Promise<{ datos: unknown; horaServidor: number | null; total?: number | null }> {
	if (acceso.vence <= Date.now()) throw new ErrorSesion('La sesión venció.');
	const r = await pedir(`${origen}${ruta}?${new URLSearchParams(params)}`, {
		headers: {
			authorization: acceso.token,
			...(origen === API && { 'api-lambda-key': await claveDelPortal() }),
			origin: PORTAL,
			referer: `${PORTAL}/`,
			...(sinCache && { 'cache-control': 'no-cache' }),
		},
	});
	if (r.status === 401 || r.status === 403) {
		claveWeb = null; // También puede ser que el portal haya cambiado su clave: se vuelve a leer.
		throw new ErrorSesion('Mi UPC pidió renovar la sesión.');
	}
	if (!r.ok) throw new ErrorUpc(`Mi UPC no responde (${r.status}).`);
	const b = await json(r);
	if (b.flag !== true && sinDatos?.(b)) return { datos: null, horaServidor: null };
	if (b.flag !== true) throw new ErrorUpc('Mi UPC no pudo entregar estos datos.');
	const hora = Date.parse(r.headers.get('date') ?? '');
	return {
		datos: b.data,
		horaServidor: Number.isFinite(hora) ? hora : null,
		// Solo lo traen las listas por páginas.
		total: numero(b.count),
	};
}

/** El perfil completo trae DNI, teléfonos y dirección; se usa solo en memoria. En el teléfono se guarda `Alumno`. */
export async function leerPerfil(
	acceso: Acceso
): Promise<{ perfil: Fila; horaServidor: number | null }> {
	const { datos, horaServidor } = await leer(
		acceso,
		'/Accesos/v1/data_alumno',
		{
			CodUsuario: acceso.codigo,
			CodigoNivel: 'UG',
			plataforma: 'web',
		},
		true
	);
	const perfil = filas(datos)[0];
	if (String(perfil?.codUsuario).toUpperCase() !== acceso.codigo)
		throw new ErrorSesion('El perfil no corresponde a tu cuenta.');
	return { perfil, horaServidor };
}

function ocultarApellidos(apellidos: string): string {
	return apellidos
		.normalize('NFC')
		.replace(/[\p{L}\p{M}]+\**/gu, (palabra) => Array.from(palabra)[0] + '***');
}

export function nombreTiu(alumno: Pick<Alumno, 'nombre' | 'nombreEnTiu'>): string {
	if (alumno.nombreEnTiu) return alumno.nombreEnTiu;
	// La caché antigua mezcla nombres y apellidos. Solo el primer nombre es inequívoco.
	const [primero, ...resto] = alumno.nombre.trim().split(/\s+/);
	return [primero, ...resto.map(ocultarApellidos)].join(' ').toUpperCase();
}

export function aAlumno(p: Fila): Alumno {
	const exigir = (k: string) => {
		const v = texto(p[k]);
		if (!v) throw new ErrorUpc(`Mi UPC no envió un dato del perfil (${k}).`);
		return v;
	};
	const nombres = exigir('nombresImag').split(/\s+/).slice(0, 2).join(' ');
	const apellidos = exigir('apePatImag');
	return {
		codUsuario: exigir('codUsuario').toUpperCase(),
		codAlumno: exigir('codAlumno'),
		idBanner: exigir('idBanner'),
		nombre: `${nombres} ${apellidos}`,
		nombreEnTiu: `${nombres} ${ocultarApellidos(apellidos)}`.toUpperCase(),
		carrera: exigir('desPrograma'),
		campus: exigir('desCampus'),
		ciclo: texto(p.desCiclo) ?? '',
		estado: exigir('desEstadoAlumno'),
	};
}

export async function leerHorario(acceso: Acceso, p: Fila): Promise<Horario> {
	const { datos } = await leer(acceso, '/Horarios/v1/Horario_Alumno_Banner', {
		CodLineaNegocio: p.codLineaNegocio,
		CodModalEst: p.codModalidadEstActual,
		CodUsuario: acceso.codigo,
		CodAlumno: p.codAlumno,
		CodPeriodo: p.codPeriodoBanner,
		CodigoNivel: p.codNivel,
		idBanner: p.idBanner,
		PIDM: p.pidm,
		CodigoPrograma: p.codPrograma,
	});
	return aHorario(datos);
}

export function aHorario(data: unknown): Horario {
	const clases: Clase[] = [];
	const feriados: Record<string, string> = {};
	for (const periodo of filas(data)) {
		for (const dia of filas(periodo.listaGeneral)) {
			for (const m of filas(dia.detalleHorario)) {
				const desde = texto(m.fechaInicio)?.slice(0, 10),
					inicio = texto(m.horaInicio),
					fin = texto(m.horaFin);
				if (!desde || !inicio || !fin) continue;
				const hasta = texto(m.fechaFin)?.slice(0, 10) ?? desde;
				// Normalmente llega una fila por fecha; si llega un rango, la clase se repite cada semana.
				for (
					let fecha = desde, i = 0;
					i === 0 || (fecha <= hasta && i < 60);
					fecha = sumarDias(fecha, 7), i++
				) {
					clases.push({
						fecha,
						inicio: inicio.slice(0, 5),
						fin: fin.slice(0, 5),
						curso: texto(m.titulo) ?? 'Curso sin nombre',
						aula: texto(m.descripAula),
						edificio: texto(m.descripEdificio),
						campus: texto(m.descripCampus),
						modalidad: texto(m.desModalidad) ?? texto(m.descripMetodoEducativo),
					});
				}
			}
		}
		if (objeto(periodo.feriados)) {
			for (const [k, v] of Object.entries(periodo.feriados)) {
				const f = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(k);
				if (f) feriados[`${f[3]}-${f[2]}-${f[1]}`] = texto(v?.descripcion) ?? 'Feriado';
			}
		}
	}
	clases.sort((a, b) => (a.fecha + a.inicio).localeCompare(b.fecha + b.inicio));
	return { clases, feriados };
}

export async function leerHistorial(acceso: Acceso, p: Fila): Promise<Programa[]> {
	const { datos } = await leer(acceso, '/Cursos/v1/Historial_Notas', {
		CodigoUsuario: acceso.codigo,
		CodigoAlumno: p.codAlumno,
		CodigoNivel: p.codNivel,
		PIDM: p.pidm,
		CodigoPrograma: p.codPrograma,
		solo_nombres_carreras: 'false',
	});
	return aHistorial(datos);
}

/** UPC manda 0 en tres casos distintos: todo jalado con 0, talleres que no cuentan y un ciclo que aún no cierra. */
function promedioDelCiclo(x: Fila, cursos: Curso[]): Pick<Periodo, 'promedio' | 'sinPublicar'> {
	const publicado = numero(x.ponderado_actual);
	if (publicado) return { promedio: publicado };
	const cuentan = cursos.filter((c) => c.creditos && !/^retir/i.test(c.estado ?? ''));
	const terminado = cuentan.every(
		(c) => numero(c.nota) !== null && /^(des)?aprobad/i.test(c.estado ?? '')
	);
	if (!cuentan.length || !terminado) return { promedio: null };
	const creditos = cuentan.reduce((n, c) => n + c.creditos!, 0);
	const suyo = cuentan.reduce((n, c) => n + numero(c.nota)! * c.creditos!, 0) / creditos;
	if (!suyo) return { promedio: 0 };
	// Con los créditos ya sumados, el ciclo cerró: si no hay promedio es porque no cuenta.
	return numero(x.creditos_aprobados)
		? { promedio: null, sinPublicar: 'no cuenta' }
		: { promedio: Math.round(suyo * 100) / 100, sinPublicar: 'sin cerrar' };
}

export function aHistorial(data: unknown): Programa[] {
	return filas(data).map((g) => ({
		nombre: texto(g.descripcion_programa) ?? 'Programa',
		promedio: numero(g.promedio_global_acumulado),
		periodos: filas(g.periodo_academico)
			.map((x) => {
				const cursos = filas(x.cursos).map((c) => ({
					codigo: String(c.codigo_curso),
					nombre: texto(c.nombre_curso) ?? String(c.codigo_curso),
					creditos: numero(c.total_creditos),
					nota: texto(c.nota_final),
					estado: texto(c.status),
				}));
				return {
					periodo: String(x.periodo),
					...promedioDelCiclo(x, cursos),
					acumulado: numero(x.ponderado_acumulado),
					merito: texto(x.merito_orden),
					tercio: texto(x.merito_pertenece),
					cursos,
				};
			})
			.sort((a, b) => b.periodo.localeCompare(a.periodo)),
	}));
}

// --- Fechas y reglas de pantalla ---

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const MESES = [
	'Ene',
	'Feb',
	'Mar',
	'Abr',
	'May',
	'Jun',
	'Jul',
	'Ago',
	'Sep',
	'Oct',
	'Nov',
	'Dic',
];
const dos = (n: number) => String(n).padStart(2, '0');

export const aIso = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const deIso = (s: string) =>
	new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
export function sumarDias(iso: string, n: number) {
	const d = deIso(iso);
	d.setDate(d.getDate() + n);
	return aIso(d);
}
export const lunesDe = (iso: string) => sumarDias(iso, -((deIso(iso).getDay() + 6) % 7));
export const fechaLarga = (d: Date) =>
	`${DIAS[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}. ${d.getFullYear()}`;
/** La TIU oficial escribe la fecha en el idioma del teléfono: "Dic." en español de Perú, "Dic" en otros españoles, "Dec" en inglés. */
export function fechaTiu(d: Date, idioma?: string) {
	const parte = (o: Intl.DateTimeFormatOptions) => {
		const s = new Intl.DateTimeFormat(idioma, o).format(d);
		return s[0].toUpperCase() + s.slice(1);
	};
	return `${parte({ weekday: 'long' })}, ${d.getDate()} ${parte({ month: 'short' })} ${d.getFullYear()}`;
}
export const horaExacta = (d: Date) =>
	`${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
export function cuando(ms: number, ahora = new Date()) {
	const d = new Date(ms);
	const dia =
		aIso(d) === aIso(ahora) ? 'hoy' : `${d.getDate()} ${MESES[d.getMonth()].toLowerCase()}`;
	return `${dia} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/** La nota final de un curso: UPC la redondea, así que «18.00» es 18. Sin nota no es cero. */
export const notaFinal = (v: string | null) => {
	const n = numero(v);
	return v === null ? 'Sin publicar' : n === null ? v : String(n);
};
/** La nota de una evaluación, siempre con dos decimales: ahí sí existen. */
export function nota(v: string | null) {
	const n = numero(v);
	return v === null ? 'Sin publicar' : n === null ? v : n.toFixed(2);
}

export const HORAS_TIU = 48;
export type LecturaRelojTiu = { arranque: number; transcurrido: number; satelite: number | null };
export type ComprobacionTiu = {
	arranque: number;
	transcurrido: number;
	horaExterna: number | null;
};
export type EstadoTiu = 'vigente' | 'vencida' | 'inactivo' | 'sinReferencia';

export function estadoTiuAndroid(
	estado: string,
	comprobacion: ComprobacionTiu | undefined,
	reloj: LecturaRelojTiu | null
): EstadoTiu {
	if (estado.toLowerCase() !== 'activo') return 'inactivo';
	if (!comprobacion || !reloj) return 'sinReferencia';
	if (reloj.arranque >= 0 && reloj.arranque === comprobacion.arranque) {
		if (reloj.transcurrido < comprobacion.transcurrido) return 'sinReferencia';
		return estadoTiu(estado, comprobacion.transcurrido, reloj.transcurrido);
	}
	if (reloj.satelite == null || comprobacion.horaExterna == null) return 'sinReferencia';
	if (reloj.satelite < comprobacion.horaExterna) return 'sinReferencia';
	return estadoTiu(estado, comprobacion.horaExterna, reloj.satelite);
}

/** Exige alumno activo y una comprobación reciente. El plazo lo eligió el autor; en la app oficial lo define el servidor de UPC. */
export function estadoTiu(
	estado: string,
	comprobado: number,
	ahora = Date.now()
): 'vigente' | 'vencida' | 'inactivo' {
	if (estado.toLowerCase() !== 'activo') return 'inactivo';
	const edad = ahora - comprobado;
	return edad >= 0 && edad < HORAS_TIU * 3_600_000 ? 'vigente' : 'vencida';
}
