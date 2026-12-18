// Ejecutar con: npm test. Todos los datos son inventados.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as m from './miupc.ts';

const jwt = (c: object) => `x.${Buffer.from(JSON.stringify(c)).toString('base64url')}.x`;
const identidad = {
	nonce: 'n',
	aud: '96437ad2-7878-4bf1-9418-3ddad181b672',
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
		{ tid: 'z' },
		{ exp: 1 },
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
	assert.equal(m.nota(p.periodos[0].cursos[0].nota), 'Sin publicar');
	assert.equal(m.nota(p.periodos[1].cursos[0].nota), '18');
	assert.equal(m.nota('0.00'), '0');
});

test('un corte breve no se ve como error, y un 401 pide renovar sin confundirse con falta de internet', async (t) => {
	const acceso = { token: 't', vence: Date.now() + 600_000, codigo: 'U20991A234' };
	const portal = () => new Response('apiKey:"clave-inventada"');
	const datos = () => Response.json({ flag: true, data: [perfil] });
	const corte = () => {
		throw new TypeError('Network request failed');
	};
	let guion: (() => Response)[] = [];
	t.mock.method(globalThis, 'fetch', async () => guion.shift()!());

	guion = [corte, portal, () => new Response('', { status: 503 }), datos];
	assert.equal((await m.leerPerfil(acceso)).codAlumno, perfil.codAlumno);
	guion = [corte, corte];
	await assert.rejects(m.leerPerfil(acceso), m.ErrorUpc);
	guion = [() => new Response('', { status: 401 })];
	await assert.rejects(m.leerPerfil(acceso), m.ErrorSesion);
	guion = [portal, datos]; // Tras un 401 vuelve a leer la clave del portal.
	assert.equal((await m.leerPerfil(acceso)).codAlumno, perfil.codAlumno);
	assert.equal(guion.length, 0);
});

const alumnoTiu = m.aAlumno({ ...perfil, codNivel: 'UG' });
const accesoTiu = {
	uso: 'foto-tiu' as const,
	token: 'inventado',
	codigo: alumnoTiu.codUsuario,
	vence: Date.now() + 600_000,
};
const clienteApp = 'facff0ec-9a21-4414-b080-8a01accaebe8';
const principal = { codigo: alumnoTiu.codUsuario, oid: 'estudiante-prueba' };
const identidadTiu = {
	...identidad,
	aud: clienteApp,
	oid: principal.oid,
	iss: m.AUTORIDAD + '/v2.0',
};
const tokenTiu = { id_token: jwt(identidadTiu), access_token: 'inventado', expires_in: 600 };

test('el acceso del TIU usa el cliente móvil oficial con PKCE y retorno msauth://', () => {
	const u = new URL(m.urlAccesoApp({ reto: 'r', estado: 'e', nonce: 'n', codigo: 'U20991A234' }));
	assert.equal(u.origin + u.pathname, `${m.AUTORIDAD}/oauth2/v2.0/authorize`);
	assert.equal(u.searchParams.get('client_id'), clienteApp);
	assert.equal(u.searchParams.get('redirect_uri'), m.REDIRECCION_APP);
	assert.equal(u.searchParams.get('response_type'), 'code');
	assert.equal(u.searchParams.get('response_mode'), 'query');
	assert.equal(u.searchParams.get('scope'), 'openid profile user.read');
	assert.equal(u.searchParams.get('code_challenge'), 'r');
	assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
	assert.equal(u.searchParams.get('login_hint'), 'u20991a234@upc.edu.pe');
	assert.equal(u.searchParams.get('prompt'), null);
	const conCuenta = new URL(
		m.urlAccesoApp({ reto: 'r', estado: 'e', nonce: 'n', pedirCuenta: true })
	);
	assert.equal(conCuenta.searchParams.get('prompt'), 'select_account');
});

test('el retorno del TIU acepta msauth:// codificado o plano y valida estado y errores', () => {
	const plana = 'msauth://com.upc.superapp/7E4uXkPEFmLsLcVeguq5FQqjCk0=';
	assert.equal(m.esRetornoApp(`${m.REDIRECCION_APP}?code=abc&state=e`), true);
	assert.equal(m.esRetornoApp(`${plana}?code=abc&state=e`), true);
	assert.equal(
		m.esRetornoApp('msauth://otra.app/7E4uXkPEFmLsLcVeguq5FQqjCk0%3D?code=abc&state=e'),
		false
	);
	assert.deepEqual(m.leerRetornoApp(`${m.REDIRECCION_APP}?code=abc&state=e`, 'e'), {
		code: 'abc',
	});
	assert.deepEqual(m.leerRetornoApp(`${plana}?code=abc&state=e#ignorar`, 'e'), { code: 'abc' });
	assert.deepEqual(m.leerRetornoApp(`${m.REDIRECCION_APP}?code=abc&state=otro`, 'e'), {
		error: 'estado',
	});
	assert.deepEqual(m.leerRetornoApp(`${m.REDIRECCION_APP}?error=access_denied&state=e`, 'e'), {
		error: 'cancelado',
	});
	assert.deepEqual(
		m.leerRetornoApp(
			`${m.REDIRECCION_APP}?error=invalid_request&error_description=AADSTS50011%3A+bad&state=e`,
			'e'
		),
		{ error: 'fallo', detalle: 'AADSTS50011' }
	);
	assert.deepEqual(
		m.leerRetornoApp('https://estudiante.upc.edu.pe/auth/?code=abc&state=e', 'e'),
		{ error: 'fallo' }
	);
});

test('canjearCodigoApp intercambia el código sin Origin y valida cuenta e identidad', async (t) => {
	const ahora = Date.now();
	const red = t.mock.method(globalThis, 'fetch', async () => Response.json(tokenTiu));
	const acceso = await m.canjearCodigoApp('cod', 'verif', 'n', principal, ahora);
	assert.deepEqual(acceso, { ...accesoTiu, vence: ahora + 600_000 });
	const [url, opciones] = red.mock.calls[0].arguments as unknown as [string, RequestInit];
	assert.equal(url, `${m.AUTORIDAD}/oauth2/v2.0/token`);
	assert.equal(opciones.method, 'POST');
	assert.deepEqual(opciones.headers, { 'content-type': 'application/x-www-form-urlencoded' });
	const body = new URLSearchParams(String(opciones.body));
	assert.equal(body.get('client_id'), clienteApp);
	assert.equal(body.get('redirect_uri'), m.REDIRECCION_APP);
	assert.equal(body.get('grant_type'), 'authorization_code');
	assert.equal(body.get('code'), 'cod');
	assert.equal(body.get('code_verifier'), 'verif');
	assert.equal(body.get('scope'), 'openid profile user.read');
	// Si aún no hay oid en memoria (p. ej. datos en caché), sigue exigiendo el mismo código de alumno.
	const sinOid = await m.canjearCodigoApp(
		'cod',
		'verif',
		'n',
		{ codigo: principal.codigo },
		ahora
	);
	assert.equal(sinOid.codigo, principal.codigo);
});

test('canjearCodigoApp rechaza otra cuenta, otro cliente, oid distinto o respuestas inválidas', async (t) => {
	let respuesta: Response = Response.json(tokenTiu);
	t.mock.method(globalThis, 'fetch', async () => respuesta);
	for (const cambio of [
		{ oid: undefined },
		{ oid: 'otra-persona' },
		{ preferred_username: 'u20991a235@upc.edu.pe' },
		{ aud: identidad.aud },
		{ nonce: 'otro' },
		{ tid: 'otro' },
		{ iss: 'otro' },
		{ exp: 1 },
	]) {
		respuesta = Response.json({ ...tokenTiu, id_token: jwt({ ...identidadTiu, ...cambio }) });
		await assert.rejects(m.canjearCodigoApp('c', 'v', 'n', principal), m.ErrorSesion);
	}
	for (const cambio of [
		{ id_token: undefined },
		{ access_token: '' },
		{ expires_in: 0 },
		{ expires_in: 'no' },
	]) {
		respuesta = Response.json({ ...tokenTiu, ...cambio });
		await assert.rejects(m.canjearCodigoApp('c', 'v', 'n', principal), m.ErrorSesion);
	}
	respuesta = Response.json({ error: 'invalid_grant', error_codes: [70000] }, { status: 400 });
	await assert.rejects(
		m.canjearCodigoApp('c', 'v', 'n', principal),
		(e) => e instanceof m.ErrorSesion && e.message.includes('AADSTS70000')
	);
	respuesta = new Response('', { status: 503 });
	await assert.rejects(m.canjearCodigoApp('c', 'v', 'n', principal), m.ErrorUpc);
});

const fotoBase64 = readFileSync(new URL('../assets/sin-foto.jpg', import.meta.url)).toString(
	'base64'
);
const imagenTiu = `data:image/jpeg;base64,${fotoBase64}`;
function almacenDePrueba() {
	const fotos = new Map<string, string>();
	return {
		fotos,
		getItemSync: (k: string) => fotos.get(k) ?? null,
		setItemSync: (k: string, v: string) => fotos.set(k, v),
	};
}

test('TIU pide la foto del perfil autenticado una sola vez incluso si se vuelve a abrir durante la carga', async (t) => {
	const almacen = almacenDePrueba();
	const validar = t.mock.fn(async (uri: string) => assert.equal(uri, imagenTiu));
	const red = t.mock.method(globalThis, 'fetch', async (..._: unknown[]) =>
		Response.json({
			detalle: { foto: fotoBase64.slice(0, 76) + '\r\n' + fotoBase64.slice(76) },
		})
	);
	const abrir = () => m.leerFotoTiu(accesoTiu, alumnoTiu, almacen, validar);
	assert.deepEqual(await Promise.all([abrir(), abrir()]), [imagenTiu, imagenTiu]);
	assert.equal(almacen.getItemSync(m.claveFotoTiu(perfil.codUsuario)), imagenTiu);
	const [url, opciones] = red.mock.calls[0].arguments;
	assert.equal(
		url,
		'https://mibe.upc.edu.pe/upc-superapp-orq/data_alumno/v4/foto?codigoNivel=UG&codAlumno=20991A234'
	);
	assert.deepEqual((opciones as RequestInit).headers, {
		Authorization: 'Bearer inventado',
		ssoToken: 'inventado',
		'Content-Type': 'application/json',
		plataforma: 'app',
	});
	assert.equal(
		await m.leerFotoTiu({ ...accesoTiu, vence: 0 }, alumnoTiu, almacen, validar),
		imagenTiu
	);
	assert.equal(red.mock.callCount(), 1);
	assert.equal(validar.mock.callCount(), 1);
});

test('TIU no mezcla cuentas, fotos antiguas ni perfiles incompletos', async (t) => {
	const almacen = almacenDePrueba();
	almacen.setItemSync(m.claveFotoTiu('U20991A235'), imagenTiu);
	almacen.setItemSync('foto:' + accesoTiu.codigo, 'anterior');
	const red = t.mock.method(globalThis, 'fetch', async () => new Response(null));
	const validar = async () => {};
	const portal = { codigo: principal.codigo, token: 'portal', vence: accesoTiu.vence };
	// @ts-expect-error Comprueba que el filtro de tipo también se aplique al ejecutar JavaScript.
	await assert.rejects(m.leerFotoTiu(portal, alumnoTiu, almacen, validar), m.ErrorSesion);
	await assert.rejects(
		m.leerFotoTiu({ ...accesoTiu, codigo: 'U20991A235' }, alumnoTiu, almacen, validar),
		m.ErrorSesion
	);
	await assert.rejects(
		m.leerFotoTiu({ ...accesoTiu, vence: 0 }, alumnoTiu, almacen, validar),
		m.ErrorSesion
	);
	await assert.rejects(m.leerFotoTiu(accesoTiu, m.aAlumno(perfil), almacen, validar), m.ErrorUpc);
	assert.equal(red.mock.callCount(), 0);
});

test('un rechazo del servicio de foto no provoca reintentos, cambios de servidor ni cierre de sesión', async (t) => {
	const almacen = almacenDePrueba();
	let status = 401;
	const red = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status }));
	for (status of [401, 403, 500]) {
		await assert.rejects(
			m.leerFotoTiu(accesoTiu, alumnoTiu, almacen, async () => {}),
			(e) => e instanceof m.ErrorUpc && e.message.includes(String(status))
		);
	}
	assert.equal(red.mock.callCount(), 3);
	assert.equal(almacen.fotos.size, 0);
});

test('TIU solo guarda una imagen válida y permite volver a intentar tras un fallo', async (t) => {
	const almacen = almacenDePrueba();
	let foto: unknown;
	t.mock.method(globalThis, 'fetch', async () => Response.json({ detalle: { foto } }));
	for (foto of [
		undefined,
		null,
		'',
		'no es imagen',
		'a'.repeat(4_000_001),
		'<html>error</html>',
	]) {
		await assert.rejects(
			m.leerFotoTiu(accesoTiu, alumnoTiu, almacen, async () => {}),
			m.ErrorUpc
		);
	}
	foto = `data:image/jpg;base64,${fotoBase64}`;
	await assert.rejects(
		m.leerFotoTiu(accesoTiu, alumnoTiu, almacen, async () => {
			throw new Error('ilegible');
		}),
		m.ErrorUpc
	);
	assert.equal(almacen.fotos.size, 0);
	assert.equal(await m.leerFotoTiu(accesoTiu, alumnoTiu, almacen, async () => {}), imagenTiu);
});

test('el TIU exige alumno activo y comprobación reciente', () => {
	const ahora = Date.now(),
		hora = 3_600_000;
	assert.equal(m.estadoTiu('Activo', ahora - 47 * hora, ahora), 'vigente');
	assert.equal(m.estadoTiu('Activo', ahora - 48 * hora, ahora), 'vencida');
	assert.equal(m.estadoTiu('Activo', ahora + hora, ahora), 'vencida');
	assert.equal(m.estadoTiu('Retirado', ahora, ahora), 'inactivo');
});

test('fechas', () => {
	assert.equal(m.lunesDe('2026-12-13'), '2026-12-07');
	assert.equal(m.lunesDe('2026-12-07'), '2026-12-07');
	assert.equal(m.sumarDias('2026-12-31', 1), '2027-01-01');
	assert.equal(m.fechaLarga(m.deIso('2026-12-12')), 'Sábado, 12 Dic. 2026');
	assert.equal(m.fechaTiu(m.deIso('2026-12-18')), 'Viernes, 18 Dic 2026');
	assert.equal(m.fechaTiu(m.deIso('2026-09-05')), 'Sábado, 05 Sep 2026');
});

test('el TIU usa hora de 12 horas y solo la inicial del apellido', () => {
	assert.deepEqual(
		[0, 9, 12, 16].map((h) => m.horaTiu(new Date(2026, 11, 18, h, 5, 7))),
		['12:05:07', '09:05:07', '12:05:07', '04:05:07']
	);
	assert.equal(m.nombreTiu(m.aAlumno(perfil)), 'ANA LUZ P***');
	assert.equal(m.nombreTiu(m.aAlumno({ ...perfil, apePatImag: 'de la Cruz' })), 'ANA LUZ D***');
	assert.equal(
		m.nombreTiu(m.aAlumno({ ...perfil, apePatImag: 'P*** L***' })),
		'ANA LUZ P*** L***'
	);
	assert.equal(m.nombreTiu({ nombre: 'Ana Prueba' }), 'ANA PRUEBA');
});
