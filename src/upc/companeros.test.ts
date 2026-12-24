import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aCompaneros, conCorreos, leerCompaneros } from './companeros.ts';

const persona = (n: number, mas: object = {}) => ({
	apellidoPaterno: `ROJAS ${n}`,
	nombre: 'ANA',
	codigoAlumno: `20261A${100 + n}`,
	email: null,
	...mas,
});

test('compañeros: por apellido, sin uno mismo y sin repetir', () => {
	const lista = aCompaneros(
		[
			{ apellidoPaterno: 'SOTO', nombre: 'LUIS', codigoAlumno: 'U20261A234', email: null },
			{ apellidoPaterno: 'DÍAZ', nombre: 'ANA', email: 'u20261b001@upc.edu.pe' },
			{ apellidoPaterno: 'DÍAZ', nombre: 'ANA', email: 'u20261b001@upc.edu.pe' },
			{ apellidoPaterno: 'RUIZ', nombre: 'EVA', email: 'e202600009@upc.edu.pe' },
			{ apellidoPaterno: 'YO', nombre: 'MISMO', codigoAlumno: '202600000' },
			{ apellidoPaterno: 'Código', nombre: 'Sin', codigoAlumno: null, email: '' },
			{ apellidoPaterno: null, nombre: null },
		],
		'U202600000'
	);
	assert.deepEqual(lista, [
		{ nombre: 'Código, Sin', codigo: null, correo: null },
		{ nombre: 'Díaz, Ana', codigo: 'U20261B001', correo: 'u20261b001@upc.edu.pe' },
		{ nombre: 'Ruiz, Eva', codigo: 'E202600009', correo: 'e202600009@upc.edu.pe' },
		{ nombre: 'Soto, Luis', codigo: 'U20261A234', correo: 'u20261a234@upc.edu.pe' },
	]);
});

test('compañeros: junta todas las páginas del curso', async (t) => {
	const pedidas: (string | null)[] = [];
	t.mock.method(globalThis, 'fetch', async (url: string) => {
		const u = new URL(url);
		if (u.hostname === 'estudiante.upc.edu.pe') return new Response('apiKey:"publica"');
		assert.equal(u.pathname, '/Cursos/v1/ListaDeAlumnosPorCurso');
		assert.equal(u.searchParams.get('CodPeriodo'), '202620');
		assert.equal(u.searchParams.get('Seccion'), '123');
		const n = Number(u.searchParams.get('Page'));
		pedidas.push(u.searchParams.get('Page'));
		const todas = [1, 2, 3, 4, 5].map((x) => persona(x));
		return Response.json({ flag: true, count: 5, data: todas.slice((n - 1) * 2, n * 2) });
	});
	const lista = await leerCompaneros(
		{ token: 't', vence: Date.now() + 60_000, codigo: 'U202600000' },
		{ codLineaNegocio: 'U', codModalidadEstActual: 'FC', codNivel: 'UG' },
		{ codigo: 'X1', seccion: '123', grupo: null, periodo: '202620' }
	);
	assert.deepEqual(pedidas, ['1', '2', '3']);
	assert.equal(lista.length, 5);
});

test('compañeros guardados: devuelven el correo ya hallado sin adivinar entre dos que se llaman igual', () => {
	const c = (nombre: string, correo: string | null = null, codigo: string | null = null) => ({
		nombre,
		correo,
		codigo,
	});
	const antes = [
		c('Rojas, Ana', 'a@upc.edu.pe', 'U20261A234'),
		c('Soto, Luis', 'l@upc.edu.pe'),
		c('Ruiz, Eva', 'viejo@upc.edu.pe'),
	];
	const leidos = [
		c('Ana Rojas'),
		c('Soto, Luis'),
		c('Soto, Luis'),
		c('Ruiz, Eva', 'nuevo@upc.edu.pe'),
		c('Paz, Iris'),
	];
	assert.deepEqual(
		conCorreos(leidos, antes).map((x) => [x.correo, x.codigo]),
		[
			['a@upc.edu.pe', 'U20261A234'],
			[null, null],
			[null, null],
			['nuevo@upc.edu.pe', null],
			[null, null],
		]
	);
});
