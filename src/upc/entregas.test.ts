import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aClasesIngles, aEntregas, plazo } from './entregas.ts';

test('entregas: ordena por fecha, quita la modalidad y descarta lo incompleto', () => {
	const lista = aEntregas({
		items: [
			{
				title: 'Trabajo final',
				calendarName: 'Física I - Virtual',
				calendarId: '_12_1',
				end: '2026-10-20T04:59:00Z',
			},
			{
				title: 'Control 2',
				calendarName: 'Cálculo II',
				calendarId: 'PERSONAL',
				end: '2026-10-18T04:59:00Z',
			},
			{ title: 'Sin fecha' },
		],
	});
	assert.deepEqual(
		lista.map((x) => [x.nombre, x.curso, x.idCurso]),
		[
			['Control 2', 'Cálculo II', null],
			['Trabajo final', 'Física I', '_12_1'],
		]
	);
	assert.deepEqual(aEntregas(null), []);
});

test('el plazo dice hoy, mañana o el día', () => {
	const ahora = new Date(2026, 9, 15, 10, 0);
	const en = (dia: number) => new Date(2026, 9, dia, 23, 59).toISOString();
	assert.equal(plazo(en(15), ahora), 'Hoy 23:59');
	assert.equal(plazo(en(16), ahora), 'Mañana 23:59');
	assert.equal(plazo(en(17), ahora), 'Sáb 17');
});

test('clases de inglés: salen del calendario del aula y no se mezclan con otros eventos', () => {
	const evento = (calendarName: string, location: string | null) => ({
		calendarName,
		location,
		start: new Date(2026, 10, 2, 9).toISOString(),
		end: new Date(2026, 10, 2, 11).toISOString(),
	});
	const clases = aClasesIngles({
		clases: [evento('IU003-2606-I999: INGLÉS 3', 'Class for Teams'), evento('Física I', null)],
	});
	assert.deepEqual(
		clases?.map((c) => [c.curso, c.fecha, c.inicio, c.fin, c.modalidad]),
		[['Inglés 3', '2026-11-02', '09:00', '11:00', 'Virtual']]
	);
	assert.equal(aClasesIngles({ clases: null }), null);
});
