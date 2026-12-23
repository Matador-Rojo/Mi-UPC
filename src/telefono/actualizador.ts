// Consulta GitHub Releases de Matador-Rojo/Mi-UPC, compara versiones y valida la huella SHA-256 antes de instalar.
// Lógica pura sin dependencias de React Native para poder probarla directamente con `node --test`.

export const REPO_ACTUALIZACIONES = 'Matador-Rojo/Mi-UPC';
export const URL_RELEASES_WEB = `https://github.com/${REPO_ACTUALIZACIONES}/releases/latest`;
export const URL_RELEASE_LATEST = `https://api.github.com/repos/${REPO_ACTUALIZACIONES}/releases/latest`;

const HOSTS_GITHUB = new Set([
	'github.com',
	'objects.githubusercontent.com',
	'release-assets.githubusercontent.com',
	'github-releases.githubusercontent.com',
]);

export type VersionLocal = { version: string; versionCode?: number | null };

export type ActivoRelease = {
	name: string;
	browser_download_url: string;
	size?: number;
};

export type ReleaseGitHub = {
	tag_name: string;
	name?: string;
	body?: string;
	draft?: boolean;
	prerelease?: boolean;
	published_at?: string;
	assets?: ActivoRelease[];
};

export type Actualizacion = {
	version: string;
	versionCode: number | null;
	etiqueta: string;
	notas: string;
	nombreApk: string;
	urlApk: string;
	urlSha256: string;
	sha256: string;
	tamano: number;
};

export type Novedad = {
	titulo: string;
	texto: string;
	/** Qué pantalla abre, si la nota lo dice con `<!-- abre: Horario -->`. */
	abre?: string;
};
export type TipoSeccion = 'novedades' | 'correcciones' | 'rendimiento';
export type Seccion = { tipo: TipoSeccion; puntos: Novedad[] };
export type Notas = { resumen: string; secciones: Seccion[] };

const SECCIONES: readonly (readonly [TipoSeccion, RegExp])[] = [
	['novedades', /^(novedades|qué incluye)/i],
	['correcciones', /^(correcciones|arreglos)/i],
	['rendimiento', /^(rendimiento|optimizaci)/i],
];
const sinFormato = (s: string) =>
	s
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/\*\*|`/g, '')
		.trim();

/** Del texto del release (plantilla de AGENTS.md) toma el primer párrafo y los puntos de cada sección. Lo demás no se muestra. */
export function leerNotas(notas: string): Notas {
	const resumen: string[] = [];
	const secciones: Seccion[] = [];
	let actual: Seccion | null = null;
	let enResumen = true;
	for (const linea of notas.replace(/\r/g, '').split('\n')) {
		const abre = /<!--\s*abre:\s*(.+?)\s*-->/i.exec(linea)?.[1];
		const l = linea.replace(/<!--.*?-->/g, '').trimEnd();
		const titulo = /^#{2,3}\s+(.+)/.exec(l)?.[1];
		if (titulo) {
			enResumen = false;
			const tipo = SECCIONES.find(([, patron]) => patron.test(titulo))?.[0];
			actual = tipo ? { tipo, puntos: [] } : null;
			if (actual) secciones.push(actual);
		} else if (enResumen) {
			if (!l.trim()) enResumen = !resumen.length;
			else if (!/^\s*(#|\||-|\*(?!\*))/.test(l)) resumen.push(l.trim());
		} else if (actual) {
			const m = /^\s*[-*]\s+(?:\*\*(.+?)\*\*)?\s*(.*)$/.exec(l);
			if (m && (m[1] || m[2]))
				actual.puntos.push({
					titulo: sinFormato(m[1] ?? ''),
					texto: sinFormato(m[2]),
					...(abre && { abre }),
				});
		}
	}
	return {
		resumen: sinFormato(resumen.join(' ')),
		secciones: secciones.filter((s) => s.puntos.length),
	};
}

const NOMBRES: Record<TipoSeccion, readonly [string, string]> = {
	novedades: ['novedad', 'novedades'],
	correcciones: ['corrección', 'correcciones'],
	rendimiento: ['mejora de rendimiento', 'mejoras de rendimiento'],
};
/** Cuánto hay de cada cosa, con todas las versiones juntas. Lo que no hay no sale. */
export const cuantos = (notas: Notas[]) =>
	SECCIONES.map(([tipo]) => ({
		tipo,
		n: notas
			.flatMap((x) => x.secciones)
			.reduce((suma, s) => suma + (s.tipo === tipo ? s.puntos.length : 0), 0),
	})).filter(({ n }) => n);
/** "3 novedades, 4 correcciones y 1 mejora de rendimiento" */
export function contar(notas: Notas[]): string {
	const partes = cuantos(notas).map(({ tipo, n }) => `${n} ${NOMBRES[tipo][n === 1 ? 0 : 1]}`);
	return partes.length > 1
		? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`
		: (partes[0] ?? '');
}

/** Lo que cabe en un aviso: "3 novedades y 2 correcciones. 118 MB". */
export const enBreve = ({ notas, tamano }: Pick<Actualizacion, 'notas' | 'tamano'>) =>
	[contar([leerNotas(notas)]), formatearTamano(tamano)].filter(Boolean).join('. ');

/** Sin tanta precisión: la conexión cambia y un número exacto se equivocaría. Al empezar todavía no se sabe. */
export function loQueFalta(ms: number, parte: number): string {
	if (ms < 3_000 || parte < 4 || parte >= 100) return '';
	const minutos = ((ms / parte) * (100 - parte)) / 60_000;
	if (minutos < 0.75) return 'falta menos de un minuto';
	const n = Math.round(minutos);
	return n === 1 ? 'falta cerca de 1 minuto' : `faltan cerca de ${n} minutos`;
}

/** Convierte "v1.2.3" o "1.2" en [mayor, menor, parche]. Devuelve null si no es una versión válida. */
export function normalizarVersion(raw: string): [number, number, number] | null {
	const limpia = raw.trim().replace(/^[vV]/, '');
	const m = limpia.match(/^(\d+)\.(\d+)(?:\.(\d+))?$/);
	if (!m) return null;
	return [Number(m[1]), Number(m[2]), Number(m[3] ?? '0')];
}

/** Devuelve true solo si `remota` es estrictamente mayor que `actual`. */
export function esVersionMayor(remota: string, actual: string): boolean {
	const a = normalizarVersion(remota);
	const b = normalizarVersion(actual);
	if (!a || !b) return false;
	for (let i = 0; i < 3; i++) {
		if (a[i] !== b[i]) return a[i] > b[i];
	}
	return false;
}

/** Lee un posible `versionCode: N` dentro de las notas del release (opcional). */
export function extraerVersionCode(notas: string): number | null {
	const m = notas.match(/versionCode\s*[:=]\s*(\d+)/i);
	if (!m) return null;
	const n = Number(m[1]);
	return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** Compara primero por `versionCode` si ambos existen, o por versión semántica (`major.minor.patch`). */
export function esActualizacionMasNueva(
	remota: { version: string; versionCode: number | null },
	actual: VersionLocal
): boolean {
	if (remota.versionCode != null && actual.versionCode != null && actual.versionCode > 0) {
		return remota.versionCode > actual.versionCode;
	}
	return esVersionMayor(remota.version, actual.version);
}

/** Solo permite descargas HTTPS desde dominios oficiales de GitHub Releases. */
export function urlPermitida(raw: string): boolean {
	try {
		const u = new URL(raw);
		return u.protocol === 'https:' && HOSTS_GITHUB.has(u.hostname.toLowerCase());
	} catch {
		return false;
	}
}

/**
 * Extrae el SHA-256 (64 hex en minúsculas) correspondiente a `nombreApk`.
 * Acepta tanto un archivo `<apk>.sha256` (hash solo o `<hash>  <archivo>`) como un `SHA256SUMS` multilínea.
 */
export function leerSha256(contenido: string, nombreApk: string): string | null {
	const lineas = contenido
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean);
	if (!lineas.length) return null;
	const objetivo = nombreApk.toLowerCase();

	// Primero busca una línea que nombre explícitamente el APK.
	for (const linea of lineas) {
		const m = linea.match(/^([0-9a-f]{64})\s+\*?(.+)$/i);
		if (!m) continue;
		const archivo = m[2]
			.trim()
			.replace(/^.*[\\/]/, '')
			.toLowerCase();
		if (archivo === objetivo) return m[1].toLowerCase();
	}

	// Si el archivo tiene una sola línea con solo el hash (sin nombre de archivo), se acepta para `<apk>.sha256`.
	if (lineas.length === 1) {
		const solo = lineas[0].match(/^([0-9a-f]{64})$/i);
		if (solo) return solo[1].toLowerCase();
	}
	return null;
}

/** Extrae la actualización candidata de la respuesta JSON de GitHub Releases (sin haber bajado aún el .sha256). */
export function leerRelease(
	datos: unknown,
	actual: VersionLocal
): Omit<Actualizacion, 'sha256'> | null {
	if (!datos || typeof datos !== 'object') return null;
	const rel = datos as Partial<ReleaseGitHub>;
	if (rel.draft || rel.prerelease) return null;
	if (typeof rel.tag_name !== 'string' || !rel.tag_name.trim()) return null;

	const version = rel.tag_name.trim().replace(/^[vV]/, '');
	if (!normalizarVersion(version)) return null;

	const notas = typeof rel.body === 'string' ? rel.body.trim() : '';
	const versionCode = extraerVersionCode(notas);
	if (!esActualizacionMasNueva({ version, versionCode }, actual)) return null;

	const activos = Array.isArray(rel.assets) ? rel.assets : [];
	const apks = activos.filter(
		(a) =>
			typeof a?.name === 'string' &&
			a.name.toLowerCase().endsWith('.apk') &&
			urlPermitida(a.browser_download_url)
	);
	if (!apks.length) return null;

	// Prefiere el APK con el nombre estándar MiUPC-*.apk si hay varios.
	const apk = apks.find((a) => /^miupc-.*\.apk$/i.test(a.name)) ?? apks[0];

	// Exige archivo de verificación SHA-256 junto al APK (o SHA256SUMS).
	const sha =
		activos.find(
			(a) =>
				a?.name?.toLowerCase() === `${apk.name.toLowerCase()}.sha256` &&
				urlPermitida(a.browser_download_url)
		) ??
		activos.find(
			(a) => a?.name?.toUpperCase() === 'SHA256SUMS' && urlPermitida(a.browser_download_url)
		);
	if (!sha) return null;

	return {
		version,
		versionCode,
		etiqueta: rel.tag_name.trim(),
		notas,
		nombreApk: apk.name,
		urlApk: apk.browser_download_url,
		urlSha256: sha.browser_download_url,
		tamano: typeof apk.size === 'number' && apk.size > 0 ? apk.size : 0,
	};
}

/** La última que se leyó entera, para no pedirla de nuevo cada minuto. */
let conocida: Actualizacion | null = null;
/**
 * Etiqueta del último lanzamiento, según a dónde lleva su página. No gasta el límite de 60 consultas por hora
 * de la API, que comparte todo el Wi-Fi del campus.
 */
async function ultimaEtiqueta(fetchFn: typeof fetch) {
	const { url, status } = await fetchFn(URL_RELEASES_WEB, { method: 'HEAD' });
	if (status === 429 || status >= 500)
		throw new Error(`No se pudo consultar GitHub (código ${status}).`);
	return /\/tag\/([^/?#]+)$/.exec(url)?.[1];
}

/** Consulta GitHub Releases y descarga el archivo .sha256 para dejar lista la actualización verificable. */
export async function consultarActualizacion(
	actual: VersionLocal,
	fetchFn: typeof fetch = fetch
): Promise<Actualizacion | null> {
	const etiqueta = await ultimaEtiqueta(fetchFn);
	if (etiqueta === `v${actual.version}`) return null;
	if (etiqueta && etiqueta === conocida?.etiqueta) return conocida;
	const resp = await fetchFn(URL_RELEASE_LATEST, {
		headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'MiUPC-Android' },
	});
	if (resp.status === 404) return null; // Aún no hay releases publicados.
	if (!resp.ok) throw new Error(`No se pudo consultar GitHub (código ${resp.status}).`);

	const candidato = leerRelease(await resp.json(), actual);
	if (!candidato) return null;

	const respSha = await fetchFn(candidato.urlSha256, {
		headers: { 'User-Agent': 'MiUPC-Android' },
	});
	if (!respSha.ok) throw new Error('No se pudo leer la firma SHA-256 de la actualización.');

	const sha256 = leerSha256(await respSha.text(), candidato.nombreApk);
	if (!sha256) throw new Error('La firma SHA-256 publicada no coincide con el APK.');

	conocida = { ...candidato, sha256 };
	return conocida;
}

/**
 * Notas del release publicado de `version`. Devuelve '' si no hay release publicado
 * y null si GitHub no respondió (para intentarlo en la próxima apertura).
 */
export async function consultarNotas(
	version: string,
	fetchFn: typeof fetch = fetch
): Promise<string | null> {
	try {
		const resp = await fetchFn(
			`https://api.github.com/repos/${REPO_ACTUALIZACIONES}/releases/tags/v${version}`,
			{ headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'MiUPC-Android' } }
		);
		if (resp.status === 404) return '';
		if (!resp.ok) return null;
		const rel = (await resp.json()) as Partial<ReleaseGitHub>;
		return rel.draft || rel.prerelease || typeof rel.body !== 'string' ? '' : rel.body;
	} catch {
		return null;
	}
}

export type Version = Notas & {
	version: string;
	/** Cuándo se publicó, en formato ISO. */
	fecha: string | null;
};
/** Las versiones publicadas, de la más nueva a la más antigua. Los borradores y las de prueba no cuentan. */
export const leerVersiones = (datos: unknown): Version[] =>
	(Array.isArray(datos) ? (datos as Partial<ReleaseGitHub>[]) : [])
		.filter((r) => r && !r.draft && !r.prerelease && normalizarVersion(r.tag_name ?? ''))
		.map((r) => ({
			version: r.tag_name!.trim().replace(/^[vV]/, ''),
			fecha: r.published_at ?? null,
			...leerNotas(r.body ?? ''),
		}))
		.sort((a, b) => (esVersionMayor(a.version, b.version) ? -1 : 1));

export async function consultarVersiones(fetchFn: typeof fetch = fetch): Promise<Version[]> {
	const resp = await fetchFn(
		`https://api.github.com/repos/${REPO_ACTUALIZACIONES}/releases?per_page=100`,
		{ headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'MiUPC-Android' } }
	);
	if (!resp.ok) throw new Error(`No se pudo consultar GitHub (código ${resp.status}).`);
	return leerVersiones(await resp.json());
}

export function formatearTamano(bytes: number): string {
	if (!bytes || bytes <= 0) return '';
	const mb = bytes / (1024 * 1024);
	return mb >= 10 ? `${mb.toFixed(0)} MB` : `${mb.toFixed(1)} MB`;
}
