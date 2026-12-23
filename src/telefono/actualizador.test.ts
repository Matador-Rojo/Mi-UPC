// Ejecutar con: npm test. Todos los datos son inventados.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as a from './actualizador.ts';

const HASH_OK = 'a'.repeat(64);
const releaseBase = (extra: Partial<a.ReleaseGitHub> = {}): a.ReleaseGitHub => ({
	tag_name: 'v1.1.0',
	body: 'Mejoras de rendimiento.\nversionCode: 2',
	draft: false,
	prerelease: false,
	assets: [
		{
			name: 'MiUPC-1.1.0.apk',
			browser_download_url:
				'https://github.com/Matador-Rojo/Mi-UPC/releases/download/v1.1.0/MiUPC-1.1.0.apk',
			size: 76_800_000,
		},
		{
			name: 'MiUPC-1.1.0.apk.sha256',
			browser_download_url:
				'https://github.com/Matador-Rojo/Mi-UPC/releases/download/v1.1.0/MiUPC-1.1.0.apk.sha256',
			size: 82,
		},
	],
	...extra,
});

test('compara versiones semánticas correctamente', () => {
	assert.equal(a.esVersionMayor('v1.0.1', '1.0.0'), true);
	assert.equal(a.esVersionMayor('1.1.0', '1.0.9'), true);
	assert.equal(a.esVersionMayor('2.0.0', '1.9.9'), true);
	assert.equal(a.esVersionMayor('v1.0.0', '1.0.0'), false);
	assert.equal(a.esVersionMayor('0.9.9', '1.0.0'), false);
	assert.equal(a.esVersionMayor('beta', '1.0.0'), false);
});

test('acepta solo URLs HTTPS de GitHub Releases', () => {
	assert.equal(
		a.urlPermitida(
			'https://github.com/Matador-Rojo/Mi-UPC/releases/download/v1.0.0/MiUPC-1.0.0.apk'
		),
		true
	);
	assert.equal(
		a.urlPermitida('https://objects.githubusercontent.com/github-production-release-asset/123'),
		true
	);
	assert.equal(
		a.urlPermitida(
			'http://github.com/Matador-Rojo/Mi-UPC/releases/download/v1.0.0/MiUPC-1.0.0.apk'
		),
		false
	);
	assert.equal(a.urlPermitida('https://otro-sitio.example/MiUPC.apk'), false);
});

test('lee la huella SHA-256 de un .sha256 o de SHA256SUMS y rechaza huellas inválidas', () => {
	assert.equal(
		a.leerSha256(`${HASH_OK.toUpperCase()}  MiUPC-1.1.0.apk\n`, 'MiUPC-1.1.0.apk'),
		HASH_OK
	);
	assert.equal(a.leerSha256(`${HASH_OK} *MiUPC-1.1.0.apk`, 'MiUPC-1.1.0.apk'), HASH_OK);
	assert.equal(a.leerSha256(HASH_OK, 'MiUPC-1.1.0.apk'), HASH_OK);
	assert.equal(
		a.leerSha256(
			`${'b'.repeat(64)}  Otro.apk\n${HASH_OK}  MiUPC-1.1.0.apk\n`,
			'MiUPC-1.1.0.apk'
		),
		HASH_OK
	);
	assert.equal(a.leerSha256(`${HASH_OK}  Otro.apk`, 'MiUPC-1.1.0.apk'), null);
	assert.equal(a.leerSha256('no-es-un-hash', 'MiUPC-1.1.0.apk'), null);
});

test('leerRelease exige versión mayor, APK y archivo .sha256 o SHA256SUMS', () => {
	const ok = a.leerRelease(releaseBase(), { version: '1.0.0', versionCode: 1 });
	assert.equal(ok?.version, '1.1.0');
	assert.equal(ok?.versionCode, 2);
	assert.equal(ok?.nombreApk, 'MiUPC-1.1.0.apk');

	// Misma versión o menor -> null
	assert.equal(a.leerRelease(releaseBase(), { version: '1.1.0', versionCode: 2 }), null);
	assert.equal(
		a.leerRelease(releaseBase({ tag_name: 'v1.0.0', body: '' }), {
			version: '1.0.0',
			versionCode: 1,
		}),
		null
	);

	// Borrador o pre-release -> null
	assert.equal(
		a.leerRelease(releaseBase({ draft: true }), { version: '1.0.0', versionCode: 1 }),
		null
	);
	assert.equal(
		a.leerRelease(releaseBase({ prerelease: true }), { version: '1.0.0', versionCode: 1 }),
		null
	);

	// Sin archivo .sha256 -> null (nunca instala sin comprobar huella)
	const sinSha = releaseBase({ assets: [releaseBase().assets![0]] });
	assert.equal(a.leerRelease(sinSha, { version: '1.0.0', versionCode: 1 }), null);

	// Con SHA256SUMS como alternativa -> válido
	const conSums = releaseBase({
		assets: [
			releaseBase().assets![0],
			{
				name: 'SHA256SUMS',
				browser_download_url:
					'https://github.com/Matador-Rojo/Mi-UPC/releases/download/v1.1.0/SHA256SUMS',
			},
		],
	});
	assert.equal(
		a
			.leerRelease(conSums, { version: '1.0.0', versionCode: 1 })
			?.urlSha256.endsWith('/SHA256SUMS'),
		true
	);
});

test('consultarActualizacion devuelve la actualización lista con su SHA-256 o null si no hay releases', async () => {
	const sinReleases = (async () => new Response('', { status: 404 })) as typeof fetch;
	assert.equal(
		await a.consultarActualizacion({ version: '1.0.0', versionCode: 1 }, sinReleases),
		null
	);

	const falsoFetch = (async (url: string | URL | Request) => {
		const s = String(url);
		if (s.includes('/releases/latest'))
			return new Response(JSON.stringify(releaseBase()), { status: 200 });
		return new Response(`${HASH_OK}  MiUPC-1.1.0.apk\n`, { status: 200 });
	}) as typeof fetch;
	const act = await a.consultarActualizacion({ version: '1.0.0', versionCode: 1 }, falsoFetch);
	assert.equal(act?.version, '1.1.0');
	assert.equal(act?.sha256, HASH_OK);
});

test('revisar seguido solo mira la página del lanzamiento, sin gastar la API', async () => {
	const pedidas: string[] = [];
	const enLa = (etiqueta: string, status = 200) =>
		(async (url: string) => {
			pedidas.push(url);
			if (url === a.URL_RELEASES_WEB)
				return { url: `https://github.com/x/y/releases/tag/${etiqueta}`, status };
			if (url === a.URL_RELEASE_LATEST) return new Response(JSON.stringify(releaseBase()));
			return new Response(`${HASH_OK}  MiUPC-1.1.0.apk\n`);
		}) as unknown as typeof fetch;
	const con = (version: string, f: typeof fetch) =>
		a.consultarActualizacion({ version, versionCode: 1 }, f);
	const enApi = () => pedidas.filter((x) => x === a.URL_RELEASE_LATEST).length;

	assert.equal(await con('1.1.0', enLa('v1.1.0')), null);
	assert.equal(enApi(), 0);
	// Una etiqueta que no conoce sí se lee entera, y una sola vez.
	const nueva = await con('1.0.0', enLa('v9.9.9'));
	assert.equal(nueva?.version, '1.1.0');
	assert.equal(await con('1.0.0', enLa('v1.1.0')), nueva);
	assert.equal(enApi(), 1);
	// Si GitHub pide esperar, tampoco se insiste con la API.
	await assert.rejects(con('1.0.0', enLa('v1.1.0', 429)));
	assert.equal(enApi(), 1);
});

test('las novedades salen del resumen y de "## Novedades", sin descargas ni huellas', () => {
	const notas = [
		'# Mi UPC 9.9.9',
		'',
		'Versión de prueba con **dos** cambios.',
		'',
		'## Novedades',
		'',
		'- **Tema.** Elige Claro, Oscuro o Sistema.',
		'- Sin título en negrita.',
		'',
		'## Descargas',
		'',
		'| Archivo | Qué es |',
		'- **Verificación SHA-256:** `abc`',
	].join('\r\n');
	assert.deepEqual(a.leerNotas(notas), {
		resumen: 'Versión de prueba con dos cambios.',
		secciones: [
			{
				tipo: 'novedades',
				puntos: [
					{ titulo: 'Tema.', texto: 'Elige Claro, Oscuro o Sistema.' },
					{ titulo: '', texto: 'Sin título en negrita.' },
				],
			},
		],
	});
	assert.deepEqual(a.leerNotas(''), { resumen: '', secciones: [] });
	assert.deepEqual(a.leerNotas('Solo un texto suelto.'), {
		resumen: 'Solo un texto suelto.',
		secciones: [],
	});
});

test('separa novedades, correcciones y rendimiento, y cuenta solo las que hay', () => {
	const notas = a.leerNotas(
		'## Novedades\n- **A.** Uno con [enlace](https://x.pe) y `código`.\n- B\n\n### Correcciones\n- C\n\n### Rendimiento\n\n## Descargas\n- D'
	);
	assert.deepEqual(
		notas.secciones.map((s) => [s.tipo, s.puntos.length]),
		[
			['novedades', 2],
			['correcciones', 1],
		]
	);
	assert.equal(notas.secciones[0].puntos[0].texto, 'Uno con enlace y código.');
	assert.equal(a.contar([notas]), '2 novedades y 1 corrección');
	const rapida = a.leerNotas('## Rendimiento\n- E');
	assert.equal(a.contar([notas, rapida]), '2 novedades, 1 corrección y 1 mejora de rendimiento');
	assert.equal(a.contar([rapida]), '1 mejora de rendimiento');
	assert.equal(a.contar([]), '');
});

test('una novedad puede decir qué pantalla abre, sin que se lea en el texto', () => {
	const notas = '## Novedades\n\n- **Semana.** Ahora se desliza. <!-- abre: Horario -->\n- Otra.';
	assert.deepEqual(a.leerNotas(notas).secciones[0].puntos, [
		{ titulo: 'Semana.', texto: 'Ahora se desliza.', abre: 'Horario' },
		{ titulo: '', texto: 'Otra.' },
	]);
	assert.equal(a.enBreve({ notas, tamano: 124_000_000 }), '2 novedades. 118 MB');
});

test('calcula lo que falta sin prometer de más', () => {
	assert.equal(a.loQueFalta(1_000, 50), '');
	assert.equal(a.loQueFalta(10_000, 1), '');
	assert.equal(a.loQueFalta(60_000, 30), 'faltan cerca de 2 minutos');
	assert.equal(a.loQueFalta(60_000, 50), 'falta cerca de 1 minuto');
	assert.equal(a.loQueFalta(60_000, 90), 'falta menos de un minuto');
});

test('las versiones van de la más nueva a la más antigua, sin borradores ni pruebas', () => {
	const de = (tag_name: string, extra = {}) =>
		releaseBase({ tag_name, body: '', published_at: '2026-12-20T07:49:04Z', ...extra });
	const lista = a.leerVersiones([
		de('v1.2.0'),
		de('nightly', { prerelease: true }),
		de('v1.10.0'),
		de('v1.9.9'),
		de('v2.0.0', { draft: true }),
	]);
	assert.deepEqual(
		lista.map((v) => v.version),
		['1.10.0', '1.9.9', '1.2.0']
	);
	assert.equal(lista[0].fecha, '2026-12-20T07:49:04Z');
	assert.deepEqual(a.leerVersiones({ message: 'límite' }), []);
});

test('las notas de la versión abierta: 404 sin notas, pre-release ignorado, sin red se reintenta', async () => {
	const resp = (status: number, cuerpo: unknown) =>
		(async () => new Response(JSON.stringify(cuerpo), { status })) as typeof fetch;
	assert.equal(await a.consultarNotas('1.0.9', resp(200, releaseBase({ body: 'Hola' }))), 'Hola');
	assert.equal(await a.consultarNotas('1.0.9', resp(404, {})), '');
	assert.equal(await a.consultarNotas('1.0.9', resp(200, releaseBase({ prerelease: true }))), '');
	assert.equal(await a.consultarNotas('1.0.9', resp(500, {})), null);
	const sinRed = (async () => {
		throw new Error('sin red');
	}) as typeof fetch;
	assert.equal(await a.consultarNotas('1.0.9', sinRed), null);
});
