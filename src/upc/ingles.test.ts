import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	aClasesIngles,
	aCompanerosIngles,
	aInglesEnElAula,
	aNotasIngles,
	clasesDeParticipacion,
	inglesDeAhora,
	participaciones,
	periodosAntes,
} from './ingles.ts';

// Datos inventados con la forma que entregan WeTalk y el aula virtual.
const prueba = (codTipoPrueba: string, pesoPonderado: string, nota: string) => ({
	codTipoPrueba,
	numPrueba: '',
	desTipoPrueba: 'PRUEBA',
	pesoPonderado,
	nota,
});
const formula = ' 20%  (PA2) + 20%  (PA1) + 30%  (EA1) + 30%  (EB1) ';

test('inglés: notas en orden y con nombre; con el nivel cerrado, un 0 es un 0', () => {
	const { notas } = aNotasIngles({
		dscFormula: formula,
		notaFinal: '12',
		notas: [
			prueba('EB1', '30%', '15.5'),
			prueba('PA2', '20%', '0'),
			prueba('PA1', '20%', '17'),
			prueba('EA1', '30%', '16'),
		],
	});
	assert.deepEqual(
		notas?.map((n) => [n.sigla, n.nombre, n.peso, n.nota]),
		[
			['PA1', 'Participación 1', 20, '17'],
			['PA2', 'Participación 2', 20, '0'],
			['EA1', 'Evaluación parcial 1', 30, '16'],
			['EB1', 'Evaluación final 1', 30, '15.5'],
		]
	);
});

test('inglés: con el nivel abierto, lo que no se evaluó queda pendiente y completa el 100 %', () => {
	const { notas } = aNotasIngles({
		dscFormula: formula,
		notaFinal: '',
		notas: [prueba('PA1', '20%', '17'), prueba('PA2', '20%', '0.00')],
	});
	assert.deepEqual(
		notas?.map((n) => [n.sigla, n.peso, n.nota]),
		[
			['PA1', 20, '17'],
			['PA2', 20, null],
			['EA1', 30, null],
			['EB1', 30, null],
		]
	);
});

test('inglés: los periodos anteriores cruzan de año', () => {
	const antes = periodosAntes('202602');
	assert.deepEqual(antes.slice(0, 3), ['202601', '202506', '202505']);
	assert.equal(antes.length, 12);
});

test('inglés: el aula dice qué nivel llevas; sin ella, el último de WeTalk', () => {
	const [suyo] = [inglesDeAhora(undefined, [{ nombre: 'INGLÉS 3' }])!];
	assert.equal(inglesDeAhora(undefined, [{ nombre: 'Física I' }]), null);
	assert.equal(suyo.nombre, 'Inglés 3');
	assert.equal(inglesDeAhora({ ...suyo, codigo: 'IU003' }, [])?.codigo, 'IU003');
	assert.equal(
		inglesDeAhora({ ...suyo, codigo: 'IU003' }, [{ nombre: 'INGLÉS 4' }])?.nombre,
		'Inglés 4'
	);
});

test('inglés: asistencia por clase, la más reciente primero, y solo los docentes', () => {
	const { docentes, asistencia } = aInglesEnElAula({
		personas: [
			{
				courseRoleId: 'Instructor',
				user: { name: { given: 'ANA', family: 'ROJAS  MEDINA' } },
			},
		],
		reuniones: [
			{ id: 1, start: new Date(2026, 10, 2, 9).toISOString() },
			{ id: 2, start: new Date(2026, 10, 4, 9).toISOString() },
		],
		mias: [
			{ meetingId: '1', status: 'Late' },
			{ meetingId: '9', status: 'Present' },
			{ meetingId: '2', status: 'Absent' },
		],
	});
	assert.deepEqual(docentes, [{ nombre: 'Ana Rojas Medina', correo: null }]);
	assert.deepEqual(asistencia, [
		{ falto: true, fecha: '2026-11-04', hora: '09:00' },
		{ falto: false, fecha: '2026-11-02', hora: '09:00' },
		{ falto: false, fecha: null, hora: null },
	]);
	assert.equal(aInglesEnElAula({ mias: null }).asistencia, null);
	assert.deepEqual(aInglesEnElAula({ mias: [] }).asistencia, []);
});

test('inglés: compañeros sin los docentes ni el propio alumno; el correo solo si se sabe', () => {
	const persona = (given: string, courseRoleId: string, mas = {}) => ({
		courseRoleId,
		user: { name: { given, family: 'SOTO' }, ...mas },
	});
	assert.deepEqual(
		aCompanerosIngles(
			{
				personas: [
					persona('LUIS', 'Student'),
					persona('ANA', 'Student', { userName: 'u20261a234' }),
					persona('EVA', 'Student', { userName: 'e202600009' }),
					persona('YO', 'Student', { contact: { email: 'u202600001@upc.edu.pe' } }),
					persona('ROSA', 'Instructor'),
				],
			},
			'U202600001'
		),
		[
			{ nombre: 'Soto, Ana', codigo: 'U20261A234', correo: 'u20261a234@upc.edu.pe' },
			{ nombre: 'Soto, Eva', codigo: 'E202600009', correo: 'e202600009@upc.edu.pe' },
			{ nombre: 'Soto, Luis', codigo: null, correo: null },
		]
	);
});

test('inglés: PA2 aparece primero desde el primer día de su semana, y PA1 queda a su izquierda', () => {
	const { tramos } = aInglesEnElAula({
		// Empezó un miércoles: la semana 1 es la de ese lunes.
		clases: [new Date(2026, 10, 6, 9), new Date(2026, 10, 4, 9)].map((d) => ({
			start: d.toISOString(),
		})),
		columnas: ['PA W1 S2', 'PA W2 S1', 'PROM PA 1', 'PA W3 S1', 'PROM PA 2', 'EA 1'].map(
			(name) => ({ name })
		),
	});
	assert.deepEqual(tramos, [
		// Desde su primera clase; lo que el calendario no dice va hasta el domingo o desde el lunes.
		{
			sigla: 'PA1',
			semanas: [1, 2],
			hasta: '2026-11-15',
			clases: 2,
			dias: ['2026-11-06', '2026-11-15'],
		},
		{
			sigla: 'PA2',
			semanas: [3, 3],
			hasta: '2026-11-22',
			clases: 1,
			dias: ['2026-11-16', '2026-11-22'],
		},
	]);
	const curso = (pa1: string | null, conTramos = true) => ({
		...inglesDeAhora(undefined, [{ nombre: 'INGLÉS 3' }])!,
		tramos: conTramos ? tramos : undefined,
		notas: [
			{ nombre: 'Participación 1', sigla: 'PA1', peso: 20, nota: pa1 },
			{ nombre: 'Participación 2', sigla: 'PA2', peso: 20, nota: null },
		],
	});
	const vistas = (...x: Parameters<typeof participaciones>) =>
		participaciones(...x).map((p) => p.nota.sigla);
	// Domingo de la última semana de PA1, con o sin nota.
	assert.deepEqual(vistas(curso('17'), '2026-11-15'), ['PA1']);
	assert.deepEqual(vistas(curso(null), '2026-11-15'), ['PA1']);
	assert.deepEqual(vistas(curso(null), '2026-11-16'), ['PA1', 'PA2']);
	assert.deepEqual(vistas(curso('17'), '2026-12-30'), ['PA1', 'PA2']);
	// Sin las semanas del aula, manda la nota.
	assert.deepEqual(vistas(curso(null, false), '2026-12-30'), ['PA1']);
	assert.deepEqual(vistas(curso('17', false), '2026-11-10'), ['PA1', 'PA2']);
	assert.deepEqual(aInglesEnElAula({ columnas: [{ name: 'PROM PA 1' }] }).tramos, []);
});

test('inglés: cada sesión con su fecha; el 0 es falta, salvo que esté justificada', () => {
	const dia = (n: number) => new Date(2026, 10, n, 9).toISOString();
	const datos = {
		clases: [2, 4, 9, 11].map((n) => ({ start: dia(n) })),
		columnas: [
			{ name: 'PA W1 S1', nota: 18 },
			{ name: 'PA W1 S2', nota: 0 },
			{ name: 'PROM PA 1' },
			{ name: 'PA W2 S1', nota: 0 },
			{ name: 'PA W2 S2', nota: null },
			{ name: 'PROM PA 2' },
		],
		reuniones: [
			{ id: 1, start: dia(2) },
			{ id: 2, start: dia(9) },
		],
		mias: [
			{ meetingId: '1', status: 'Absent' },
			{ meetingId: '2', status: 'Excused' },
		],
	};
	const { asistencia } = aInglesEnElAula(datos);
	assert.deepEqual(asistencia, [
		{
			sigla: 'PA2',
			sesion: 'Semana 2, sesión 1',
			fecha: '2026-11-09',
			hora: '09:00',
			falto: false,
		},
		{
			sigla: 'PA1',
			sesion: 'Semana 1, sesión 2',
			fecha: '2026-11-04',
			hora: '09:00',
			falto: true,
		},
		{
			sigla: 'PA1',
			sesion: 'Semana 1, sesión 1',
			fecha: '2026-11-02',
			hora: '09:00',
			falto: false,
		},
	]);
	assert.equal(clasesDeParticipacion(asistencia!, 'PA1').length, 2);
	// Sin calificaciones por sesión queda el registro, sin separar.
	const soloRegistro = aInglesEnElAula({ ...datos, columnas: [] }).asistencia!;
	assert.deepEqual(
		clasesDeParticipacion(soloRegistro, 'PA1').map((a) => a.falto),
		[false, true]
	);
});

test('inglés: las sesiones siguen el calendario del curso, sean cuales sean sus días', () => {
	const fechas = (dias: number[], sesiones: string[]) =>
		aInglesEnElAula({
			clases: dias.map((n) => ({ start: new Date(2026, 10, n, 19).toISOString() })),
			columnas: [...sesiones.map((name) => ({ name, nota: 0 })), { name: 'PROM PA 1' }],
		}).asistencia?.map((a) => a.fecha);
	// Martes y jueves.
	assert.deepEqual(fechas([3, 5, 10, 12], ['PA W1 S2', 'PA W2 S1', 'PA W2 S2']), [
		'2026-11-12',
		'2026-11-10',
		'2026-11-05',
	]);
	// Solo sábados.
	assert.deepEqual(fechas([7, 14], ['PA W1 S1', 'PA W2 S1']), ['2026-11-14', '2026-11-07']);
});

test('clases de inglés: salen del calendario del aula, sin repetir y sin las incompletas', () => {
	const evento = (dia: number, location: string | null) => ({
		location,
		start: new Date(2026, 10, dia, 9).toISOString(),
		end: new Date(2026, 10, dia, 11).toISOString(),
	});
	const clases = aClasesIngles(
		{
			clases: [
				evento(2, 'Class for Teams'),
				evento(4, 'B-201'),
				evento(4, 'B-201'),
				{ start: 'x' },
			],
		},
		'INGLÉS 3'
	);
	assert.deepEqual(
		clases.map((c) => [c.curso, c.fecha, c.inicio, c.fin, c.modalidad]),
		[
			['Inglés 3', '2026-11-02', '09:00', '11:00', 'Virtual'],
			['Inglés 3', '2026-11-04', '09:00', '11:00', 'B-201'],
		]
	);
	assert.deepEqual(aClasesIngles({ clases: null }, 'INGLÉS 3'), []);
});
