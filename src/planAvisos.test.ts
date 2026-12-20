import assert from 'node:assert/strict';
import test from 'node:test';
import { type Clase } from './miupc.ts';
import { planAvisos } from './planAvisos.ts';

const clase = (fecha: string, inicio: string, mas: Partial<Clase> = {}): Clase => ({
	fecha,
	inicio,
	fin: '23:00',
	curso: 'Física I',
	aula: 'A-304',
	edificio: 'PABELLÓN A',
	campus: 'Monterrico',
	modalidad: null,
	...mas,
});
const ahora = new Date(2026, 9, 15, 9, 35);
const si = { clases: true, entregas: true, pagos: true };
const corto = (x: ReturnType<typeof planAvisos>) =>
	x.map((v) => [
		v.titulo,
		v.texto,
		`${v.fecha.getDate()} ${v.fecha.getHours()}:${String(v.fecha.getMinutes()).padStart(2, '0')}`,
	]);

test('avisa 20 minutos antes de cada clase, sin las pasadas ni los feriados', () => {
	const horario = {
		clases: [
			clase('2026-10-15', '09:50'),
			clase('2026-10-15', '10:00'),
			clase('2026-10-16', '00:10', { curso: 'Ética', aula: null, edificio: null }),
			clase('2026-10-17', '10:00'),
			clase('2026-10-17', '12:00', { examen: 'Práctica 3' }),
		],
		feriados: { '2026-10-17': 'Feriado' },
	};
	assert.deepEqual(corto(planAvisos({ horario }, si, ahora)), [
		['Física I', 'Empieza a las 10:00. Aula A-304, pabellón A', '15 9:40'],
		['Ética', 'Empieza a las 00:10. Virtual', '15 23:50'],
		['Práctica 3 de Física I', 'Empieza a las 12:00. Aula A-304, pabellón A', '17 11:40'],
	]);
});

test('avisa las entregas la víspera y tres horas antes, y los pagos sin el monto', () => {
	const vence = new Date(2026, 9, 17, 23, 59).toISOString();
	const madrugada = new Date(2026, 9, 18, 8, 0).toISOString();
	const entregas = [
		{ nombre: 'Caso 1', curso: 'Física I', idCurso: null, vence },
		{ nombre: 'Foro', curso: null, idCurso: null, vence: madrugada },
	];
	const pagos = [{ nombre: 'Cuota 3', vence: '2026-10-20', monto: 'S/ 1,250.00' } as never];
	assert.deepEqual(corto(planAvisos({ entregas, pagos }, si, ahora)), [
		['Caso 1', 'Vence mañana a las 23:59. Física I', '16 18:00'],
		['Cuota 3', 'Vence en 3 días. Míralo en Servicios', '17 10:00'],
		['Foro', 'Vence mañana a las 08:00', '17 18:00'],
		['Caso 1', 'Vence hoy a las 23:59. Física I', '17 20:59'],
		['Cuota 3', 'Vence hoy. Míralo en Servicios', '20 10:00'],
	]);
	const no = { clases: false, entregas: false, pagos: false };
	assert.deepEqual(planAvisos({ entregas, pagos }, no, ahora), []);
});

test('programa los 60 más cercanos y no repite identificadores', () => {
	const clases = Array.from({ length: 80 }, (_, i) =>
		clase(`2026-11-${String(1 + (i % 28)).padStart(2, '0')}`, `${10 + Math.floor(i / 28)}:00`)
	);
	const plan = planAvisos({ horario: { clases, feriados: {} } }, si, ahora);
	assert.equal(plan.length, 60);
	assert.equal(new Set(plan.map((x) => x.id)).size, 60);
});
