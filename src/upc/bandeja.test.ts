import assert from 'node:assert/strict';
import test from 'node:test';
import { bandeja, pagosCerca, porDia } from './bandeja.ts';

const ahora = new Date(2026, 9, 15, 9, 50);
const clase = (fecha: string, inicio: string, curso: string) => ({
	fecha,
	inicio,
	fin: '23:00',
	curso,
	aula: 'A-304',
	edificio: 'PABELLÓN A',
	campus: 'Monterrico',
	modalidad: null,
});
const entrega = (nombre: string, dia: number, hora: number) => ({
	nombre,
	curso: 'Física I',
	idCurso: null,
	vence: new Date(2026, 9, dia, hora, 59).toISOString(),
});
const pago = (vence: string | null) => ({ nombre: 'Cuota 3', vence, monto: 'S/ 1', cuota: '3' });

test('acumula lo que ya apareció, lo más nuevo primero', () => {
	const todo = bandeja(
		{
			notas: [
				{
					titulo: 'Nueva nota en Cálculo II',
					texto: 'Práctica 2: 13',
					fecha: new Date(2026, 9, 14, 12).getTime(),
				},
			],
			pagos: [pago('2026-10-20'), pago('2026-11-20'), pago(null)],
			upc: [{ titulo: 'Biblioteca', texto: null, url: null }],
			// Vence hoy, vence pasado mañana (todavía no toca) y ya venció.
			entregas: [entrega('Informe', 15, 23), entrega('Caso', 17, 23), entrega('Foro', 15, 8)],
			horario: {
				clases: [
					clase('2026-10-14', '10:00', 'Ayer'),
					clase('2026-10-15', '10:00', 'Física I'),
					clase('2026-10-15', '13:00', 'Más tarde'),
				],
				feriados: {},
			},
		},
		ahora
	);
	assert.deepEqual(
		todo.map((a) => [a.tipo, a.titulo, a.texto]),
		[
			['clase', 'Física I', 'A las 10:00. Aula A-304, pabellón A'],
			['entrega', 'Informe', 'Vence hoy 23:59. Física I'],
			['nota', 'Nueva nota en Cálculo II', 'Práctica 2: 13'],
			['pago', 'Tu cuota vence en 5 días', 'Cuota 3, S/ 1'],
			['upc', 'Biblioteca', null],
		]
	);
	assert.deepEqual(
		porDia(todo, ahora).map((g) => [g.titulo, g.avisos.length]),
		[
			['Hoy', 1],
			['Ayer', 2],
			['Antes', 1],
			['De la UPC', 1],
		]
	);
});

test('un feriado no anuncia clases, y el aviso de un pago conserva su identificador', () => {
	const horario = {
		clases: [clase('2026-10-15', '10:00', 'Física I')],
		feriados: { '2026-10-15': 'Feriado' },
	};
	assert.deepEqual(bandeja({ horario }, ahora), []);
	const [hoy] = pagosCerca([pago('2026-10-20')], ahora),
		[despues] = pagosCerca([pago('2026-10-20')], new Date(2026, 9, 22));
	assert.equal(hoy.id, despues.id);
	assert.equal(hoy.titulo, 'Tu cuota vence en 5 días');
	assert.deepEqual([hoy.plazo, hoy.vencido], ['En 5 días', null]);
	assert.equal(despues.titulo, 'Tu cuota venció el 20 de octubre');
	assert.deepEqual([despues.plazo, despues.vencido], ['Vencido', 'desde el 20 de octubre']);
});

test('un pago que entra hoy no sale con una hora que todavía no llega', () => {
	const temprano = new Date(2026, 9, 15, 6, 30);
	const [a] = bandeja(
		{ pagos: [{ nombre: 'Cuota 3', vence: '2026-10-23', monto: 'S/ 1.00', cuota: '3' }] },
		temprano
	);
	assert.equal(a.tipo, 'pago');
	assert.ok(a.fecha! <= temprano);
});
