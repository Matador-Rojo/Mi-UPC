import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	aAvisos,
	aportaDe,
	aprueba,
	aExamenes,
	conExamenes,
	pabellonDe,
	tituloDe,
	cambioDePromedio,
	cicloDe,
	cursosDeAhora,
	inglesSeVe,
	cierreDe,
	cuandoAcabo,
	sinFeriados,
	conservar,
	conOtrosCursos,
	notasNuevas,
	aCalendario,
	aCursos,
	aEvaluaciones,
	aFaltas,
	aFecha,
	aPagos,
	aReservas,
	aServicios,
	aRequisitos,
	aSituacion,
	comoVa,
	mallaAlDia,
	aVez,
	enDpi,
	entreFechas,
	enOrden,
	enPuntos,
	esDpi,
	maximoFaltas,
	semaforo,
	aTramites,
	enFrase,
	leerCiclo,
	cursosConocidos,
	lugarDeColor,
	mismoCurso,
	promedio,
	proximaClase,
	quedaDetalle,
	claseFinal,
	diasHasta,
	enDias,
	type CursoCiclo,
} from './ciclo.ts';
import { type Clase } from './miupc.ts';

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
		ganados: null,
		necesita: null,
	});
	// Puntos ganados: solo si los pesos completan el 100 %, y nunca redondeados hacia arriba.
	const curso = [
		{ nombre: 'PC1', peso: 15, nota: '16' },
		{ nombre: 'EA', peso: 30, nota: '14' },
		{ nombre: 'EB', peso: 55, nota: null },
	];
	assert.equal(enPuntos(promedio(curso, 12.5).ganados!), '6.60');
	assert.deepEqual(curso.map(aportaDe), [2.4, 4.2, null]);
	assert.equal(aportaDe({ nombre: 'EB', peso: 30, nota: 'DPI' }), 0);
	assert.equal(promedio(curso.slice(0, 2), 12.5).ganados, null);
	assert.equal(enPuntos(12.499), '12.49');
	assert.equal(enPuntos(18), '18.00');
	assert.deepEqual(aEvaluaciones(null), []);
	// UPC redondea: 12.5 aprueba y 12.49 no.
	const final = (nota: string) => promedio([{ nombre: 'EB', peso: 100, nota }], 12.5).va!;
	assert.deepEqual(
		['12.8', '12.5', '12.49'].map((n) => aprueba(final(n))),
		[true, true, false]
	);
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
	// El semáforo se adapta al máximo de cada curso: 3, 7 y 12 faltas.
	const colores = (programadas: number, ...faltas: number[]) =>
		faltas.map((n) => semaforo({ ...curso, faltas: { ...f, programadas, faltas: n } }));
	assert.deepEqual(colores(12, 0, 1, 2, 3, 4), ['bien', 'bien', 'cuidado', 'limite', 'dpi']);
	assert.deepEqual(colores(28, 0, 4, 5, 7, 8), ['bien', 'bien', 'cuidado', 'limite', 'dpi']);
	assert.deepEqual(colores(48, 8, 9, 12, 13), ['bien', 'cuidado', 'limite', 'dpi']);
	// Con una sola falta permitida, sin faltas no hay de qué cuidarse.
	assert.deepEqual(colores(4, 0, 1), ['bien', 'limite']);
	assert.equal(semaforo({ ...curso, faltas: { ...f, programadas: null } }), null);
	assert.equal(entreFechas(['2026-12-14', '2026-12-30']), '14 al 30 de diciembre');
	assert.equal(entreFechas(['2026-11-30', '2026-12-13']), '30 nov al 13 dic');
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

test('después de la próxima van hasta tres clases, y al final del ciclo cada vez menos', () => {
	const clases = ['01', '03', '05', '08', '10'].map(
		(dia) =>
			({ fecha: `2026-12-${dia}`, inicio: '11:00', fin: '13:00', curso: 'Física I' }) as Clase
	);
	const despues = (dia: number, hora: number) =>
		proximaClase(clases, new Date(2026, 11, dia, hora))?.despues.map((c) => c.fecha.slice(8));
	assert.deepEqual(despues(1, 12), ['03', '05', '08']);
	// Al terminar una, sube la siguiente y entra otra.
	assert.deepEqual(despues(1, 13), ['05', '08', '10']);
	assert.deepEqual(despues(3, 13), ['08', '10']);
	assert.deepEqual(despues(8, 13), []);
	assert.equal(despues(10, 13), undefined);
	const ahora = new Date(2026, 11, 1, 23, 59);
	assert.deepEqual(
		clases.slice(0, 3).map((c) => enDias(diasHasta(c.fecha, ahora))),
		['Hoy', 'En 2 días', 'En 4 días']
	);
	assert.equal(enDias(diasHasta('2026-12-02', ahora)), 'Mañana');
	// Terminó solo cuando ya no queda ninguna; un curso que nunca tuvo hora no terminó.
	assert.equal(claseFinal(clases, new Date(2026, 11, 10, 12)), null);
	assert.equal(claseFinal(clases, new Date(2026, 11, 10, 13))?.fecha, '2026-12-10');
	assert.equal(claseFinal([], ahora), null);
});

test('escribe el ciclo como en el diseño', () => {
	assert.equal(cicloDe('202620'), '2026-2');
	assert.equal(cicloDe('raro'), 'raro');
});

test('compara el promedio de cada ciclo con el anterior que cuenta, aunque sea 0', () => {
	const periodos = [15.1, 0, null, 14.8, 14.8].map((promedio, i) => ({
		promedio,
		periodo: String(5 - i),
	}));
	assert.deepEqual(
		periodos.map((_, i) => cambioDePromedio(periodos, i)),
		[
			{ cambio: 15.1, desde: '4' },
			{ cambio: -14.8, desde: '2' },
			null,
			{ cambio: 0, desde: '1' },
			null,
		]
	);
});

test('la malla se completa con la matrícula y el historial', () => {
	const enMalla = (nombre: string, estado: string, codigo?: string) => ({
		codigo,
		nombre,
		estado,
		nivel: '1',
		creditos: 4,
		nota: null,
	});
	const inscrito = (codigo: string, nombre: string) =>
		({ codigo, nombre, periodo: '202620' }) as CursoCiclo;
	const llevado = (codigo: string, nota: string, estado: string) => ({
		codigo,
		nombre: codigo,
		creditos: 4,
		nota,
		estado,
	});
	const ciclo = (periodo: string, cursos: ReturnType<typeof llevado>[]) => ({
		periodo,
		cursos,
		promedio: null,
		acumulado: null,
		merito: null,
		tercio: null,
	});
	const malla = mallaAlDia(
		[
			enMalla('Cumplido', 'Cumplido', 'A'),
			enMalla('Lo lleva', 'Pendiente', 'B'),
			enMalla('GUARDADO ANTES', 'Pendiente'),
			enMalla('Recién aprobado', 'Pendiente', 'D'),
			enMalla('Repite', 'Pendiente', 'E'),
			enMalla('Recién jalado', 'Pendiente', 'F'),
			enMalla('Ni idea', 'Pendiente', 'G'),
			enMalla('Marcado por UPC', 'Matriculado', 'H'),
		],
		[
			inscrito('B', 'Otro nombre'),
			inscrito('C', 'Guardado antes'),
			inscrito('D', 'D'),
			inscrito('E', 'E'),
			inscrito('F', 'F'),
		],
		[
			{
				nombre: 'Carrera',
				promedio: null,
				periodos: [
					ciclo('202620', [
						llevado('D', '16.00', 'Aprobado'),
						llevado('F', '8.00', 'Desaprobado'),
					]),
					ciclo('202610', [
						llevado('D', '5.00', 'Desaprobado'),
						llevado('E', '7.00', 'Desaprobado'),
					]),
				],
			},
		]
	);
	assert.deepEqual(
		malla.map((c) => c.va),
		[
			'aprobado',
			'en curso',
			'en curso',
			'aprobado',
			'en curso',
			'pendiente',
			'pendiente',
			'en curso',
		]
	);
	assert.deepEqual(
		[malla[3].nota, malla[3].reciente, malla[0].reciente],
		['16.00', true, undefined]
	);
});

test('requisitos: varios, uno u otro, créditos y lo que no está en la malla', () => {
	const pide = (requisitos: [string, string][], requisitos_format: string) => ({
		codigo: 'X',
		requisitos: requisitos.map(([codigo, curso]) => ({ codigo, curso })),
		requisitos_format,
	});
	const leer = (c: ReturnType<typeof pide>) =>
		aRequisitos({ niveles: [{ asignaturas: [c] }] }).X.map((r) => r.map((o) => o.nombre));
	assert.deepEqual(leer(pide([], '')), []);
	assert.deepEqual(
		leer(
			pide(
				[
					['1AAA0001', 'Redes Y Protocolos'],
					['1AAA0002', 'Física I'],
				],
				'1AAA0001 Redes Y Protocolos Y 1AAA0002 Física I'
			)
		),
		[['Redes Y Protocolos'], ['Física I']]
	);
	assert.deepEqual(
		leer(
			pide(
				[['1AAA0003', 'Seminario (Ing)']],
				'1AAA0003 Seminario (Ing) Y 145 créditos aprobados'
			)
		),
		[['Seminario (Ing)'], ['145 créditos aprobados']]
	);
	const ingles = pide(
		[
			['1AAA0001', 'Redes'],
			['1AAA0005', 'Inglés 5'],
		],
		'1AAA0001 Redes) Y (6 IDIOMA INGLÉS O 1AAA0005 Inglés 5'
	);
	assert.deepEqual(leer(ingles), [['Redes'], ['Inglés 5']]);
	const opciones = pide(
		[
			['1AAA0001', 'Redes'],
			['1AAA0002', 'Física I'],
		],
		'1AAA0001 Redes O 1AAA0002 Física I'
	);
	assert.deepEqual(leer(opciones), [['Redes', 'Física I']]);
	// Si el texto no trae todos los cursos, manda la lista.
	assert.deepEqual(leer(pide([['1AAA0001', 'Redes']], 'otra cosa')), [['Redes']]);

	const s = aSituacion({
		resumenCumplimientoAsignaturasObligatorias: {
			creditos: { aCumplir: 170, cumplido: 140, porcentaje: 82 },
		},
		resumenCumplimientoCreditosElectivos: { aCumplir: 30, cumplido: 6, porcentaje: 20 },
		requisitosEgreso: { nivelIngles: { aCumplir: 5, cumplido: 5, porcentaje: 100 } },
		asignaturasObligatorias: [
			{
				nivel: 'UG07',
				asignaturas: [{ codigo: '1AAA0001', curso: 'Redes', estado: 'Cumplido' }],
			},
		],
	});
	const va = (codigo: string | null, nombre: string) =>
		comoVa([{ codigo, nombre }], mallaAlDia(s.malla), s);
	assert.deepEqual(va('1AAA0001', 'Redes'), {
		nombre: 'Redes',
		va: 'aprobado',
		detalle: 'Nivel 7',
	});
	assert.deepEqual(va(null, '145 créditos aprobados'), {
		nombre: '145 créditos aprobados',
		va: 'aprobado',
		detalle: 'Llevas 146',
	});
	assert.equal(va(null, '150 créditos aprobados').va, 'pendiente');
	assert.equal(va('1AAA0005', 'Inglés 5').va, 'aprobado');
	assert.equal(va('UAAA0100', 'Práctica preprofesional').va, 'pendiente');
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

const deCurso = (x: Partial<CursoCiclo> = {}): CursoCiclo => ({
	codigo: 'X1',
	seccion: '1',
	nombre: 'Física I',
	modalidad: null,
	creditos: 4,
	profesor: null,
	periodo: '202620',
	...x,
});
const evaluacion = (nota: string | null, peso = 100) => ({ nombre: 'Final', peso, nota });
const dia = (fecha: string): Clase => ({
	fecha,
	inicio: '11:00',
	fin: '13:00',
	curso: 'Física I',
	aula: null,
	edificio: null,
	campus: null,
	modalidad: null,
});

test('al cerrar el ciclo UPC vacía notas y faltas: quedan las últimas que se leyeron', () => {
	const faltas = { faltas: 2, dictadas: 28, porcentaje: 7 };
	const antes = [deCurso({ notas: [evaluacion('16')], faltas, dpi: true })];
	const vacio = deCurso({ notas: [evaluacion(null)], faltas: null, dpi: false });
	const [c] = conservar(antes, [vacio]);
	assert.deepEqual(
		[c.notas, c.faltas, c.dpi, c.notasGuardadas, c.faltasGuardadas],
		[antes[0].notas, faltas, true, true, true]
	);
	// Otra lectura vacía no cambia nada, y una que falla tampoco.
	assert.deepEqual(conservar([c], [vacio]), [c]);
	assert.deepEqual(conservar([c], [deCurso()])[0].notas, c.notas);
	// Si solo falló la lectura, UPC no las quitó.
	assert.equal(!!conservar(antes, [deCurso()])[0].notasGuardadas, false);
	// Otra vez el mismo curso en otro ciclo empieza de cero, y lo nuevo siempre manda.
	assert.equal(conservar(antes, [{ ...vacio, periodo: '202710' }])[0].notas![0].nota, null);
	assert.equal(
		conservar(antes, [deCurso({ notas: [evaluacion('18')] })])[0].notas![0].nota,
		'18'
	);
	assert.deepEqual(conservar(antes, []), antes);
	assert.deepEqual(conservar(undefined, [vacio]), [vacio]);
});

test('un curso cierra con la nota del historial, cuando ya no le quedan clases', () => {
	const historial = (nota: string | null, estado: string | null, periodo = '202620') => [
		{
			nombre: 'Carrera',
			promedio: null,
			periodos: [
				{
					periodo,
					promedio: null,
					acumulado: null,
					merito: null,
					tercio: null,
					cursos: [{ codigo: 'X1', nombre: 'Física I', creditos: 4, nota, estado }],
				},
			],
		},
	];
	const ahora = new Date(2026, 11, 24, 10);
	const pasadas = [dia('2026-12-10')];
	const ver = (h: ReturnType<typeof historial>, clases: Clase[] | null = pasadas) =>
		cierreDe(deCurso(), clases, ahora, h);
	assert.deepEqual(ver(historial('16.00', 'Aprobado')), { nota: 16, aprobado: true });
	assert.deepEqual(ver(historial('11.00', 'Desaprobado')), { nota: 11, aprobado: false });
	assert.deepEqual(ver(historial('0.00', 'Desaprobado'), null), { nota: 0, aprobado: false });
	assert.equal(ver(historial(null, 'En curso')), null);
	assert.equal(ver(historial('16.00', 'Aprobado', '202610')), null);
	assert.equal(ver(historial('16.00', 'Aprobado'), [dia('2026-12-28')]), null);
});

test('inglés cierra una semana después de su última clase', () => {
	const ingles = (x: Partial<CursoCiclo>) => deCurso({ nombre: 'Inglés 3', ...x });
	const clases = [dia('2026-12-14'), dia('2026-12-16')];
	const ver = (c: CursoCiclo, d: number, suyas: Clase[] | null = clases) =>
		cierreDe(c, suyas, new Date(2026, 11, d, 10));
	const con = ingles({ notas: [evaluacion('16.4')], notaFinal: 16 });
	assert.equal(ver(con, 22), null);
	assert.deepEqual(ver(con, 23), { nota: 16, aprobado: true });
	// Sin la nota final de WeTalk, se calcula si ya salieron todas.
	assert.deepEqual(ver(ingles({ notas: [evaluacion('12.5')] }), 23), {
		nota: 13,
		aprobado: true,
	});
	assert.deepEqual(ver(ingles({ notas: [evaluacion('12.49')] }), 23), {
		nota: 12,
		aprobado: false,
	});
	assert.equal(ver(ingles({ notas: [evaluacion('16', 50), evaluacion(null, 50)] }), 23), null);
	// Sin saber cuándo fue la última clase, solo vale la de WeTalk.
	assert.deepEqual(ver(con, 23, null), { nota: 16, aprobado: true });
	assert.equal(ver(ingles({ notas: [evaluacion('16')] }), 23, null), null);
});

test('dice cuándo fue la última clase, y un feriado no cuenta como clase', () => {
	const ahora = new Date(2026, 11, 14, 20);
	assert.equal(cuandoAcabo(dia('2026-12-14'), ahora), 'La última fue hoy.');
	assert.equal(
		cuandoAcabo({ ...dia('2026-12-10'), examen: 'Examen final' }, ahora),
		'Tu último examen fue el jueves 10 de diciembre.'
	);
	const clases = [dia('2026-12-14'), dia('2026-12-25')];
	const feriados = { '2026-12-25': 'Navidad' };
	assert.deepEqual(sinFeriados({ clases, feriados }), [clases[0]]);
});

const ciclosPasados = (promedio: number | null, sinPublicar?: 'no cuenta' | 'sin cerrar') => [
	{
		nombre: 'Carrera',
		promedio: null,
		periodos: [
			{
				periodo: '202620',
				acumulado: null,
				merito: null,
				tercio: null,
				cursos: [],
				promedio,
				...(sinPublicar && { sinPublicar }),
			},
		],
	},
];
const cerrado = ciclosPasados(17.04);
const actividad = (nombre: string, endDate: string, periodo = '202620', PriorityStatus = 'PR') => ({
	activity: nombre,
	startDate: endDate,
	endDate,
	PriorityStatus,
	periodo,
});
const calendario = aCalendario([
	actividad('Recuperación y devolución de examen', '2026-12-19'),
	actividad('Último día de clases', '2026-12-05'),
	// Ni un feriado ni una ceremonia dicen cuándo acaba el ciclo.
	actividad('Año Nuevo', '2027-01-01', '202620', 'FE'),
	actividad('Graduación', '2027-02-10', '202620', 'CE'),
]);
const viejo = deCurso();
const verano = deCurso({ codigo: 'V1', nombre: 'Cálculo II', periodo: '202701' });
const el = (d: number, mes = 12) => new Date(mes < 6 ? 2027 : 2026, mes - 1, d, 10);

test('los cursos se van una semana después del cierre, según el calendario de UPC', () => {
	const datos = { ciclo: { cursos: [viejo], calendario }, historial: cerrado };
	assert.deepEqual(cursosDeAhora(datos, el(30)), { cursos: [viejo], terminado: false });
	assert.deepEqual(cursosDeAhora(datos, el(31)), { cursos: [], terminado: true });
	// Mientras UPC no cierra el ciclo se quedan, aunque ya tengan nota final.
	for (const historial of [ciclosPasados(17.04, 'sin cerrar'), ciclosPasados(null), undefined])
		assert.equal(cursosDeAhora({ ...datos, historial }, el(8, 1)).terminado, false);
	assert.equal(
		cursosDeAhora({ ...datos, historial: ciclosPasados(null, 'no cuenta') }, el(31)).terminado,
		true
	);
});

test('quien abre la app en enero no ve los cursos que ya pasaron', () => {
	const deVerano = aCalendario([actividad('Último día de clases', '2027-02-20', '202701')]);
	const ver = (cursos: CursoCiclo[], calendario = deVerano, historial = cerrado) =>
		cursosDeAhora({ ciclo: { cursos, calendario }, historial }, el(6, 1));
	// Matriculado en verano: solo los nuevos, aunque UPC mande los dos ciclos juntos.
	assert.deepEqual(ver([viejo, verano]), { cursos: [verano], terminado: false });
	assert.deepEqual(ver([verano]), { cursos: [verano], terminado: false });
	// Sin matrícula: ciclo terminado, mande UPC los viejos o ninguno.
	assert.deepEqual(ver([viejo]), { cursos: [], terminado: true });
	assert.deepEqual(ver([]), { cursos: [], terminado: true });
	assert.deepEqual(ver([viejo], calendario), { cursos: [], terminado: true });
	// Sin leer los cursos, o si nunca estudió un ciclo, no se dice nada.
	assert.equal(cursosDeAhora({ historial: cerrado }, el(6, 1)).terminado, false);
	assert.equal(ver([], deVerano, []).terminado, false);
});

test('sin el calendario del ciclo, el cierre se cuenta desde la última clase', () => {
	const datos = {
		ciclo: { cursos: [viejo] },
		historial: cerrado,
		horario: { clases: [dia('2026-12-10'), dia('2026-12-14')], feriados: {} },
	};
	assert.equal(cursosDeAhora(datos, el(30)).terminado, false);
	assert.equal(cursosDeAhora(datos, el(31)).terminado, true);
});

test('un nivel de inglés terminado se va con los cursos de su ciclo', () => {
	const fin = { nota: 16, aprobado: true };
	const horario = {
		clases: [dia('2026-08-24'), { ...dia('2027-01-05'), curso: 'Cálculo II' }],
		feriados: {},
	};
	const clases = [dia('2026-12-11')];
	const ver = (cursos: CursoCiclo[], ahora: Date) =>
		inglesSeVe(clases, fin, cursos, horario, ahora);
	assert.equal(ver([], el(24)), true);
	assert.equal(ver([], el(25)), false);
	assert.equal(ver([viejo], el(30)), true);
	// Los de verano no son los suyos.
	assert.equal(ver([verano], el(6, 1)), false);
	// Si le falta una nota, tampoco se queda para siempre; si le quedan clases, sigue.
	assert.equal(inglesSeVe(clases, null, [], horario, el(6, 1)), false);
	assert.equal(inglesSeVe([dia('2027-01-20')], null, [], horario, el(6, 1)), true);
	assert.equal(inglesSeVe(null, null, [], horario, el(6, 1)), true);
	assert.equal(inglesSeVe(null, fin, [], horario, el(6, 1)), false);
});

test('curso cerrado: queda detalle solo si algún curso guardó sus notas o sus faltas', () => {
	const vacio = { notas: [{ nombre: 'EB', peso: 100, nota: null }], faltas: null };
	const conTodo = {
		notas: [{ nombre: 'EB', peso: 100, nota: '15.00' }],
		faltas: { faltas: 1, dictadas: 20, porcentaje: 5 },
	};
	const queda = (...cursos: object[]) => quedaDetalle(cursos as CursoCiclo[]);
	assert.deepEqual(queda(vacio, vacio), { notas: false, faltas: false });
	assert.deepEqual(queda(vacio, conTodo), { notas: true, faltas: true });
	// Sin otros cursos cerrados, inglés muestra lo suyo.
	assert.deepEqual(queda(), { notas: true, faltas: true });
});
