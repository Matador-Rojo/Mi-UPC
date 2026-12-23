import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	aAvisos,
	aExamenes,
	conExamenes,
	pabellonDe,
	tituloDe,
	cicloDe,
	conOtrosCursos,
	notasNuevas,
	resumenNiveles,
	aCalendario,
	aCursos,
	aEvaluaciones,
	aFaltas,
	aFecha,
	aPagos,
	aReservas,
	aServicios,
	aSituacion,
	aVez,
	enDpi,
	enOrden,
	esDpi,
	maximoFaltas,
	aTramites,
	enFrase,
	leerCiclo,
	cursosConocidos,
	lugarDeColor,
	mismoCurso,
	promedio,
	proximaClase,
} from './ciclo.ts';

test('entiende las fechas de UPC y rechaza lo demás', () => {
	assert.equal(aFecha('2026-10-23T00:00:00'), '2026-10-23');
	assert.equal(aFecha('20261023'), '2026-10-23');
	assert.equal(aFecha('3/9/2026'), '2026-09-03');
	assert.equal(aFecha('05-10-2026'), '2026-10-05');
	assert.equal(aFecha('Lun 5/10/26'), '2026-10-05');
	assert.equal(aFecha('LUNES 05 DE OCTUBRE DEL 2026'), '2026-10-05');
	assert.equal(aFecha('5-Oct-2026'), '2026-10-05');
	assert.equal(aFecha('45/99/2026'), null);
	assert.equal(aFecha('0000'), null);
	assert.equal(aFecha(null), null);
});

test('escribe los nombres sin gritar y conserva los números romanos', () => {
	assert.equal(enFrase('CÁLCULO II'), 'Cálculo II');
	assert.equal(enFrase('Física I'), 'Física I');
});

test('cursos: elige al docente principal y tolera que no haya', () => {
	const [a, b] = aCursos([
		{
			curso: { codCurso: 'X1', seccion: 123, descEspecialCurso: 'FÍSICA I', creditos: '4' },
			profe: [
				{ nombresDocente: 'ANA', apellidosDocente: 'ROJAS', docentePrincipal: 'N' },
				{ nombresDocente: 'LUIS', apellidosDocente: 'SOTO', docentePrincipal: 'S' },
			],
		},
		{ curso: { codCurso: 'X2' }, profe: null },
	]);
	assert.equal(a.profesor, 'Luis Soto');
	assert.equal(a.creditos, 4);
	assert.equal(b.profesor, null);
	assert.deepEqual(
		a.profesores?.map((p) => p.nombre),
		['Luis Soto', 'Ana Rojas']
	);
	assert.deepEqual(['1', 2, 'PRIMERA VEZ', 'Tercera matrícula', '', undefined].map(aVez), [
		'Primera vez',
		'Segunda vez',
		'Primera vez',
		'Tercera vez',
		null,
		null,
	]);
});

test('notas: sin nota no es cero y las filas de resumen no cuentan', () => {
	const notas = aEvaluaciones({
		notas: [
			{ desTipoPrueba: 'PRÁCTICA', pesoPonderado: '40%', nota: '15' },
			{ desTipoPrueba: 'FINAL', pesoPonderado: '60', nota: null },
			{ desTipoPrueba: 'PROMEDIO', pesoPonderado: '', nota: '15' },
		],
	});
	assert.equal(notas.length, 2);
	const { va, necesita } = promedio(notas, 13);
	assert.equal(va, 15);
	assert.equal(Math.round(necesita! * 100) / 100, 11.67);
	assert.deepEqual(promedio([{ nombre: 'PC', peso: 10, nota: 'NR' }], 13), {
		va: null,
		necesita: null,
	});
	assert.deepEqual(aEvaluaciones(null), []);
});

test('faltas: sin registro es null, nunca cero', () => {
	assert.equal(aFaltas(null), null);
	assert.equal(aFaltas({}), null);
	assert.deepEqual(
		aFaltas({ clasesInasistidas: '1', clasesDictadas: '8', porcentajeInasistidas: '12.5%' }),
		{ faltas: 1, dictadas: 8, porcentaje: 12.5, programadas: null, registros: [] }
	);
	const f = aFaltas({
		clasesInasistidas: '7',
		clasesProgramadas: '28',
		registrosInasistidas: [
			{ fecha: '01/10/2026', hora: '10:00', estado: 'INASISTIDA' },
			{ fecha: '08/10/2026', hora: '7:00 PM', estado: 'INASISTIDA' },
		],
	})!;
	assert.deepEqual(f.registros, [
		{ fecha: '2026-10-08', hora: '19:00' },
		{ fecha: '2026-10-01', hora: '10:00' },
	]);
	// Así las manda UPC: con el día y sin el año.
	const enEnero = aFaltas(
		{
			clasesInasistidas: '2',
			clasesDictadas: '8',
			registrosInasistidas: [
				{ fecha: 'Lunes 07/09', hora: '21:00' },
				{ fecha: 'Sábado 05/12', hora: '11:00' },
				{ fecha: 'Lunes 04/01', hora: '21:00' },
			],
		},
		new Date(2027, 0, 4)
	)!;
	assert.deepEqual(
		enEnero.registros?.map((r) => r.fecha),
		['2027-01-04', '2026-12-05', '2026-09-07']
	);
	// Una fecha escrita de otra forma se muestra como llega y conserva el orden de UPC.
	const raras = aFaltas({
		clasesInasistidas: '2',
		clasesDictadas: '8',
		registrosInasistidas: [
			{ fecha: 'Semana 3', hora: '10:00' },
			{ fecha: '01/10/2026', hora: '12:00' },
		],
	})!;
	assert.deepEqual(raras.registros, [
		{ fecha: null, hora: '10:00', escrita: 'Semana 3' },
		{ fecha: '2026-10-01', hora: '12:00' },
	]);
	assert.equal(maximoFaltas(f), 7);
	const [curso] = aCursos([{ curso: { codCurso: 'X' } }]);
	assert.equal(enDpi({ ...curso, faltas: f }), false);
	assert.equal(enDpi({ ...curso, faltas: { ...f, faltas: 8 } }), true);
	assert.equal(enDpi({ ...curso, dpi: esDpi({ notas: [{ nota: 'DPI' }] }) }), true);
	assert.equal(esDpi({ notas: [{ nota: '12', es_dpi: false }] }), false);
	// El DPI solo pone en 0 esa evaluación: con buenas notas igual se aprueba.
	const notas = aEvaluaciones({
		notas: [
			{ desTipoPrueba: 'Parcial', pesoPonderado: '80', nota: '18' },
			{ desTipoPrueba: 'Final', pesoPonderado: '20', nota: null, es_dpi: true },
		],
	});
	assert.equal(notas[1].nota, 'DPI');
	assert.equal(promedio(notas, 13).va, 14.4);
});

test('cursos: un profesor con varios horarios sale una sola vez', () => {
	const profe = (nombresDocente: string, docentePrincipal: string, emailDocente?: string) => ({
		nombresDocente,
		apellidosDocente: 'ROJAS',
		docentePrincipal,
		emailDocente,
	});
	const [c] = aCursos([
		{
			curso: { codCurso: 'X1' },
			profe: [
				profe('ANA', 'N', 'ana@ejemplo.pe'),
				profe('ANA', 'S'),
				profe('ANA MARÍA', 'N', 'Ana@ejemplo.pe'),
				profe('LUIS', 'N', 'luis@ejemplo.pe'),
			],
		},
	]);
	assert.deepEqual(c.profesores, [
		{ nombre: 'Ana Rojas', correo: 'ana@ejemplo.pe' },
		{ nombre: 'Luis Rojas', correo: 'luis@ejemplo.pe' },
	]);
});

test('cursos: primero la carrera, después los electivos y al final inglés', () => {
	const cursos = ['INGLÉS II', 'Fotografía', 'Física I', 'Cálculo II'].map((nombre) => ({
		nombre,
	}));
	const malla = ['CÁLCULO II', 'FISICA I', 'Inglés II'].map((nombre) => ({
		nombre,
		nivel: '1',
		creditos: 4,
		nota: null,
		estado: null,
	}));
	const nombres = (x: { nombre: string }[]) => x.map((c) => c.nombre);
	assert.deepEqual(nombres(enOrden(cursos, malla)), [
		'Física I',
		'Cálculo II',
		'Fotografía',
		'INGLÉS II',
	]);
	assert.equal(nombres(enOrden(cursos)).at(-1), 'INGLÉS II');
});

test('situación: avance acotado y estado de cada nivel', () => {
	const s = aSituacion({
		resumenCumplimientoAsignaturasObligatorias: {
			creditos: { aCumplir: 200, cumplido: 96, porcentaje: 48 },
		},
		resumenCumplimientoCreditosElectivos: { aCumplir: 6, cumplido: 9, porcentaje: 150 },
		requisitosEgreso: { nivelIngles: { aCumplir: 5, cumplido: 3, porcentaje: 60 } },
		asignaturasObligatorias: [
			{ nivel: 'UG01', asignaturas: [{ curso: 'A', estado: 'CUMPLIDO' }] },
			{
				nivel: 'UG02',
				asignaturas: [
					{ curso: 'B', estado: 'MATRICULADOS' },
					{ curso: 'C', estado: 'PENDIENTE' },
				],
			},
			{ nivel: 'UG10', asignaturas: [{ curso: 'D', estado: 'PENDIENTE' }] },
		],
	});
	assert.equal(s.creditos.porcentaje, 48);
	assert.equal(s.electivos.porcentaje, 100);
	assert.deepEqual([s.asignaturas?.cumplido, s.asignaturas?.total], [1, 4]);
	assert.equal(s.egreso.length, 3);
	assert.deepEqual(s.niveles, [
		{ nivel: '1', estado: 'aprobado' },
		{ nivel: '2', estado: 'en curso' },
		{ nivel: '10', estado: 'pendiente' },
	]);
	assert.throws(() => aSituacion([]));
});

test('calendario, pagos, trámites, reservas y avisos', () => {
	const fechas = aCalendario([
		{ activity: 'Finales', startDate: '2026-12-07', endDate: '', PriorityStatus: 'PR' },
		{ activity: 'Feriado', startDate: '2026-10-08', PriorityStatus: 'FE' },
		{ activity: 'Nota al pie', startDate: '2026-10-08', PriorityStatus: 'TL' },
	]);
	assert.deepEqual(
		fechas.map((f) => [f.nombre, f.hasta, f.feriado]),
		[
			['Feriado', '2026-10-08', true],
			['Finales', '2026-12-07', false],
		]
	);
	const [pago] = aPagos([
		{
			clientes: [
				{
					documentos: [
						{
							cuota: '03',
							fechaVencimiento: '2026-10-23',
							totalFacturado: '1250.5',
							simboloMoneda: 'S/',
							descripcion: [{ texto: 'PENSIÓN' }],
						},
					],
				},
			],
		},
	]);
	const [suelto] = aPagos(
		[
			{
				clientes: [
					{
						documentos: [
							{
								totalFacturado: '900',
								descripcion: [
									{ texto: 'INGENIERÍA INDUSTRIAL' },
									{ texto: 'CURSO DE VERANO' },
								],
							},
						],
					},
				],
			},
		],
		'Ingeniería Industrial'
	);
	assert.equal(suelto.nombre, 'Curso de verano');
	assert.deepEqual(pago, {
		nombre: 'Cuota 3',
		vence: '2026-10-23',
		monto: 'S/ 1,250.50',
		cuota: '3',
	});
	assert.deepEqual(aTramites({ solicitudes: [{ tramite_titulo: 'Constancia' }] }), [
		{ nombre: 'Constancia', estado: 'En proceso', pedido: null },
	]);
	assert.deepEqual(aReservas(null), []);
	assert.equal(aReservas([{ recurso: 'Cubículo 4', estado: 'Eliminado' }]).length, 0);
	const [aviso] = aAvisos([
		{ titulo: 'Hola', descripcion: '<p>Uno &amp; dos</p>', url: 'intent:x' },
	]);
	assert.deepEqual(aviso, { titulo: 'Hola', texto: 'Uno & dos', url: null });
});

test('servicios: sin repetir y solo direcciones https', () => {
	const s = aServicios({
		home: [{ nombre: 'Biblioteca', url: 'https://biblioteca.example.pe/' }],
		internal: [
			{
				categorias: [
					{
						servicios: [
							{ nombre: 'BIBLIOTECA', url: 'https://otra.example.pe/' },
							{ nombre: 'Malo', url: 'javascript:alert(1)' },
						],
					},
				],
			},
		],
	});
	assert.deepEqual(s, [{ nombre: 'Biblioteca', url: 'https://biblioteca.example.pe/' }]);
});

test('próxima clase: la que está en curso, la siguiente de hoy o la de otro día', () => {
	const c = (fecha: string, inicio: string, fin: string) => ({
		fecha,
		inicio,
		fin,
		curso: 'X',
		aula: null,
		edificio: null,
		campus: null,
		modalidad: null,
	});
	const clases = [
		c('2026-10-15', '07:00', '09:00'),
		c('2026-10-15', '10:00', '12:00'),
		c('2026-10-16', '08:00', '10:00'),
	];
	assert.equal(proximaClase(clases, new Date(2026, 9, 15, 9, 35))?.faltan, 25);
	assert.equal(proximaClase(clases, new Date(2026, 9, 15, 10, 30))?.faltan, -30);
	assert.equal(proximaClase(clases, new Date(2026, 9, 15, 13, 0))?.clase.fecha, '2026-10-16');
	assert.equal(proximaClase(clases, new Date(2026, 9, 17))?.clase, undefined);
});

test('escribe el ciclo, los niveles y los nombres cortos como en el diseño', () => {
	assert.equal(cicloDe('202620'), '2026-2');
	assert.equal(cicloDe('raro'), 'raro');
	const n = (nivel: string, estado: 'aprobado' | 'en curso' | 'pendiente') => ({ nivel, estado });
	assert.equal(
		resumenNiveles([
			n('1', 'aprobado'),
			n('2', 'aprobado'),
			n('3', 'aprobado'),
			n('4', 'en curso'),
			n('5', 'pendiente'),
		]),
		'Niveles 1 al 3 aprobados. Nivel 4 en curso.'
	);
	assert.equal(
		resumenNiveles([n('1', 'aprobado'), n('2', 'pendiente'), n('3', 'aprobado')]),
		'Niveles 1 y 3 aprobados.'
	);
	assert.equal(resumenNiveles([n('1', 'pendiente')]), 'Todavía no tienes niveles aprobados.');
});

test('pone los exámenes en el horario y quita la clase que reemplazan', () => {
	const examenes = aExamenes([
		{
			rol: [
				{
					modulo: 'A',
					lista_examenes: [
						{
							fecha_formateada: '17/10/2026',
							examenes: [
								{
									hora_inicio: '10:00 AM',
									hora_fin: '12:00 PM',
									curso: 'CÁLCULO II',
									campus: 'MONTERRICO',
									edificio: 'PABELLÓN A',
									aula: 'B-102',
									tipo_prueba: 'PRÁCTICA 3',
								},
								{ hora_inicio: '', curso: 'Sin hora' },
							],
						},
					],
				},
			],
		},
	]);
	assert.equal(examenes.length, 1);
	const [x] = examenes;
	assert.deepEqual([x.fecha, x.inicio, x.fin], ['2026-10-17', '10:00', '12:00']);
	assert.equal(tituloDe(x), 'Práctica 3 de Cálculo II');
	assert.equal(pabellonDe(x), 'A');
	assert.equal(pabellonDe({ ...x, edificio: 'Sede Villa' }), null);
	const clase = { ...x, examen: undefined, inicio: '11:00', fin: '13:00' };
	const otra = { ...clase, curso: 'Física I' };
	const r = conExamenes({ clases: [clase, otra], feriados: {} }, examenes);
	assert.deepEqual(r?.clases, [x, otra]);
	assert.deepEqual(aExamenes(null), []);
});

test('avisa solo las notas que no estaban en la lectura anterior', () => {
	const curso = (notas?: { nombre: string; peso: number; nota: string | null }[]) => ({
		codigo: 'X1',
		seccion: '1',
		nombre: 'Cálculo II',
		modalidad: null,
		creditos: null,
		profesor: null,
		correoProfesor: null,
		periodo: null,
		notas,
	});
	const pc = (nota: string | null) => ({ nombre: 'Práctica 2', peso: 15, nota });
	assert.deepEqual(notasNuevas([curso([pc(null)])], [curso([pc('13')])]), [
		{ titulo: 'Nueva nota en Cálculo II', texto: 'Práctica 2: 13', curso: 'Cálculo II' },
	]);
	assert.deepEqual(notasNuevas([curso([pc('13')])], [curso([pc('13')])]), []);
	// Primera lectura, o la anterior falló: no se avisa todo de golpe.
	assert.deepEqual(notasNuevas(undefined, [curso([pc('13')])]), []);
	assert.deepEqual(notasNuevas([curso(undefined)], [curso([pc('13')])]), []);
});

test('une los cursos de los dos sistemas por su nombre', () => {
	assert.ok(mismoCurso('Cálculo II', 'CALCULO  II'));
	assert.ok(!mismoCurso('Cálculo I', 'Cálculo II'));
});

test('si un servicio falla los demás llegan, y trámites no recibe la clave del portal', async (t) => {
	const pedidos: { url: URL; clave: boolean }[] = [];
	t.mock.method(globalThis, 'fetch', async (u: string, o: RequestInit = {}) => {
		const url = new URL(u);
		if (url.pathname === '/') return new Response('apiKey:"publica"');
		pedidos.push({ url, clave: new Headers(o.headers).has('api-lambda-key') });
		const r = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status });
		if (url.pathname.endsWith('MisCursos'))
			return r({ flag: true, data: [{ curso: { codCurso: 'X1', periodo: '202620' } }] });
		if (url.pathname.endsWith('Detalle_Curso'))
			return r({ flag: false, error: { codigo_error: 'CURSOSNOTAS3' }, data: [] });
		if (url.pathname.endsWith('Inasistencias_Alumno')) return r({ flag: false, data: {} });
		if (url.pathname.endsWith('obtener_reservas_v2')) return r({ flag: false, data: null });
		if (url.pathname.endsWith('solicitudes')) return r({ flag: true, data: [] });
		return r({ flag: false, data: {} });
	});
	const { ciclo, fallas } = await leerCiclo(
		{ token: 't', vence: Date.now() + 60_000, codigo: 'U000000001' },
		{}
	);
	assert.deepEqual(ciclo.cursos?.[0].notas, []);
	assert.equal(ciclo.cursos?.[0].faltas, undefined);
	assert.deepEqual(ciclo.reservas, []);
	assert.deepEqual(ciclo.tramites, []);
	assert.ok(fallas.includes('situacion') && !fallas.includes('cursos'));
	for (const { url, clave } of pedidos)
		assert.equal(clave, url.origin === 'https://mibe.upc.edu.pe', url.href);
});

test('cada curso conserva su color aunque cambie el orden o la forma de escribirlo', () => {
	const c = (nombre: string) => ({ nombre });
	const a = cursosConocidos([c('Física I'), c('Cálculo II')]),
		b = cursosConocidos([c('CALCULO  II'), c('Física I')]);
	assert.deepEqual(a, b);
	assert.equal(a.length, 2);
	assert.notEqual(lugarDeColor('Física I', a, 7), lugarDeColor('Cálculo II', a, 7));
	assert.equal(lugarDeColor('Otro', a, 7), 6);
	// Los pasados toman los colores libres y los de este ciclo no se mueven.
	const nivel = ['Álgebra', 'FISICA I', 'Química', 'Lenguaje', 'Ética', 'Cálculo II', 'Arte'];
	const conPasados = conOtrosCursos(a, nivel, 7);
	assert.equal(lugarDeColor('Física I', conPasados, 7), lugarDeColor('Física I', a, 7));
	assert.equal(new Set(nivel.map((x) => lugarDeColor(x, conPasados, 7))).size, 7);
	const muchos = Array.from({ length: 12 }, (_, i) => `curso ${i}`);
	assert.equal(new Set(conOtrosCursos(a, muchos, 7).filter(Boolean)).size, 14);
	// Diez cursos, diez colores: ninguno se repite.
	const diez = Array.from({ length: 10 }, (_, i) => `curso ${i}`);
	assert.equal(new Set(diez.map((c) => lugarDeColor(c, diez, 10))).size, 10);
});
