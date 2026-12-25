// Ejecutar con: npm test. Todos los datos son inventados.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import * as m from './miupc.ts';
import {
	ENTRAR_EN_FOTOS,
	esMensajeDeFotos,
	esUrlFotoS3,
	fotoValidada,
	guionFotos,
	limpiarEvento,
	normalizarFotoDataUrl,
	PAGINA_ACCESO_FOTOS,
	PAGINA_FOTOS,
	PORTAL_FOTOS,
} from './portalFotos.ts';

const jwt = (c: object) => `x.${Buffer.from(JSON.stringify(c)).toString('base64url')}.x`;
const identidad = {
	nonce: 'n',
	aud: '96437ad2-7878-4bf1-9418-3ddad181b672',
	iss: 'https://login.microsoftonline.com/0e0cb060-09ad-49f5-a005-68b9b49aa1f6/v2.0',
	tid: '0e0cb060-09ad-49f5-a005-68b9b49aa1f6',
	exp: Date.now() / 1000 + 600,
	preferred_username: 'u20991a234@upc.edu.pe',
	name: 'Niña Peña',
};
const perfil = {
	codUsuario: 'u20991a234',
	codAlumno: '20991A234',
	idBanner: 'N00000001',
	nombresImag: 'ANA LUZ MARIA',
	apePatImag: 'PRUEBA',
	desPrograma: 'CARRERA',
	desCampus: 'San Miguel',
	desCiclo: 'Cuarto ciclo',
	desEstadoAlumno: 'Activo',
	documenIdentida: '00000000',
};

test('PKCE coincide con el ejemplo del RFC 7636', () => {
	const reto = createHash('sha256')
		.update('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')
		.digest('base64');
	assert.equal(m.base64Url(reto), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
});

test('el acceso silencioso no pide nada al usuario', () => {
	const o = { reto: 'r', estado: 'e', nonce: 'n', codigo: 'U20991A234' };
	assert.equal(
		new URL(m.urlAcceso({ ...o, silencioso: true })).searchParams.get('prompt'),
		'none'
	);
	assert.equal(
		new URL(m.urlAcceso({ ...o, silencioso: false })).searchParams.get('prompt'),
		null
	);
});

test('después de cerrar sesión recuerda el correo pero exige la contraseña', () => {
	const p = new URL(
		m.urlAcceso({
			reto: 'r',
			estado: 'e',
			nonce: 'n',
			codigo: 'U20991A234',
			silencioso: false,
			pedirClave: true,
		})
	).searchParams;
	assert.equal(p.get('prompt'), 'login');
	assert.equal(p.get('login_hint'), 'u20991a234@upc.edu.pe');
});

test('el retorno exige el mismo estado y distingue sesión vencida de fallo', () => {
	assert.deepEqual(m.leerRetorno(`${m.REDIRECCION}#code=abc&state=e`, 'e'), { code: 'abc' });
	assert.deepEqual(m.leerRetorno(`${m.REDIRECCION}#code=abc&state=otro`, 'e'), {
		error: 'fallo',
	});
	assert.deepEqual(m.leerRetorno(`${m.REDIRECCION}#error=login_required&state=e`, 'e'), {
		error: 'interaccion',
	});
	assert.deepEqual(m.leerRetorno(`${m.REDIRECCION}#error=server_error&state=e`, 'e'), {
		error: 'fallo',
	});
});

test('la identidad solo acepta a un estudiante UPC de este inicio de sesión', () => {
	assert.equal(m.leerIdentidad(jwt(identidad), 'n'), 'U20991A234');
	for (const cambio of [
		{ nonce: 'z' },
		{ aud: 'z' },
		{ iss: undefined },
		{ iss: 'https://otro.example/v2.0' },
		{ iss: `${identidad.iss}/` },
		{ tid: 'z' },
		{ exp: 1 },
		{ exp: String(identidad.exp) },
		{ nbf: Date.now() / 1000 + 120 },
		{ preferred_username: 'u20991a234@otra.pe' },
	]) {
		assert.throws(() => m.leerIdentidad(jwt({ ...identidad, ...cambio }), 'n'), m.ErrorSesion);
	}
	assert.throws(() => m.leerIdentidad('basura', 'n'), m.ErrorSesion);
});

test('el alumno guarda solo lo necesario', () => {
	const a = m.aAlumno(perfil);
	assert.equal(a.nombre, 'ANA LUZ PRUEBA');
	assert.ok(!JSON.stringify(a).includes('00000000'));
	assert.throws(() => m.aAlumno({ ...perfil, idBanner: '' }), m.ErrorUpc);
});

test('el TIU protege cada apellido e inicial por separado', () => {
	assert.equal(m.nombreTiu(m.aAlumno(perfil)), 'ANA LUZ P***');
	assert.equal(
		m.nombreTiu(m.aAlumno({ ...perfil, apePatImag: 'PEREZ GOMEZ' })),
		'ANA LUZ P*** G***'
	);
	assert.equal(
		m.nombreTiu(m.aAlumno({ ...perfil, apePatImag: 'ÑÁÑEZ DE LA CRUZ' })),
		'ANA LUZ Ñ*** D*** L*** C***'
	);
	assert.equal(m.nombreTiu({ nombre: 'ANA LUZ PRUEBA' }), 'ANA L*** P***');
});

test('Fotos UPC lee la última aprobada de la cuenta correcta', async () => {
	const cuenta = perfil.codUsuario.toUpperCase();
	const jpeg = 'data:image/jpeg;base64,/9j/2Q==';
	const imagen = (seccion: string, fecha: string, archivo: string) => ({
		currentSrc: 'https://ue1-s3-upc-webfotosbe-prod.s3.amazonaws.com/' + archivo + '.jpg',
		parentElement: {
			parentElement: {
				textContent: fecha,
				parentElement: { previousElementSibling: { textContent: seccion } },
			},
		},
	});
	const imagenes = [
		imagen('Aprobadas', '01/12/2025', 'antigua'),
		imagen('Denegadas', '18/12/2025', 'denegada'),
		imagen('Aprobadas', '09/12/2025', 'actual'),
	];

	const probar = (codigo: string) =>
		new Promise<{ estado: string; cuenta?: string; url?: string }>((resolver) => {
			runInNewContext(guionFotos(cuenta), {
				URL,
				location: new URL(PAGINA_FOTOS),
				document: {
					images: imagenes,
					querySelectorAll: () => [{ textContent: codigo + ' (Cuenta de prueba)' }],
				},
				window: {
					ReactNativeWebView: { postMessage: (raw: string) => resolver(JSON.parse(raw)) },
				},
				MutationObserver: class {
					observe() {}
					disconnect() {}
				},
				setTimeout: () => {},
			});
		});
	assert.equal((await probar('U000000000')).estado, 'otraCuenta');
	const ok = await probar(cuenta);
	assert.equal(ok.estado, 'descargar');
	assert.equal(ok.cuenta, cuenta);
	assert.equal(
		esUrlFotoS3(ok.url),
		'https://ue1-s3-upc-webfotosbe-prod.s3.amazonaws.com/actual.jpg'
	);
	assert.equal(fotoValidada({ cuenta, foto: jpeg }, cuenta), jpeg);
	assert.equal(fotoValidada({ cuenta: 'U000000000', foto: jpeg }, cuenta), null);

	// Cuando la cabecera ya muestra solo el nombre, valida contra la cuenta MSAL en localStorage.
	const probarLocal = (correo: string) =>
		new Promise<{ estado: string; cuenta?: string; url?: string }>((resolver) => {
			const datos = new Map([
				[
					'msal.cuenta',
					JSON.stringify({
						homeAccountId: 'h.t',
						environment: 'login.microsoftonline.com',
						username: correo,
					}),
				],
			]);
			runInNewContext(guionFotos(cuenta), {
				URL,
				location: new URL(PAGINA_FOTOS),
				localStorage: {
					length: datos.size,
					key: (i: number) => [...datos.keys()][i] ?? null,
					getItem: (k: string) => datos.get(k) ?? null,
				},
				document: {
					images: imagenes,
					querySelectorAll: () => [{ textContent: 'ANA LUZ' }],
				},
				window: {
					ReactNativeWebView: { postMessage: (raw: string) => resolver(JSON.parse(raw)) },
				},
				MutationObserver: class {
					observe() {}
					disconnect() {}
				},
				setTimeout: () => {},
			});
		});
	assert.equal((await probarLocal('u000000000@upc.edu.pe')).estado, 'otraCuenta');
	const respaldo = await probarLocal(cuenta.toLowerCase() + '@upc.edu.pe');
	assert.equal(respaldo.estado, 'descargar');
	assert.equal(respaldo.cuenta, cuenta);
	assert.equal(
		esUrlFotoS3(respaldo.url),
		'https://ue1-s3-upc-webfotosbe-prod.s3.amazonaws.com/actual.jpg'
	);
});

test('Fotos UPC ignora el botón decorativo pointer-events:none y valida URL S3 y mensajes', () => {
	let clicsReal = 0;
	let clicsSombra = 0;
	const botonReal = {
		disabled: false,
		textContent: ' Ingresar ',
		getClientRects: () => [1],
		click: () => {
			clicsReal++;
		},
		pe: 'auto',
	};
	const botonSombra = {
		disabled: false,
		textContent: ' Ingresar ',
		getClientRects: () => [1],
		click: () => {
			clicsSombra++;
		},
		pe: 'none',
	};
	runInNewContext(ENTRAR_EN_FOTOS, {
		location: new URL(PAGINA_ACCESO_FOTOS),
		window: {},
		document: {
			querySelector: () => ({ textContent: 'ACTUALIZAR TIU' }),
			querySelectorAll: () => [botonReal, botonSombra],
		},
		getComputedStyle: (el: { pe: string }) => ({ pointerEvents: el.pe }),
		MutationObserver: class {
			observe() {}
			disconnect() {}
		},
		setInterval: () => 1,
		clearInterval: () => {},
	});
	assert.equal(clicsReal, 1);
	assert.equal(clicsSombra, 0);
	assert.ok(esUrlFotoS3('https://ue1-s3-upc-webfotosbe-prod.s3.amazonaws.com/foto.jpg'));
	assert.ok(
		esUrlFotoS3('https://ue1-s3-upc-webfotosbe-prod.s3.us-east-1.amazonaws.com/foto.PNG')
	);
	assert.ok(esUrlFotoS3('https://ue1-s3-upc-webfotosbe-prod.s3.amazonaws.com/foto.jpeg'));
	assert.equal(esUrlFotoS3('https://otro.example/foto.jpg'), null);
	assert.equal(esMensajeDeFotos(PORTAL_FOTOS, true), true);
	assert.equal(esMensajeDeFotos(PORTAL_FOTOS, false), false);
	assert.equal(esMensajeDeFotos(PAGINA_FOTOS, false), true);
	assert.equal(esMensajeDeFotos(PAGINA_ACCESO_FOTOS, true), false);
	assert.equal(esMensajeDeFotos('https://otro.example/actualizar-tiu', true), false);
	// Normaliza JPEG/PNG/WebP incluso si S3 devuelve application/octet-stream y rechaza datos inválidos.
	assert.equal(
		normalizarFotoDataUrl('data:application/octet-stream;base64,/9j/4AAQSkZJRgABAQ=='),
		'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ=='
	);
	assert.equal(
		normalizarFotoDataUrl('data:application/octet-stream;base64,iVBORw0KGgoAAAANSU=='),
		'data:image/png;base64,iVBORw0KGgoAAAANSU=='
	);
	assert.equal(normalizarFotoDataUrl('data:image/jpeg;base64,AAAA12345678901234'), null);
	// El registro de eventos redacta correos, códigos y tokens antes de guardar.
	const limpio = limpiarEvento(
		'fallo u20991a234@upc.edu.pe U20991A234 eyJhbGciOiJIUzI1NiJ9.abc https://s3/f.jpg?X-Amz-Sig=secret'
	);
	assert.ok(!limpio.includes('u20991a234'));
	assert.ok(!limpio.includes('U20991A234'));
	assert.ok(!limpio.includes('eyJ'));
	assert.ok(!limpio.includes('secret'));
});

test('el horario sale ordenado, con feriados y rangos semanales', () => {
	const c = (x: object) => ({
		titulo: 'Curso',
		horaInicio: '10:00',
		horaFin: '11:59',
		fechaInicio: '2026-12-10',
		fechaFin: '2026-12-10',
		...x,
	});
	const h = m.aHorario([
		{
			listaGeneral: [
				{ detalleHorario: [c({ horaInicio: '19:00' }), c({ horaInicio: '07:00' })] },
				{
					detalleHorario: [
						c({ fechaInicio: '2026-12-01T00:00:00', fechaFin: '2026-12-15T00:00:00' }),
					],
				},
			],
			feriados: { '08/12/2026': { descripcion: 'Inmaculada Concepción' } },
		},
	]);
	assert.deepEqual(
		h.clases.map((x) => `${x.fecha} ${x.inicio}`),
		[
			'2026-12-01 10:00',
			'2026-12-08 10:00',
			'2026-12-10 07:00',
			'2026-12-10 19:00',
			'2026-12-15 10:00',
		]
	);
	assert.equal(h.feriados['2026-12-08'], 'Inmaculada Concepción');
	assert.throws(() => m.aHorario({}), m.ErrorUpc);
});

test('una nota ausente no es cero', () => {
	const [p] = m.aHistorial([
		{
			descripcion_programa: 'Carrera',
			promedio_global_acumulado: 15.5,
			periodo_academico: [
				{
					periodo: '202610',
					cursos: [
						{
							codigo_curso: 'A',
							nombre_curso: 'Uno',
							total_creditos: 4,
							nota_final: '18.00',
						},
					],
					ponderado_actual: 18,
				},
				{
					periodo: '202620',
					cursos: [
						{
							codigo_curso: 'B',
							nombre_curso: 'Dos',
							total_creditos: 4,
							nota_final: null,
						},
					],
					ponderado_actual: null,
				},
			],
		},
	]);
	assert.deepEqual(
		p.periodos.map((x) => x.periodo),
		['202620', '202610']
	);
	assert.equal(m.notaFinal(p.periodos[0].cursos[0].nota), 'Sin publicar');
	assert.equal(m.notaFinal(p.periodos[1].cursos[0].nota), '18');
	assert.equal(m.notaFinal('0.00'), '0');
	// Las evaluaciones sí llevan sus dos decimales.
	assert.deepEqual(['15.00', '15.25', 'DPI'].map(m.nota), ['15.00', '15.25', 'DPI']);
});

test('distingue un promedio 0 de verdad, unos talleres y un ciclo sin cerrar', () => {
	const ciclo = (
		periodo: string,
		aprobados: number,
		cursos: [number, string | null, string][]
	) => ({
		periodo,
		ponderado_actual: 0,
		creditos_aprobados: aprobados,
		cursos: cursos.map(([total_creditos, nota_final, status], i) => ({
			codigo_curso: `C${i}`,
			total_creditos,
			nota_final,
			status,
		})),
	});
	const [p] = m.aHistorial([
		{
			periodo_academico: [
				ciclo('5', 0, [
					[4, '15.00', 'Aprobado'],
					[2, '18.00', 'Aprobado'],
				]),
				ciclo('4', 0, [
					[4, '15.00', 'Aprobado'],
					[2, null, 'Matriculado'],
				]),
				ciclo('3', 0, [[5, '0.00', 'Desaprobado']]),
				ciclo('2', 1, [[1, '18.0', 'Aprobado']]),
				ciclo('1', 0, []),
			],
		},
	]);
	assert.deepEqual(
		p.periodos.map((x) => [x.promedio, x.sinPublicar]),
		[
			[16, 'sin cerrar'],
			[null, undefined],
			[0, undefined],
			[null, 'no cuenta'],
			[null, undefined],
		]
	);
});

test('un corte breve no se ve como error, y un 401 pide renovar sin confundirse con falta de internet', async (t) => {
	const acceso = { token: 't', vence: Date.now() + 600_000, codigo: 'U20991A234' };
	const portal = () => new Response('apiKey:"clave-inventada"');
	const fecha = 'Sat, 19 Dec 2026 12:00:00 GMT';
	const datos = () => Response.json({ flag: true, data: [perfil] }, { headers: { date: fecha } });
	const corte = () => {
		throw new TypeError('Network request failed');
	};
	let guion: (() => Response)[] = [];
	t.mock.method(globalThis, 'fetch', async () => guion.shift()!());

	guion = [corte, portal, () => new Response('', { status: 503 }), datos];
	const primera = await m.leerPerfil(acceso);
	assert.equal(primera.perfil.codAlumno, perfil.codAlumno);
	assert.equal(primera.horaServidor, Date.parse(fecha));
	guion = [corte, corte];
	await assert.rejects(m.leerPerfil(acceso), m.ErrorUpc);
	guion = [() => new Response('', { status: 401 })];
	await assert.rejects(m.leerPerfil(acceso), m.ErrorSesion);
	guion = [portal, datos]; // Tras un 401 vuelve a leer la clave del portal.
	assert.equal((await m.leerPerfil(acceso)).perfil.codAlumno, perfil.codAlumno);
	assert.equal(guion.length, 0);
});

test('el TIU exige alumno activo y comprobación reciente', () => {
	const ahora = Date.now(),
		hora = 3_600_000;
	assert.equal(m.estadoTiu('Activo', ahora - 47 * hora, ahora), 'vigente');
	assert.equal(m.estadoTiu('Activo', ahora - 48 * hora, ahora), 'vencida');
	assert.equal(m.estadoTiu('Activo', ahora + hora, ahora), 'vencida');
	assert.equal(m.estadoTiu('Retirado', ahora, ahora), 'inactivo');
});

test('el TIU de Android conserva el plazo original al cambiar de referencia de tiempo', () => {
	const hora = 3_600_000;
	const horaExterna = Date.parse('2026-12-19T12:00:00Z');
	const comprobacion = { arranque: 4, transcurrido: 2 * hora, horaExterna };
	const mismoArranque = (edad: number) => ({
		arranque: 4,
		transcurrido: 2 * hora + edad,
		satelite: null,
	});
	const reiniciado = (satelite: number | null) => ({ arranque: 5, transcurrido: hora, satelite });
	const estado = (lectura: ReturnType<typeof reiniciado>) =>
		m.estadoTiuAndroid('Activo', comprobacion, lectura);

	assert.equal(estado(mismoArranque(48 * hora - 1)), 'vigente');
	assert.equal(estado(mismoArranque(48 * hora)), 'vencida');
	assert.equal(estado(reiniciado(horaExterna + 48 * hora - 1)), 'vigente');
	assert.equal(estado(reiniciado(horaExterna + 48 * hora)), 'vencida');
	assert.equal(estado(reiniciado(null)), 'sinReferencia');
	assert.equal(estado(reiniciado(horaExterna - 1)), 'sinReferencia');
	assert.equal(m.estadoTiuAndroid('Activo', undefined, reiniciado(horaExterna)), 'sinReferencia');
	assert.equal(m.estadoTiuAndroid('Retirado', comprobacion, null), 'inactivo');
});

test('fechas', () => {
	assert.equal(m.lunesDe('2026-12-13'), '2026-12-07');
	assert.equal(m.lunesDe('2026-12-07'), '2026-12-07');
	assert.equal(m.sumarDias('2026-12-31', 1), '2027-01-01');
	assert.equal(m.fechaLarga(m.deIso('2026-12-12')), 'Sábado, 12 Dic. 2026');
	for (const [idioma, fecha] of [
		['es-PE', 'Viernes, 18 Dic. 2026'],
		['es-US', 'Viernes, 18 Dic 2026'],
		['en-US', 'Friday, 18 Dec 2026'],
	])
		assert.equal(m.fechaTiu(m.deIso('2026-12-18'), idioma), fecha);
});

test('las páginas solo abren web cifrada, y el inicio de sesión solo páginas de Microsoft', () => {
	assert.equal(m.hostDe('https://Login.MicrosoftOnline.com/x'), 'login.microsoftonline.com');
	for (const engano of [
		'https://evil.com\\.microsoftonline.com/',
		'https://login.microsoftonline.com@evil.com/',
		'https://login.microsoftonline.com:8443/',
		'http://login.microsoftonline.com/',
	])
		assert.equal(m.hostDe(engano), '', engano);
	assert.ok(m.esPaginaDeAcceso('https://login.microsoftonline.com/x/oauth2/v2.0/authorize?a=1'));
	assert.ok(m.esPaginaDeAcceso('https://mysignins.microsoft.com/security-info'));
	assert.ok(m.esPaginaDeAcceso('about:blank'));
	assert.ok(!m.esPaginaDeAcceso('https://microsoftonline.com.evil.com/'));
	assert.ok(!m.esPaginaDeAcceso('https://evilmicrosoft.com/'));
	assert.ok(!m.esPaginaDeAcceso('https://estudiante.upc.edu.pe/otra'));
	for (const ok of ['https://a.b/', 'about:blank', 'data:text/html,x', 'blob:https://a.b/1'])
		assert.ok(m.esCargable(ok), ok);
	for (const no of [
		'intent://x#Intent;end',
		'tel:1',
		'market://details?id=x',
		'file:///sdcard',
		'javascript:1',
		'http://a.b/',
	])
		assert.ok(!m.esCargable(no), no);
});
