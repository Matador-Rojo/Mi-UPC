// Ejecutar con: npm test. Todos los datos son inventados.
import assert from 'node:assert/strict';
import test from 'node:test';
import { aCompaneros } from './companeros.ts';
import {
	aContenido,
	aCursos,
	claseDeArchivo,
	esArchivoDelAula,
	esDelAula,
	esMiAula,
	leerCurso,
	leerMensajeAula,
	LEER_CURSOS,
} from './blackboard.ts';

test('Blackboard acepta el formato de sus mensajes y descarta mensajes incompletos', () => {
	const archivo = {
		url: 'https://aulavirtual.upc.edu.pe/bbcswebdav/apuntes.pdf',
		nombre: 'Apuntes.pdf',
		mime: 'application/pdf',
	};
	const mensajes = [
		{ archivo },
		{ enlace: 'https://example.org/material' },
		{ estado: 401 },
		{ yo: { name: {} }, datos: true },
		{ yo: { name: {} }, datos: { cursos: [], ciclos: [] } },
	];
	for (const mensaje of mensajes) {
		assert.deepEqual(leerMensajeAula(JSON.stringify(mensaje)), mensaje);
	}
	for (const texto of ['{', 'null', '[]', '{"archivo":null}', '{"estado":"401"}', '{"yo":{}}']) {
		assert.equal(leerMensajeAula(texto), null);
	}
});

const AHORA = Date.parse('2026-12-12T12:00:00Z');
const ciclo = (id: string, name: string, start: string, end: string) => ({
	id,
	name,
	availability: { duration: { type: 'DateRange', start, end } },
});
const curso = (n: number, name: string, courseId: string, termId?: string, extra = {}) => ({
	courseId: `_${n}_1`,
	course: { id: `_${n}_1`, courseId, name, termId, availability: { available: 'Yes' } },
	availability: { available: 'Yes' },
	...extra,
});
const ciclos = [
	ciclo('_9_1', '202620-AC', '2026-08-14T05:00:00Z', '2027-01-20T04:59:59Z'),
	ciclo('_8_1', '202610-AC', '2026-03-01T05:00:00Z', '2026-08-01T04:59:59Z'),
];

/** Corre el texto que se inyecta en la página, con respuestas falsas. */
async function correr(responder: (ruta: string) => unknown, guion = LEER_CURSOS) {
	return new Promise<any>((listo) => {
		const window = { ReactNativeWebView: { postMessage: (x: string) => listo(JSON.parse(x)) } };
		const fetch = async (ruta: string) => {
			const r = responder(ruta);
			if (r === null) throw new Error('sin red');
			return typeof r === 'number'
				? { ok: false, status: r }
				: { ok: true, status: 200, json: async () => r };
		};
		new Function('window', 'fetch', guion)(window, fetch);
	});
}

test('los cursos se agrupan por ciclo y se descartan los que no se pueden abrir', () => {
	const r = aCursos(
		{
			ciclos,
			cursos: [
				curso(1, 'Curso Viejo - Virtual', 'AA01-2610-3247', '_8_1'),
				curso(2, 'Zoología - Presencial', 'AA02-2620-9150', '_9_1'),
				curso(3, 'Álgebra', 'AA03-2620-11', '_9_1'),
				curso(4, 'COMUNIDAD DE PRUEBA', 'TAAA04-2610'),
				curso(5, 'Cerrado', 'AA05-2620-1', '_9_1', { availability: { available: 'No' } }),
				{ course: { id: '../otra', name: 'Id raro' } },
			],
		},
		AHORA
	);
	assert.deepEqual(r, [
		{ id: '_3_1', nombre: 'Álgebra', detalle: 'Sección 11', grupo: 'Este ciclo' },
		{
			id: '_2_1',
			nombre: 'Zoología',
			detalle: 'Presencial · Sección 9150',
			grupo: 'Este ciclo',
		},
		{
			id: '_1_1',
			nombre: 'Curso Viejo',
			detalle: 'Virtual · Sección 3247 · 2026-10',
			grupo: 'Anteriores',
		},
		{ id: '_4_1', nombre: 'COMUNIDAD DE PRUEBA', detalle: '', grupo: 'Otros' },
	]);
});

test('solo se acepta el aula del alumno que entró a la app', () => {
	const alumno = { codUsuario: 'U20991A234', codAlumno: '20991A234' };
	assert.ok(esMiAula({ contact: { email: 'u20991a234@upc.edu.pe' } }, alumno));
	assert.ok(esMiAula({ name: { other: 'UG_AC_20991A234' } }, alumno));
	assert.ok(
		!esMiAula(
			{ contact: { email: 'u20991a235@upc.edu.pe' }, name: { other: 'UG_AC_20991A235' } },
			alumno
		)
	);
	assert.ok(!esMiAula(null, alumno));
});

test('se acepta el mensaje del aula como lo firma Android o iPhone, y ninguno ajeno', () => {
	assert.ok(esDelAula('https://aulavirtual.upc.edu.pe'));
	assert.ok(esDelAula('https://aulavirtual.upc.edu.pe/learn/api/public/v1/system/version'));
	assert.ok(!esDelAula('https://aulavirtual.upc.edu.pe.otro.com'));
	assert.ok(!esDelAula('https://login.microsoftonline.com'));
	assert.ok(esArchivoDelAula('https://x.blackboard.com/archivo.pdf'));
	assert.ok(!esArchivoDelAula('https://evil.com\\.blackboard.com/archivo.pdf'));
});

test('la lectura recorre todas las páginas y solo entrega lo necesario', async () => {
	const r = await correr((ruta) => {
		if (ruta.endsWith('/users/me'))
			return {
				id: '_7_1',
				contact: { email: 'x' },
				name: { given: 'Ana', other: 'UG_AC_1' },
				uuid: 'secreto',
			};
		if (ruta.includes('/terms/')) return ciclos[0];
		if (ruta.includes('offset')) return { results: [curso(2, 'B', 'B', '_9_1')] };
		return {
			results: [curso(1, 'A', 'A', '_9_1')],
			paging: { nextPage: '/learn/api/public/v1/users/_7_1/courses?offset=100' },
		};
	});
	assert.deepEqual(
		r.datos.cursos.map((c: any) => c.course.name),
		['A', 'B']
	);
	assert.equal(r.datos.ciclos.length, 1);
	assert.deepEqual(r.yo, { contact: { email: 'x' }, name: { other: 'UG_AC_1' } });
});

test('una falla se informa con su código y un corte breve se reintenta', async () => {
	assert.deepEqual(await correr(() => 401), { estado: 401 });
	let veces = 0;
	const r = await correr((ruta) =>
		veces++ === 0 ? null : ruta.endsWith('/users/me') ? { id: '_7_1' } : { results: [] }
	);
	assert.deepEqual(r.datos.cursos, []);
	assert.deepEqual(await correr(() => null), { estado: 0 });
});

const pieza = (
	n: number,
	padre: number,
	clase: string,
	title: string,
	extra: any = {},
	position = n
) => ({
	id: `_${n}_1`,
	parentId: `_${padre}_1`,
	title,
	position,
	contentHandler: { id: `resource/x-bb-${clase}`, ...extra },
});

test('el contenido se ordena en carpetas, páginas, archivos, enlaces y evaluaciones', () => {
	const r = aContenido({
		columnas: [
			{
				contentId: '_6_1',
				grading: { due: '2026-12-11T02:00:00.000Z' },
				score: { possible: 20 },
			},
			{ score: { possible: 5 } },
		],
		elementos: [
			pieza(9, 1, 'bltiplacement-X', 'Tutor', {}, 5),
			pieza(2, 1, 'lesson', 'Unidad 1', {}, 1),
			pieza(3, 2, 'folder', 'Semana 1'),
			pieza(4, 3, 'document', 'ultraDocumentBody'),
			pieza(5, 2, 'file', 'Diapositivas', {
				file: { fileName: 'a.pdf', mimeType: 'application/pdf' },
			}),
			pieza(10, 2, 'document', 'ultraDocumentBody'),
			pieza(6, 1, 'asmt-test-link', 'Examen', {}, 0),
			pieza(7, 1, 'externallink', 'Video', { url: 'https://www.youtube.com/watch?v=1' }, 3),
			pieza(8, 1, 'externallink', 'Raro', { url: 'javascript:alert(1)' }, 4),
			{ ...pieza(11, 1, 'file', 'Id raro'), id: '../otro' },
		],
	});
	assert.deepEqual(
		r.map((x) => [x.tipo, x.titulo]),
		[
			['evaluacion', 'Examen'],
			['carpeta', 'Unidad 1'],
			['enlace', 'Video'],
			['herramienta', 'Raro'],
			['herramienta', 'Tutor'],
		]
	);
	assert.deepEqual(
		[r[0].vence, r[0].puntos, r[2].detalle, r[3].url],
		['2026-12-11T02:00:00.000Z', 20, 'youtube.com', undefined]
	);
	assert.deepEqual(
		r[1].hijos!.map((x) => [x.tipo, x.titulo, x.detalle, x.partes]),
		[
			['pagina', 'Semana 1', undefined, ['_4_1']],
			['archivo', 'Diapositivas', 'PDF', undefined],
			['pagina', 'Unidad 1', undefined, ['_10_1']],
		]
	);
});

test('el curso se muestra aunque Blackboard no entregue las fechas', async () => {
	const r = await correr(
		(ruta) =>
			ruta.endsWith('/users/me')
				? { id: '_7_1' }
				: ruta.includes('gradebook')
					? 403
					: { results: [pieza(2, 1, 'file', 'A')] },
		leerCurso('_5_1')
	);
	assert.equal(r.datos.elementos.length, 1);
	assert.deepEqual(r.datos.columnas, []);
});

test('los archivos se reconocen por su tipo o su nombre, y solo se abren los del aula', () => {
	assert.deepEqual(
		[
			claseDeArchivo('a.PPTX'),
			claseDeArchivo('x', 'video/mp4'),
			claseDeArchivo('b.ipynb', 'application/octet-stream'),
			claseDeArchivo(),
		],
		['PowerPoint', 'Video', 'IPYNB', 'Archivo']
	);
	assert.ok(esArchivoDelAula('https://alt-1.blackboard.com/bbcswebdav/x'));
	assert.ok(!esArchivoDelAula('https://blackboard.com.otro.com/x'));
	assert.ok(!esArchivoDelAula('https://otro.com/?a=.blackboard.com'));
	assert.ok(!esArchivoDelAula('https://blackboard.com@otro.com/'));
});

test('compañeros: solo alumnos, por apellido y sin uno mismo', () => {
	const persona = (rol: string, user: object) => ({ courseRoleId: rol, user });
	const lista = aCompaneros(
		{
			personas: [
				persona('Instructor', { name: { given: 'EVA', family: 'PAZ' } }),
				persona('Student', {
					userName: 'U20261A234',
					name: { given: 'LUIS', family: 'SOTO' },
				}),
				persona('Student', {
					userName: 'x',
					name: { given: 'ANA', family: 'DÍAZ', other: 'UPC_20261b001' },
				}),
				persona('Student', { userName: 'u202600000', name: { given: 'YO', family: 'A' } }),
				persona('Student', { name: { given: 'Sin', family: 'Código' } }),
			],
		},
		'U202600000'
	);
	assert.deepEqual(lista, [
		{ nombre: 'Código, Sin', codigo: null, correo: null },
		{ nombre: 'Díaz, Ana', codigo: 'U20261B001', correo: 'u20261b001@upc.edu.pe' },
		{ nombre: 'Soto, Luis', codigo: 'U20261A234', correo: 'u20261a234@upc.edu.pe' },
	]);
	assert.deepEqual(aCompaneros(null, ''), []);
});
