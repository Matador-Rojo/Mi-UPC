// Lógica de sesión y lectura de Mi UPC, sin dependencias de React Native.
// Adaptado de campus-cli (ISC, © 2026 Alejandro Oroncoy). Ver LICENCIAS.md.
// Solo lectura: este archivo no crea, paga, reserva ni modifica nada en UPC.

const PORTAL = 'https://estudiante.upc.edu.pe';
const API = 'https://mibe.upc.edu.pe';
const TENANT = '0e0cb060-09ad-49f5-a005-68b9b49aa1f6';
export const AUTORIDAD = `https://login.microsoftonline.com/${TENANT}`;
const CLIENTE = '96437ad2-7878-4bf1-9418-3ddad181b672';
export const REDIRECCION = `${PORTAL}/auth/`;

type Fila = Record<string, any>;
export type Acceso = { token: string; vence: number; codigo: string; oid?: string };
export type Alumno = {
	codUsuario: string;
	codAlumno: string;
	codNivel?: string;
	idBanner: string;
	nombre: string;
	carrera: string;
	campus: string;
	ciclo: string;
	estado: string;
	apellidos?: string; // Falta en los datos guardados por versiones anteriores, hasta la siguiente actualización.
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
	promedio: number | null;
	acumulado: number | null;
	merito: string | null;
	tercio: string | null;
};
export type Programa = { nombre: string; promedio: number | null; periodos: Periodo[] };

/** La sesión ya no sirve: hay que renovarla. Cualquier otro error conserva la sesión y los datos. */
export class ErrorSesion extends Error {}
export class ErrorUpc extends Error {}

const objeto = (v: unknown): v is Fila => !!v && typeof v === 'object' && !Array.isArray(v);
const filas = (v: unknown): Fila[] => {
	if (!Array.isArray(v) || !v.every(objeto))
		throw new ErrorUpc('Mi UPC devolvió una respuesta que no reconozco.');
	return v;
};
const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const numero = (v: unknown): number | null => {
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
function identidadMicrosoft(idToken: string, nonce: string, cliente: string, ahora: number) {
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
		c.aud !== cliente ||
		c.tid !== TENANT ||
		!(c.exp * 1000 > ahora) ||
		(c.nbf != null && c.nbf * 1000 > ahora + 60_000)
	) {
		throw new ErrorSesion('La identidad no corresponde a este inicio de sesión.');
	}
	const m = /^(u[a-z0-9]{9})@upc\.edu\.pe$/i.exec(String(c.preferred_username));
	if (!m) throw new ErrorSesion('Entra con tu correo de estudiante UPC.');
	return { codigo: m[1].toUpperCase(), oid: texto(c.oid) ?? undefined, emisor: c.iss };
}

export function leerIdentidad(idToken: string, nonce: string, ahora = Date.now()): string {
	return identidadMicrosoft(idToken, nonce, CLIENTE, ahora).codigo;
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
	if (!r) throw new ErrorUpc('No hay conexión con UPC.');
	return r;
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
	const { codigo, oid } = identidadMicrosoft(t.id_token, nonce, CLIENTE, Date.now());
	return { token: t.access_token, vence: Date.now() + t.expires_in * 1000, codigo, oid };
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

async function leer(
	acceso: Acceso,
	ruta: string,
	params: Record<string, string>
): Promise<unknown> {
	if (acceso.vence <= Date.now()) throw new ErrorSesion('La sesión venció.');
	const r = await pedir(`${API}${ruta}?${new URLSearchParams(params)}`, {
		headers: {
			authorization: acceso.token,
			'api-lambda-key': await claveDelPortal(),
			origin: PORTAL,
			referer: `${PORTAL}/`,
		},
	});
	if (r.status === 401 || r.status === 403) {
		claveWeb = null; // También puede ser que el portal haya cambiado su clave: se vuelve a leer.
		throw new ErrorSesion('Mi UPC pidió renovar la sesión.');
	}
	if (!r.ok) throw new ErrorUpc(`Mi UPC no responde (${r.status}).`);
	const b = await json(r);
	if (b.flag !== true) throw new ErrorUpc('Mi UPC no pudo entregar estos datos.');
	return b.data;
}

/** El perfil completo trae DNI, teléfonos y dirección; se usa solo en memoria. En el teléfono se guarda `Alumno`. */
export async function leerPerfil(acceso: Acceso): Promise<Fila> {
	const p = filas(
		await leer(acceso, '/Accesos/v1/data_alumno', {
			CodUsuario: acceso.codigo,
			CodigoNivel: 'UG',
			plataforma: 'web',
		})
	)[0];
	if (String(p?.codUsuario).toUpperCase() !== acceso.codigo)
		throw new ErrorSesion('El perfil no corresponde a tu cuenta.');
	return p;
}

export function aAlumno(p: Fila): Alumno {
	const exigir = (k: string) => {
		const v = texto(p[k]);
		if (!v) throw new ErrorUpc(`Mi UPC no envió un dato del perfil (${k}).`);
		return v;
	};
	const apellidos = exigir('apePatImag');
	return {
		codUsuario: exigir('codUsuario').toUpperCase(),
		codAlumno: exigir('codAlumno'),
		codNivel: texto(p.codNivel) ?? undefined,
		idBanner: exigir('idBanner'),
		nombre: `${exigir('nombresImag').split(/\s+/).slice(0, 2).join(' ')} ${apellidos}`,
		apellidos,
		carrera: exigir('desPrograma'),
		campus: exigir('desCampus'),
		ciclo: texto(p.desCiclo) ?? '',
		estado: exigir('desEstadoAlumno'),
	};
}

// Clave propia: las fotos de galería, Microsoft y del portal web no son la foto del TIU.
export const claveFotoTiu = (codigo: string) => `foto-upc:v1:${codigo.toUpperCase()}`;

// Cliente público Android de Mi UPC oficial (com.upc.superapp 3.17.3, auth_config_single_account_default_prod.json).
// Se usa solo en la primera descarga de la foto; el token no se guarda ni se solicita offline_access.
const CLIENTE_APP = 'facff0ec-9a21-4414-b080-8a01accaebe8';
export const REDIRECCION_APP = 'msauth://com.upc.superapp/7E4uXkPEFmLsLcVeguq5FQqjCk0%3D';
const REDIRECCION_APP_PLANA = 'msauth://com.upc.superapp/7E4uXkPEFmLsLcVeguq5FQqjCk0=';
export const ORIGEN_APP = 'msauth://com.upc.superapp';
const SCOPE_APP = 'openid profile user.read';

export type AccesoFoto = { uso: 'foto-tiu'; codigo: string; vence: number; token: string };

export function urlAccesoApp(o: {
	reto: string;
	estado: string;
	nonce: string;
	codigo?: string;
	pedirCuenta?: boolean;
}) {
	const p = new URLSearchParams({
		client_id: CLIENTE_APP,
		redirect_uri: REDIRECCION_APP,
		response_type: 'code',
		response_mode: 'query',
		scope: SCOPE_APP,
		code_challenge: o.reto,
		code_challenge_method: 'S256',
		state: o.estado,
		nonce: o.nonce,
	});
	if (o.pedirCuenta) p.set('prompt', 'select_account');
	if (o.codigo) p.set('login_hint', `${o.codigo.toLowerCase()}@upc.edu.pe`);
	return `${AUTORIDAD}/oauth2/v2.0/authorize?${p}`;
}

export function esRetornoApp(url: string): boolean {
	const base = url.split(/[?#]/, 1)[0];
	return base === REDIRECCION_APP || base === REDIRECCION_APP_PLANA;
}

export function leerRetornoApp(
	url: string,
	estado: string
): { code: string } | { error: 'estado' | 'cancelado' | 'fallo'; detalle?: string } {
	if (!esRetornoApp(url)) return { error: 'fallo' };
	const sinFragmento = url.split('#', 1)[0];
	const i = sinFragmento.indexOf('?');
	const p = new URLSearchParams(i >= 0 ? sinFragmento.slice(i + 1) : '');
	if (!estado || p.get('state') !== estado) return { error: 'estado' };
	const code = p.get('code');
	if (code) return { code };
	const err = p.get('error') ?? '';
	if (err === 'access_denied') return { error: 'cancelado' };
	const aadsts = /AADSTS\d+/.exec(p.get('error_description') ?? '')?.[0];
	return { error: 'fallo', detalle: aadsts ?? (err || undefined) };
}

export async function canjearCodigoApp(
	code: string,
	verificador: string,
	nonce: string,
	principal: Pick<Acceso, 'codigo' | 'oid'>,
	ahora = Date.now()
): Promise<AccesoFoto> {
	const r = await pedir(`${AUTORIDAD}/oauth2/v2.0/token`, {
		method: 'POST',
		// Cliente público móvil (msauth://): no se envía cabecera Origin porque Entra ID la reserva para SPA.
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			client_id: CLIENTE_APP,
			redirect_uri: REDIRECCION_APP,
			grant_type: 'authorization_code',
			code,
			code_verifier: verificador,
			scope: SCOPE_APP,
		}).toString(),
	});
	if (r.status >= 500) throw new ErrorUpc('Microsoft no responde. Intenta de nuevo.');
	const t = await json(r);
	const venceEn = Number(t.expires_in);
	if (
		!r.ok ||
		typeof t.access_token !== 'string' ||
		!texto(t.access_token) ||
		typeof t.id_token !== 'string' ||
		!Number.isFinite(venceEn) ||
		venceEn <= 0
	) {
		const codigo = Array.isArray(t.error_codes) ? ` (AADSTS${t.error_codes[0]})` : '';
		throw new ErrorSesion(`Microsoft no completó el acceso a la foto${codigo}.`);
	}
	const identidad = identidadMicrosoft(t.id_token, nonce, CLIENTE_APP, ahora);
	if (
		identidad.emisor !== `${AUTORIDAD}/v2.0` ||
		identidad.codigo !== principal.codigo.toUpperCase() ||
		(principal.oid && principal.oid !== identidad.oid)
	) {
		throw new ErrorSesion('Usa la misma cuenta UPC con la que entraste a la aplicación.');
	}
	return {
		uso: 'foto-tiu',
		token: t.access_token,
		codigo: identidad.codigo,
		vence: ahora + venceEn * 1000,
	};
}

function fotoLocal(valor: unknown): string {
	if (typeof valor !== 'string' || !valor.trim())
		throw new ErrorUpc('UPC no devolvió una foto para tu TIU.');
	if (valor.length > 4_200_000) throw new ErrorUpc('La foto del TIU es demasiado grande.');
	const base64 = valor
		.replace(/^data:image\/(jpeg|jpg|png|webp);base64,/i, '')
		.replace(/\s/g, '');
	if (
		base64.length < 16 ||
		base64.length > 4_000_000 ||
		base64.length % 4 === 1 ||
		/[^a-zA-Z0-9+/]/.test(base64.replace(/={1,2}$/, ''))
	) {
		throw new ErrorUpc('UPC envió una foto dañada.');
	}
	const inicio = atob(base64.slice(0, 16));
	const tipo = inicio.startsWith('\xff\xd8\xff')
		? 'jpeg'
		: inicio.startsWith('\x89PNG\r\n\x1a\n')
			? 'png'
			: inicio.startsWith('RIFF') && inicio.slice(8) === 'WEBP'
				? 'webp'
				: null;
	if (!tipo) throw new ErrorUpc('La foto del TIU tiene un formato desconocido.');
	return `data:image/${tipo};base64,${base64}`;
}

type AlmacenFoto = {
	getItemSync: (clave: string) => string | null;
	setItemSync: (clave: string, valor: string) => unknown;
};
const pendientes = new Map<string, Promise<string>>();

/** Solo la credencial temporal del TIU puede iniciar una descarga. */
export async function leerFotoTiu(
	acceso: AccesoFoto,
	alumno: Alumno,
	almacen: AlmacenFoto,
	validar: (uri: string) => Promise<unknown>
): Promise<string> {
	if (acceso.uso !== 'foto-tiu' || acceso.codigo !== alumno.codUsuario)
		throw new ErrorSesion('La sesión no corresponde al TIU del alumno.');
	const clave = claveFotoTiu(acceso.codigo);
	const guardada = almacen.getItemSync(clave);
	if (guardada) return guardada;
	if (acceso.vence <= Date.now())
		throw new ErrorSesion('Actualiza tu sesión para descargar la foto.');
	const codigoNivel = texto(alumno.codNivel);
	if (!codigoNivel || !alumno.codAlumno)
		throw new ErrorUpc('Actualiza tu perfil para descargar la foto del TIU.');
	const pendiente = pendientes.get(clave);
	if (pendiente) return pendiente;
	const descarga = (async () => {
		const params = new URLSearchParams({ codigoNivel, codAlumno: alumno.codAlumno });
		// Cabeceras equivalentes a ApiAWS.getStudentPhoto + InterceptorApi en com.upc.superapp 3.17.3.
		const r = await pedir(
			`${API}/upc-superapp-orq/data_alumno/v4/foto?${params}`,
			{
				headers: {
					Authorization: `Bearer ${acceso.token}`,
					ssoToken: acceso.token,
					'Content-Type': 'application/json',
					plataforma: 'app',
				},
				redirect: 'error',
			},
			false
		);
		// Una negativa del servicio de fotos no invalida el resto de la sesión.
		if (r.status === 401 || r.status === 403) {
			throw new ErrorUpc(`UPC no autorizó la descarga de la foto (${r.status}).`);
		}
		if (!r.ok) throw new ErrorUpc(`No se pudo descargar la foto del TIU (${r.status}).`);
		const imagen = fotoLocal((await json(r)).detalle?.foto);
		await validar(imagen).catch(() => {
			throw new ErrorUpc('No se pudo abrir la foto del TIU.');
		});
		almacen.setItemSync(clave, imagen);
		return imagen;
	})();
	pendientes.set(clave, descarga);
	try {
		return await descarga;
	} finally {
		pendientes.delete(clave);
	}
}

export async function leerHorario(acceso: Acceso, p: Fila): Promise<Horario> {
	return aHorario(
		await leer(acceso, '/Horarios/v1/Horario_Alumno_Banner', {
			CodLineaNegocio: p.codLineaNegocio,
			CodModalEst: p.codModalidadEstActual,
			CodUsuario: acceso.codigo,
			CodAlumno: p.codAlumno,
			CodPeriodo: p.codPeriodoBanner,
			CodigoNivel: p.codNivel,
			idBanner: p.idBanner,
			PIDM: p.pidm,
			CodigoPrograma: p.codPrograma,
		})
	);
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
	return aHistorial(
		await leer(acceso, '/Cursos/v1/Historial_Notas', {
			CodigoUsuario: acceso.codigo,
			CodigoAlumno: p.codAlumno,
			CodigoNivel: p.codNivel,
			PIDM: p.pidm,
			CodigoPrograma: p.codPrograma,
			solo_nombres_carreras: 'false',
		})
	);
}

export function aHistorial(data: unknown): Programa[] {
	return filas(data).map((g) => ({
		nombre: texto(g.descripcion_programa) ?? 'Programa',
		promedio: numero(g.promedio_global_acumulado),
		periodos: filas(g.periodo_academico)
			.map((x) => ({
				periodo: String(x.periodo),
				promedio: numero(x.ponderado_actual),
				acumulado: numero(x.ponderado_acumulado),
				merito: texto(x.merito_orden),
				tercio: texto(x.merito_pertenece),
				cursos: filas(x.cursos).map((c) => ({
					codigo: String(c.codigo_curso),
					nombre: texto(c.nombre_curso) ?? String(c.codigo_curso),
					creditos: numero(c.total_creditos),
					nota: texto(c.nota_final),
					estado: texto(c.status),
				})),
			}))
			.sort((a, b) => b.periodo.localeCompare(a.periodo)),
	}));
}

// --- Fechas y reglas de pantalla ---

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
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
/** El TIU va siempre en español, sin punto en el mes y con hora de 12 horas, sea cual sea el idioma del teléfono. */
export const fechaTiu = (d: Date) =>
	`${DIAS[d.getDay()]}, ${dos(d.getDate())} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
export const horaTiu = (d: Date) =>
	`${dos(d.getHours() % 12 || 12)}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
/** Del apellido solo se muestra la inicial: "ANA LUZ P***". Si UPC ya lo envía con asteriscos, queda como vino. */
export function nombreTiu({ nombre, apellidos }: Pick<Alumno, 'nombre' | 'apellidos'>) {
	if (!apellidos || apellidos.includes('*')) return nombre.toUpperCase();
	return `${nombre.slice(0, -apellidos.length)}${[...apellidos][0]}***`.toUpperCase();
}
export function cuando(ms: number, ahora = new Date()) {
	const d = new Date(ms);
	const dia =
		aIso(d) === aIso(ahora) ? 'hoy' : `${d.getDate()} ${MESES[d.getMonth()].toLowerCase()}`;
	return `${dia} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/** Nota tal como la publica UPC. Sin nota no es cero. */
export function nota(v: string | null) {
	const n = numero(v);
	return v === null ? 'Sin publicar' : n === null ? v : String(n);
}

export const HORAS_TIU = 48;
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
