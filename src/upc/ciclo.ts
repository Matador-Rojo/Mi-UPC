// Lo demás que muestra Mi UPC: cursos del ciclo, avance, calendario, pagos, trámites, reservas y avisos.
// Rutas adaptadas de campus-cli (ISC, © 2026 Alejandro Oroncoy). Ver LICENCIAS.md.
// Solo lectura: este archivo no paga, reserva ni crea trámites.
import {
	aIso,
	deIso,
	DIAS,
	API_TRAMITES,
	ErrorUpc,
	filas,
	hostDe,
	leer,
	numero,
	objeto,
	sumarDias,
	texto,
	type Acceso,
	type Clase,
	type Fila,
	type Horario,
	type Periodo,
	type Programa,
} from './miupc.ts';

export type Evaluacion = {
	nombre: string;
	/** Como la llama la fórmula: PC1. */
	sigla?: string | null;
	peso: number;
	nota: string | null;
};
export type Falta = {
	fecha: string | null;
	hora: string | null;
	/** La fecha tal como la escribe UPC, solo si no se reconoce. */
	escrita?: string;
};
export type Faltas = {
	faltas: number;
	dictadas: number;
	porcentaje: number | null;
	programadas?: number | null;
	/** Cuándo fue cada una, de la más reciente a la más antigua. */
	registros?: Falta[];
};
/** Una clase ya dictada; sin fecha si el aula no la publica. */
export type Asistida = {
	fecha: string | null;
	hora: string | null;
	falto: boolean;
	/** A qué participación cuenta y «Semana 5, sesión 2». */
	sigla?: string;
	sesion?: string;
};
/** Las semanas que cuentan para una nota, y el último día. */
export type Tramo = {
	sigla: string;
	semanas: [number, number];
	/** El domingo de su última semana. */
	hasta: string;
	/** Cuántas sesiones se califican, y qué días son la primera y la última; faltan en lo guardado antes. */
	clases?: number;
	dias?: [string, string];
};
export type Profesor = { nombre: string; correo: string | null };
/** Con cuánto terminó un curso. */
export type Cierre = { nota: number; aprobado: boolean };
export const estadoFinal = ({ aprobado }: Cierre) => (aprobado ? 'Aprobado' : 'Desaprobado');
export type CursoCiclo = {
	codigo: string;
	seccion: string;
	/** UPC lo pide para dar la lista de compañeros. */
	grupo?: string | null;
	nombre: string;
	modalidad: string | null;
	creditos: number | null;
	/** El principal. */
	profesor: string | null;
	profesores?: Profesor[];
	/** «Primera vez», «Segunda vez»… */
	vez?: string | null;
	/** Como lo escribe UPC: 202620. */
	periodo: string | null;
	/** Sin definir: no se pudo leer. Vacía: UPC todavía no publica notas. */
	notas?: Evaluacion[];
	/** UPC lo marcó como desaprobado por inasistencia. */
	dpi?: boolean;
	/** null: UPC no registra asistencia en este curso. */
	faltas?: Faltas | null;
	/** Solo en inglés: la que publica WeTalk al cerrar el nivel. */
	notaFinal?: number | null;
	/** Solo en inglés, que no tiene DPI: cómo estuviste en cada clase, según el aula virtual. */
	asistencia?: Asistida[] | null;
	/** Solo en inglés: en qué semanas se califica cada participación. */
	tramos?: Tramo[];
};
export type Avance = { nombre: string; cumplido: number; total: number; porcentaje: number };
export type Nivel = { nivel: string; estado: 'aprobado' | 'en curso' | 'pendiente' };
export type CursoMalla = {
	/** Falta en lo guardado antes de la 1.2.4. */
	codigo?: string;
	nombre: string;
	nivel: string;
	creditos: number | null;
	nota: string | null;
	estado: string | null;
};
/** Lo que hay que tener antes de llevar un curso. Basta con una de las opciones. */
export type Requisito = { codigo: string | null; nombre: string }[];
export type Situacion = {
	/** Falta en lo guardado antes de la 1.2.1. */
	asignaturas?: Avance;
	creditos: Avance;
	electivos: Avance;
	ingles: Avance;
	egreso: Avance[];
	niveles: Nivel[];
	malla: CursoMalla[];
};
export type Fecha = {
	nombre: string;
	desde: string;
	hasta: string;
	feriado: boolean;
	/** De qué ciclo es la actividad; no lo llevan los feriados ni las ceremonias. */
	periodo?: string;
};
export type Pago = { nombre: string; vence: string | null; monto: string; cuota: string | null };
export type Tramite = { nombre: string; estado: string; pedido: string | null };
export type Reserva = { nombre: string; lugar: string | null; cuando: string; estado: string };
export type Aviso = { titulo: string; texto: string | null; url: string | null };
export type Servicio = { nombre: string; url: string };
export type Ciclo = {
	cursos?: CursoCiclo[];
	situacion?: Situacion;
	/** Por código de curso. */
	requisitos?: Record<string, Requisito[]>;
	calendario?: Fecha[];
	pagos?: Pago[];
	tramites?: Tramite[];
	reservas?: Reserva[];
	avisos?: Aviso[];
	servicios?: Servicio[];
	examenes?: Clase[];
};

const dos = (n: string) => n.padStart(2, '0');
const MESES = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ');
/** UPC escribe las fechas de varias formas según el servicio. */
export function aFecha(v: unknown): string | null {
	const s = typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
	const fecha = (ano: string, mes: string | number, dia: string) => {
		const m = Number(mes),
			d = Number(dia);
		return m >= 1 && m <= 12 && d >= 1 && d <= 31
			? `${ano.length === 2 ? '20' : ''}${ano}-${dos(String(m))}-${dos(dia)}`
			: null;
	};
	const a = /^(\d{4})[-/.]?(\d{2})[-/.]?(\d{2})(?!\d)/.exec(s);
	if (a) return fecha(a[1], a[2], a[3]);
	// Con el día de la semana delante o sin él: «Lun 05-10-2026», «5/10/26».
	const b = /(?<!\d)(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(s);
	if (b) return fecha(b[3], b[2], b[1]);
	// «05 de octubre del 2026», «5-Oct-26».
	const c =
		/(?<!\d)(\d{1,2})[-/.\s]+(?:de\s+)?([a-z]{3,})[-/.,\s]+(?:del?\s+)?(\d{4}|\d{2})(?!\d)/i.exec(
			s
		);
	return c ? fecha(c[3], MESES.indexOf(c[2].slice(0, 3).toLowerCase()) + 1, c[1]) : null;
}

const ENTIDADES: Record<string, string> = { amp: '&', nbsp: ' ', quot: '"', lt: '<', gt: '>' };
/** Los avisos llegan con HTML: se muestra solo su texto. */
const sinHtml = (v: unknown) =>
	texto(
		texto(v)
			?.replace(/<[^>]*>/g, ' ')
			.replace(/&(amp|nbsp|quot|lt|gt);/g, (_, e: string) => ENTIDADES[e])
			.replace(/\s+/g, ' ')
	);
/** Los nombres llegan en mayúsculas: "CÁLCULO II" pasa a "Cálculo II". */
export const enFrase = (v: string) =>
	v === v.toUpperCase()
		? v
				.toLowerCase()
				.replace(/^\p{L}/u, (l) => l.toUpperCase())
				.replace(/\b[ivx]+$/, (n) => n.toUpperCase())
		: v;
/** Para nombres propios: "ANA ROJAS" pasa a "Ana Rojas". */
export const enNombre = (v: string) =>
	v.toLowerCase().replace(/(^|\s)\p{L}/gu, (l) => l.toUpperCase());
const enlace = (v: unknown) => {
	const url = texto(v);
	return url && hostDe(url) ? url : null;
};

const VECES = ['Primera', 'Segunda', 'Tercera', 'Cuarta'];
/** UPC lo da como número o con palabras. */
export function aVez(v: unknown) {
	const s = texto(String(v ?? ''));
	if (!s) return null;
	const n =
		numero(s) ?? VECES.findIndex((x) => llave(s).startsWith(x.slice(0, 5).toLowerCase())) + 1;
	return VECES[n - 1] ? `${VECES[n - 1]} vez` : numero(s) === null ? enFrase(s) : null;
}
/** UPC repite al profesor por cada horario que dicta. Queda en su primer lugar, con su correo. */
function sinRepetir(profesores: Profesor[]) {
	const unicos: Profesor[] = [];
	for (const p of profesores) {
		const correo = p.correo?.toLowerCase();
		const ya = unicos.find(
			(x) =>
				llave(x.nombre) === llave(p.nombre) ||
				(correo && x.correo?.toLowerCase() === correo)
		);
		if (!ya) unicos.push(p);
		else ya.correo ??= p.correo;
	}
	return unicos;
}
const esSi = (v: unknown) => /^(s|si|sí|y|true|1)$/i.test(String(v));

export const aCursos = (data: unknown): CursoCiclo[] =>
	filas(data)
		.filter((x) => objeto(x.curso) && texto(x.curso.codCurso))
		.map(({ curso: c, profe }) => {
			const lista = Array.isArray(profe) ? profe.filter(objeto) : [];
			const profesores = lista
				.sort((a, b) => Number(esSi(b.docentePrincipal)) - Number(esSi(a.docentePrincipal)))
				.flatMap((x) => {
					const nombre = [x.nombresDocente, x.apellidosDocente]
						.map(texto)
						.filter(Boolean)
						.join(' ');
					return nombre
						? { nombre: enNombre(nombre), correo: texto(x.emailDocente) }
						: [];
				});
			return {
				codigo: String(c.codCurso),
				seccion: String(c.seccion ?? ''),
				grupo: texto(String(c.grupo ?? '')),
				nombre: enFrase(texto(c.descEspecialCurso) ?? String(c.codCurso)),
				modalidad: texto(c.modalidad),
				creditos: numero(c.creditos),
				profesor: profesores[0]?.nombre ?? null,
				profesores: sinRepetir(profesores),
				vez: aVez(c.cursado_por),
				periodo: texto(String(c.periodo ?? '')),
			};
		});

function aSigla(n: Fila) {
	const tipo = texto(n.codTipoPrueba);
	return tipo && tipo + (numero(String(n.numPrueba ?? '')) ?? '');
}
/** La fórmula de la nota final, tal como la publica UPC. */
export const aFormula = (data: unknown) => (objeto(data) ? sinHtml(data.dscFormula) : null);
/** La evaluación que no se pudo dar por pasar el límite de faltas. */
export const esDpiLaNota = ({ nota }: { nota: unknown }) => /^dpi$/i.test(String(nota));
export const esDpi = (data: unknown) =>
	objeto(data) &&
	(/^dpi$/i.test(String(data.notaFinal)) ||
		filas(data.notas ?? []).some((n) => esSi(n.es_dpi) || esDpiLaNota({ nota: n.nota })));

export const aEvaluaciones = (data: unknown): Evaluacion[] =>
	objeto(data)
		? filas(data.notas).flatMap((n) => {
				const peso = numero(String(n.pesoPonderado ?? '').replace('%', ''));
				// Sin peso es una fila de resumen, como el promedio: no cuenta para calcular.
				if (!peso) return [];
				return {
					nombre: enFrase(texto(n.desTipoPrueba) ?? String(n.codTipoPrueba ?? 'Nota')),
					sigla: aSigla(n),
					peso,
					nota: esSi(n.es_dpi)
						? 'DPI'
						: texto(typeof n.nota === 'number' ? String(n.nota) : n.nota),
				};
			})
		: [];

/** Las faltas llegan sin año, «Lunes 07/09»: es la última vez que pasó ese día. */
function sinAno(v: unknown, hoy: Date) {
	const x = /(?<!\d)(\d{1,2})[-/.](\d{1,2})(?![\d/.-])/.exec(texto(v) ?? '');
	if (!x) return null;
	const en = (ano: number) => aFecha(`${x[1]}/${x[2]}/${ano}`);
	const este = en(hoy.getFullYear());
	return este && este > aIso(hoy) ? en(hoy.getFullYear() - 1) : este;
}
export function aFaltas(data: unknown, hoy = new Date()): Faltas | null {
	if (!objeto(data)) return null;
	const faltas = numero(data.clasesInasistidas),
		programadas = numero(data.clasesProgramadas),
		dictadas = numero(data.clasesDictadas) ?? programadas;
	if (faltas === null || dictadas === null) return null;
	const porcentaje = numero(String(data.porcentajeInasistidas ?? '').replace('%', ''));
	const registros = filas(data.registrosInasistidas ?? [])
		.filter((r) => !/^asisti/i.test(String(r.estado)))
		.map((r): Falta => {
			const fecha = aFecha(r.fecha) ?? sinAno(r.fecha, hoy),
				escrita = texto(r.fecha);
			return { fecha, hora: aHora(r.hora), ...(!fecha && escrita && { escrita }) };
		});
	// Si alguna fecha no se reconoce, manda el orden de UPC.
	if (registros.every((r) => r.fecha))
		registros.sort((a, b) => (b.fecha! + b.hora).localeCompare(a.fecha! + a.hora));
	return { faltas, dictadas, porcentaje, programadas, registros };
}
/** Con más de la cuarta parte de las clases perdidas, hay DPI: no se puede dar la última evaluación, pero el curso aún se puede aprobar. */
export const maximoFaltas = ({ programadas }: Faltas) =>
	programadas ? Math.floor(programadas * 0.25) : null;
export const enDpi = ({ dpi, faltas }: CursoCiclo) => {
	const maximo = faltas ? maximoFaltas(faltas) : null;
	return !!dpi || (maximo !== null && faltas!.faltas > maximo);
};

export type Semaforo = 'bien' | 'cuidado' | 'limite' | 'dpi';
/** Qué tan cerca está del DPI; `null` si UPC no dice cuántas clases hay. Avisa cuando queda la cuarta parte de lo permitido: 1 de 3, 2 de 7, 3 de 12. */
export function semaforo(curso: CursoCiclo): Semaforo | null {
	if (enDpi(curso)) return 'dpi';
	const maximo = curso.faltas && maximoFaltas(curso.faltas);
	if (!maximo) return null;
	const { faltas } = curso.faltas!;
	const quedan = maximo - faltas;
	if (!quedan) return 'limite';
	return faltas && quedan <= Math.max(1, Math.round(maximo / 4)) ? 'cuidado' : 'bien';
}

const aAvance = (nombre: string, v: unknown): Avance => {
	const x = objeto(v) ? v : {};
	return {
		nombre,
		cumplido: numero(x.cumplido) ?? 0,
		total: numero(x.aCumplir) ?? 0,
		porcentaje: Math.max(0, Math.min(100, Math.round(numero(x.porcentaje) ?? 0))),
	};
};
export function aSituacion(d: unknown): Situacion {
	if (!objeto(d)) throw new ErrorUpc('Mi UPC devolvió una respuesta que no reconozco.');
	const egreso: Fila = d.requisitosEgreso ?? {};
	const niveles = filas(d.asignaturasObligatorias ?? []).map((n) => {
		const final = /(\d{1,2})$/.exec(String(n.nivel));
		return {
			nivel: final && Number(final[1]) ? String(Number(final[1])) : 'Inicial',
			cursos: filas(n.asignaturas ?? []),
		};
	});
	const es = (c: Fila, estado: RegExp) => estado.test(String(c.estado));
	const ingles = aAvance('Inglés', egreso.nivelIngles);
	const resumen: Fila = d.resumenCumplimientoAsignaturasObligatorias ?? {};
	const obligatorias = niveles.flatMap((n) => n.cursos);
	const cumplidas = obligatorias.filter((c) => es(c, /^cumplid/i)).length;
	return {
		asignaturas: aAvance(
			'Asignaturas',
			objeto(resumen.asignaturas)
				? resumen.asignaturas
				: {
						cumplido: cumplidas,
						aCumplir: obligatorias.length,
						porcentaje: (100 * cumplidas) / (obligatorias.length || 1),
					}
		),
		creditos: aAvance('Créditos', resumen.creditos),
		electivos: aAvance('Electivos', d.resumenCumplimientoCreditosElectivos),
		ingles,
		egreso: [
			aAvance('Créditos extraacadémicos', egreso.actividadesExtraacademicas),
			{ ...ingles, nombre: 'Nivel de inglés' },
			aAvance('Prácticas preprofesionales', egreso.practicaPreProfesional),
		],
		niveles: niveles
			.filter((n) => n.cursos.length)
			.map(({ nivel, cursos }) => ({
				nivel,
				estado: cursos.every((c) => es(c, /^cumplid/i))
					? 'aprobado'
					: cursos.some((c) => es(c, /^matriculad/i))
						? 'en curso'
						: 'pendiente',
			})),
		malla: niveles.flatMap(({ nivel, cursos }) =>
			cursos.map((c) => ({
				codigo: String(c.codigo),
				nombre: enFrase(texto(c.curso) ?? String(c.codigo)),
				nivel,
				creditos: numero(c.creditos),
				nota: texto(typeof c.nota === 'number' ? String(c.nota) : c.nota),
				estado: texto(c.estado),
			}))
		),
	};
}

/** Une con «Y» u «O» solo delante de un código o de un número: hay cursos que llevan una «Y» en el nombre. */
const union = (letra: 'Y' | 'O') =>
	new RegExp(`\\s+${letra}\\s+(?=\\(*(?:[0-9A-Z]{4}\\d{4}|\\d+)\\s)`);
function aRequisito(c: Fila): Requisito[] {
	const cursos = filas(c.requisitos ?? []).map((r) => ({
		codigo: String(r.codigo),
		nombre: enFrase(texto(r.curso) ?? String(r.codigo)),
	}));
	// La lista trae los cursos; el texto, además, los créditos que se piden y si uno vale en lugar de otro.
	const escritos = (texto(c.requisitos_format) ?? '').split(union('Y')).map((grupo) =>
		grupo.split(union('O')).flatMap((opcion) => {
			const limpio = opcion.replace(/^[(\s]+/, '');
			const codigo = /^[0-9A-Z]{4}\d{4}(?=\s)/.exec(limpio)?.[0] ?? null;
			const nombre = limpio.slice(codigo?.length ?? 0).trim();
			// «6 IDIOMA INGLÉS» es el puntaje de un examen que vale igual que el curso de al lado.
			if (!nombre || /^\d+\s+idioma/i.test(nombre)) return [];
			return (
				cursos.find((x) => x.codigo === codigo) ?? {
					codigo,
					nombre: codigo ? nombre : nombre.replace(/\)+$/, ''),
				}
			);
		})
	);
	const leidos = new Set(escritos.flat().map((x) => x.codigo));
	return cursos.every((x) => leidos.has(x.codigo))
		? escritos.filter((x) => x.length)
		: cursos.map((x) => [x]);
}
export function aRequisitos(d: unknown): Record<string, Requisito[]> {
	if (!objeto(d)) throw new ErrorUpc('Mi UPC devolvió una respuesta que no reconozco.');
	return Object.fromEntries(
		filas(d.niveles)
			.flatMap((n) => filas(n.asignaturas ?? []))
			.map((c) => [String(c.codigo), aRequisito(c)])
	);
}

/** PR: académico, FE: feriado, CE: ceremonia. Los demás son notas al pie del calendario. */
export const aCalendario = (data: unknown): Fecha[] =>
	filas(data)
		.flatMap((x) => {
			const desde = aFecha(x.startDate),
				nombre = sinHtml(x.activity),
				periodo = x.PriorityStatus === 'PR' && texto(x.periodo);
			if (!desde || !nombre || !/^(PR|FE|CE)$/.test(x.PriorityStatus)) return [];
			return {
				nombre,
				desde,
				hasta: aFecha(x.endDate) ?? desde,
				feriado: x.PriorityStatus === 'FE',
				...(periodo && { periodo }),
			};
		})
		.sort((a, b) => a.desde.localeCompare(b.desde));

export const PAGO_SIN_NOMBRE = 'Pago pendiente';
/** UPC pone la carrera entre los textos de cada pago: no dice qué se paga, así que se salta. */
export const aPagos = (data: unknown, carrera = ''): Pago[] =>
	filas(data)
		.flatMap((g) => filas(g.clientes ?? []).flatMap((c) => filas(c.documentos ?? [])))
		.map((d) => {
			const monto = numero(d.totalFacturado) ?? numero(d.montoTotal) ?? 0;
			const nombre = (
				Array.isArray(d.descripcion) ? d.descripcion : [{ texto: d.descripcion }]
			)
				.map((x: Fila) => sinHtml(x?.texto))
				.find((x: string | null) => x && llave(x) !== llave(carrera));
			const cuota = texto(String(d.cuota ?? '')),
				numeroCuota = cuota && Number(cuota) ? String(Number(cuota)) : null;
			return {
				nombre: numeroCuota
					? `Cuota ${numeroCuota}`
					: nombre
						? enFrase(nombre)
						: PAGO_SIN_NOMBRE,
				vence: aFecha(d.fechaVencimiento),
				monto: `${texto(d.simboloMoneda) ?? 'S/'} ${monto.toFixed(2).replace(/\B(?=(\d{3})+(?=\.))/g, ',')}`,
				cuota: numeroCuota,
			};
		})
		.sort((a, b) => (a.vence ?? '9').localeCompare(b.vence ?? '9'));

/** Sin los céntimos cuando son cero: S/ 1,250. */
export const montoCorto = (p: Pago) => p.monto.replace(/\.00$/, '');
export const aTramites = (data: unknown): Tramite[] =>
	filas((objeto(data) ? data.solicitudes : data) ?? []).map((t) => ({
		nombre: sinHtml(t.tramite_titulo) ?? sinHtml(t.tramite_nombre) ?? 'Trámite',
		estado: sinHtml(t.tramite_estado_des) ?? 'En proceso',
		pedido: aFecha(t.fecha_creacion),
	}));

export const aReservas = (data: unknown): Reserva[] =>
	filas(data ?? [])
		.filter((r) => r.estado !== 'Eliminado')
		.map((r) => ({
			nombre: sinHtml(r.recurso) ?? sinHtml(r.tipo_recurso) ?? 'Reserva',
			lugar: sinHtml(r.ubicacion),
			cuando: `${texto(r.fecha) ?? ''}, ${String(r.hora_inicio ?? '').slice(0, 5)} a ${String(r.hora_final ?? '').slice(0, 5)}`,
			estado: texto(r.estado) ?? 'Pendiente',
		}));

export const aAvisos = (data: unknown): Aviso[] =>
	filas(data ?? []).flatMap((a) => {
		const titulo = sinHtml(a.titulo);
		return titulo ? { titulo, texto: sinHtml(a.descripcion), url: enlace(a.url) } : [];
	});

/** Primero los destacados por UPC; después el resto del catálogo, sin repetir. */
export function aServicios(data: unknown): Servicio[] {
	if (!objeto(data)) throw new ErrorUpc('Mi UPC devolvió una respuesta que no reconozco.');
	const todos = [
		...filas(data.home ?? []),
		...filas(data.internal ?? []).flatMap((s) =>
			filas(s.categorias ?? []).flatMap((c) => filas(c.servicios ?? []))
		),
	];
	const vistos = new Map<string, Servicio>();
	for (const s of todos) {
		const nombre = sinHtml(s.nombre),
			url = enlace(s.url);
		if (nombre && url && !vistos.has(nombre.toLowerCase()))
			vistos.set(nombre.toLowerCase(), { nombre, url });
	}
	return [...vistos.values()];
}

/** "7:30 PM" y "19:30:00" pasan a "19:30". */
function aHora(v: unknown) {
	const h = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?/i.exec(texto(v) ?? '');
	if (!h) return null;
	const n = (Number(h[1]) % (h[3] ? 12 : 24)) + (/p/i.test(h[3] ?? '') ? 12 : 0);
	return `${dos(String(n))}:${h[2]}`;
}
/** El rol de exámenes, con la misma forma que las clases para que entren juntos en el horario. */
export const aExamenes = (data: unknown): Clase[] =>
	filas(data ?? []).flatMap((r) =>
		filas(r.rol ?? []).flatMap((modulo) =>
			filas(modulo.lista_examenes ?? []).flatMap((dia) =>
				filas(dia.examenes ?? []).flatMap((x) => {
					const fecha = aFecha(dia.fecha_formateada),
						inicio = aHora(x.hora_inicio);
					if (!fecha || !inicio) return [];
					return {
						fecha,
						inicio,
						fin: aHora(x.hora_fin) ?? inicio,
						curso: enFrase(texto(x.curso) ?? 'Curso sin nombre'),
						aula: texto(x.aula),
						edificio: texto(x.edificio),
						campus: texto(x.campus),
						modalidad: texto(x.medio),
						examen: enFrase(texto(x.tipo_prueba) ?? 'Examen'),
					};
				})
			)
		)
	);
/** El horario con los exámenes. Si uno cae en la hora de clase del mismo curso, queda solo el examen. */
export function conExamenes(horario: Horario | undefined, examenes: Clase[] = []) {
	if (!horario || !examenes.length) return horario;
	const clases = horario.clases.filter(
		(c) =>
			!examenes.some(
				(x) =>
					x.fecha === c.fecha &&
					mismoCurso(x.curso, c.curso) &&
					x.inicio < c.fin &&
					c.inicio <= x.fin
			)
	);
	return {
		...horario,
		clases: [...clases, ...examenes].sort((a, b) =>
			(a.fecha + a.inicio).localeCompare(b.fecha + b.inicio)
		),
	};
}
/** "Examen final de Cálculo II", o el nombre del curso si es una clase. */
export const tituloDe = (c: Clase) => (c.examen ? `${c.examen} de ${c.curso}` : c.curso);
export const sedeEn = (campus: string) => enNombre(campus.replace(/^(campus|sede)\s+/i, ''));
/** "A-304, Monterrico", o "Virtual" si no tiene aula. */
export const lugarDe = (c: Clase) =>
	c.aula
		? [c.aula, c.campus && sedeEn(c.campus)].filter(Boolean).join(', ')
		: c.modalidad
			? enFrase(c.modalidad)
			: 'Sin aula asignada';
/** La letra del pabellón, solo si UPC la dice: "PABELLÓN A" o "A". */
export const pabellonDe = (c: Clase) =>
	/^(?:(?:edificio|pabell[oó]n)\s+)?([A-Z])$/i
		.exec(c.edificio?.trim() ?? '')?.[1]
		.toUpperCase() ?? null;

/** Cada dato se lee por separado: si uno falla, los demás llegan igual. `fallas` dice cuáles no. */
export async function leerCiclo(a: Acceso, p: Fila): Promise<{ ciclo: Ciclo; fallas: string[] }> {
	const dato = async (
		ruta: string,
		params: Record<string, string>,
		opciones?: Parameters<typeof leer>[4]
	) => (await leer(a, ruta, params, false, opciones)).datos;
	const nada = (b: Fila) => (Array.isArray(b.data) ? !b.data.length : b.data === null);

	const leerCursos = async () => {
		const base = {
			CodLineaNegocio: p.codLineaNegocio,
			CodModalEst: p.codModalidadEstActual,
			CodUsuario: a.codigo,
			CodAlumno: p.codAlumno,
			CodigoNivel: p.codNivel,
			idBanner: p.idBanner,
		};
		const data = await dato('/Cursos/v1/MisCursos', {
			CodModalEst: p.codModalidadEstActual,
			CodUsuario: a.codigo,
			CodAlumno: p.codAlumno,
			CodPeriodo: p.codPeriodoBanner,
			CodigoNivel: p.codNivel,
			CodigoPrograma: p.codPrograma,
			IDBanner: p.idBanner,
			PIDM: p.pidm,
		});
		const periodo = new Map(
			filas(data).map((x) => [String(x.curso?.codCurso), String(x.curso?.periodo)])
		);
		return Promise.all(
			aCursos(data).map(async (c): Promise<CursoCiclo> => {
				const params = {
					...base,
					CodCurso: c.codigo,
					CodPeriodo: periodo.get(c.codigo) ?? p.codPeriodoBanner,
				};
				const [notas, faltas] = await Promise.allSettled([
					dato(
						'/Cursos/v1/Detalle_Curso',
						{ ...params, Seccion: c.seccion },
						{ sinDatos: (b) => b.error?.codigo_error === 'CURSOSNOTAS3' }
					),
					dato('/Cursos/v1/Inasistencias_Alumno', params, {
						sinDatos: (b) => b.error?.codigo_error === 'CURSOSINASIS3',
					}),
				]);
				return {
					...c,
					...(notas.status === 'fulfilled' && {
						notas: aEvaluaciones(notas.value),
						dpi: esDpi(notas.value),
					}),
					...(faltas.status === 'fulfilled' && { faltas: aFaltas(faltas.value) }),
				};
			})
		);
	};

	const lecturas: { [K in keyof Ciclo]-?: () => Promise<Ciclo[K]> } = {
		cursos: leerCursos,
		situacion: async () =>
			aSituacion(
				await dato('/Cursos/v1/Situacion_Academica', {
					idBanner: p.idBanner,
					codNivel: p.codNivel,
					codPrograma: p.codPrograma,
					codPeriodo: p.codPeriodoBannerCatalogo,
					codPeriodoActual: p.codPeriodoBanner,
					PIDM: p.pidm,
				})
			),
		requisitos: async () =>
			aRequisitos(
				await dato('/Cursos/v1/Malla_Curricular_Alumno', {
					codNivel: p.codNivel,
					codPrograma: p.codPrograma,
					codPeriodo: p.codPeriodoBannerCatalogo,
				})
			),
		calendario: async () =>
			aCalendario(
				await dato('/Informativos/v1/CalendarioAcademico', {
					cod_modalidad: p.codModalidadEstActual,
					periodo: p.codPeriodoBanner,
				})
			),
		pagos: async () =>
			aPagos(
				(await dato(`/Pagos/v1/MisPagosInterna/${a.codigo}`, {}, { sinDatos: nada })) ?? [],
				texto(p.desPrograma) ?? ''
			),
		tramites: async () =>
			aTramites(
				await dato(
					'/api/v1/tramites/solicitudes',
					{
						estado: 'PENDING_PAYMENT,COMPLETED_PENDING_DOWNLOAD,PAYMENT_CONFIRMED,GENERATING_DOCUMENT',
					},
					{ origen: API_TRAMITES, sinDatos: nada }
				)
			),
		reservas: async () =>
			aReservas(
				await dato(
					'/Reservas/v1/obtener_reservas_v2',
					{ pidm_estudiante: p.pidm, fecha: aIso(new Date()).replace(/-/g, '') },
					{ sinDatos: nada }
				)
			),
		avisos: async () =>
			aAvisos(
				await dato(
					'/Informativos/v1/Gestor/Avisos',
					{
						cod_modalidad: p.codModalidadEstActual,
						cod_campus: p.codCampus,
						facultad: p.facultadId,
						cod_carrera: p.codProductoActual,
						status: p.status,
						cod_alumno: a.codigo,
						ciclo: p.ciclo,
					},
					{ sinDatos: nada }
				)
			),
		examenes: async () =>
			aExamenes(
				await dato(
					'/RolExamenes/v1/RolExamen',
					{
						CodigoNivel: p.codNivel,
						CodigoPeriodo: p.codPeriodoBanner,
						PIDM: p.pidm,
						CodModalEst: p.codModalidadEstActual,
					},
					{ sinDatos: nada }
				)
			),
		servicios: async () =>
			aServicios(
				await dato('/Masservicios/v1/GestorServicios', {
					cod_modalidad: p.codModalidadEstActual,
					cod_campus: p.codCampus,
					cod_facultad: p.facultadId,
					cod_carrera: p.codProductoActual,
					cod_alumno: a.codigo,
					status: p.status,
				})
			),
	};
	const claves = Object.keys(lecturas) as (keyof Ciclo)[];
	const r = await Promise.allSettled(claves.map((k) => lecturas[k]()));
	const ciclo: Ciclo = {};
	const fallas: string[] = [];
	r.forEach((x, i) => {
		if (x.status === 'fulfilled') Object.assign(ciclo, { [claves[i]]: x.value });
		else fallas.push(claves[i]);
	});
	return { ciclo, fallas };
}

// --- Cálculos de pantalla ---

/** La nota como número; el DPI vale 0. */
const valorDe = ({ nota }: { nota: string | null }) => (esDpiLaNota({ nota }) ? 0 : numero(nota));
/** Los puntos que una evaluación suma a la nota final. */
export function aportaDe(n: Evaluacion) {
	const valor = valorDe(n);
	return valor === null ? null : (valor * n.peso) / 100;
}
/** Con dos decimales y hacia abajo: 12.499 no puede verse como 12.50. */
export const enPuntos = (x: number) => (Math.floor(x * 100 + 1e-6) / 100).toFixed(2);

/** Promedio con lo publicado, los puntos ya ganados de los 20 y lo que hace falta en lo que queda. El DPI vale 0; con otra nota en letras (NR) no se calcula: UPC decide cuánto vale. */
export function promedio(notas: Evaluacion[], meta: number) {
	let suma = 0,
		hecho = 0,
		resta = 0;
	for (const { peso, nota } of notas) {
		const n = valorDe({ nota });
		if (nota !== null && n === null) return { va: null, ganados: null, necesita: null };
		if (n === null) resta += peso;
		else {
			suma += n * peso;
			hecho += peso;
		}
	}
	const total = hecho + resta;
	// Si los pesos publicados no suman 100, falta alguna evaluación y la cuenta saldría mal.
	const completo = Math.abs(total - 100) < 1;
	return {
		va: hecho ? suma / hecho : null,
		ganados: completo ? suma / total : null,
		necesita: resta && completo ? Math.max(0, (meta * total - suma) / resta) : null,
	};
}

/** Se aprueba con 13, pero UPC redondea el promedio final: 12.5 alcanza y 12.49 no. */
export const NOTA_APROBATORIA = 12.5;
/** El margen es por los decimales: 12.5 puede salir como 12.499999999. */
export const aprueba = (promedio: number) => promedio > NOTA_APROBATORIA - 1e-9;
const conNota = (c: CursoCiclo) => !!c.notas?.some((n) => n.nota !== null);
/** Qué parte del curso ya tiene nota, de 0 a 1. */
export function evaluadoDe(notas: Evaluacion[]) {
	const total = notas.reduce((x, n) => x + n.peso, 0);
	return total ? notas.reduce((x, n) => x + (n.nota === null ? 0 : n.peso), 0) / total : 0;
}

export const minutosDe = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
const DESPUES = 3;
/** La clase de hoy que está en curso o la siguiente; si ya no hay, la primera de los próximos días. `despues`: las que vienen tras ella. */
export function proximaClase(clases: Clase[], ahora: Date) {
	const hoy = aIso(ahora),
		minuto = ahora.getHours() * 60 + ahora.getMinutes();
	const i = clases.findIndex(
		(c) => c.fecha > hoy || (c.fecha === hoy && minutosDe(c.fin) > minuto)
	);
	if (i < 0) return null;
	const clase = clases[i];
	const faltan = clase.fecha === hoy ? minutosDe(clase.inicio) - minuto : null;
	return { clase, faltan, despues: clases.slice(i + 1, i + 1 + DESPUES) };
}
/** Las clases a las que sí hay que ir: un feriado las quita, menos los exámenes. */
export const sinFeriados = ({ clases, feriados }: Horario) =>
	clases.filter((c) => !feriados[c.fecha] || c.examen);
/** La última que tuvo un curso, si ya no le queda ninguna ni un examen. UPC conserva las pasadas todo el ciclo. */
export const claseFinal = (clases: Clase[], ahora: Date) =>
	proximaClase(clases, ahora) ? null : (clases.at(-1) ?? null);
export const diasHasta = (iso: string, ahora: Date) =>
	Math.round((deIso(iso).getTime() - deIso(aIso(ahora)).getTime()) / 864e5);
/** "Hoy", "Mañana" o "En 5 días". */
export const enDias = (n: number) => (n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : `En ${n} días`);
export const enTiempo = (minutos: number) =>
	minutos < 60
		? `${minutos} min`
		: `${Math.floor(minutos / 60)} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`;

/** "202620" pasa a "2026-2". */
export const cicloDe = (periodo: string) => {
	const n = /^(\d{4})(\d{2})$/.exec(periodo);
	return n ? `${n[1]}-${n[2].replace(/0$/, '')}` : periodo;
};

const MES =
	'enero febrero marzo abril mayo junio julio agosto setiembre octubre noviembre diciembre'.split(
		' '
	);
/** "Jueves 15" */
export const diaEscrito = (d: Date) => `${DIAS[d.getDay()]} ${d.getDate()}`;
/** "Jueves 15 de octubre" */
export const fechaEscrita = (d: Date) => `${diaEscrito(d)} de ${MES[d.getMonth()]}`;
/** "22 de diciembre de 2026" */
export const fechaConAno = (d: Date) =>
	`${d.getDate()} de ${MES[d.getMonth()]} de ${d.getFullYear()}`;
/** "23 de octubre" */
export const fechaCuota = (iso: string) => {
	const d = deIso(iso);
	return `${d.getDate()} de ${MES[d.getMonth()]}`;
};
/** "dic" */
export const mesCorto = (d: Date) => MESES[d.getMonth()];
/** "14 al 30 de diciembre" o "30 nov al 13 dic" */
export const entreFechas = ([desde, hasta]: [string, string]) => {
	const a = deIso(desde),
		b = deIso(hasta);
	return a.getMonth() === b.getMonth()
		? `${a.getDate()} al ${fechaCuota(hasta)}`
		: `${a.getDate()} ${mesCorto(a)} al ${b.getDate()} ${mesCorto(b)}`;
};

/** Cuánto cambió el promedio de un ciclo desde el anterior que tiene uno: los talleres se saltan. Los ciclos llegan del más nuevo al más antiguo. */
export function cambioDePromedio(periodos: Pick<Periodo, 'periodo' | 'promedio'>[], i: number) {
	const ahora = periodos[i].promedio,
		antes = periodos.slice(i + 1).find((p) => p.promedio !== null);
	return ahora === null || !antes
		? null
		: { cambio: Math.round((ahora - antes.promedio!) * 100) / 100, desde: antes.periodo };
}

export type EstadoCurso = 'aprobado' | 'en curso' | 'pendiente';
/** `reciente`: ya tiene nota aprobatoria, pero UPC todavía no lo suma a la malla. */
export type CursoDeMalla = CursoMalla & { va: EstadoCurso; reciente?: boolean };
/** La malla de UPC deja en «Pendiente» lo que se lleva en el ciclo hasta que lo cierra: se completa con la matrícula y el historial. */
export function mallaAlDia(
	malla: CursoMalla[],
	inscritos: CursoCiclo[] = [],
	historial: Programa[] = []
): CursoDeMalla[] {
	const llevados = historial.flatMap(({ periodos }) =>
		periodos.flatMap(({ periodo, cursos }) => cursos.map((c) => ({ ...c, periodo })))
	);
	return malla.map((c) => {
		if (/^cumplid/i.test(c.estado ?? '')) return { ...c, va: 'aprobado' };
		const es = (x: { codigo: string; nombre: string }) =>
			x.codigo === c.codigo || mismoCurso(x.nombre, c.nombre);
		// Los ciclos van del más nuevo al más antiguo: el primero es la última vez que se llevó.
		const ultimo = llevados.find(es);
		if (/^aprobad/i.test(ultimo?.estado ?? ''))
			return { ...c, nota: c.nota ?? ultimo!.nota, va: 'aprobado', reciente: true };
		const ahora = inscritos.find(es);
		const jalado =
			ultimo?.periodo === ahora?.periodo && /^desaprobad/i.test(ultimo?.estado ?? '');
		return {
			...c,
			va:
				(ahora || /^matriculad/i.test(c.estado ?? '')) && !jalado
					? 'en curso'
					: 'pendiente',
		};
	});
}

/** Cómo va un requisito: la opción más avanzada de las que valen. */
export function comoVa(requisito: Requisito, malla: CursoDeMalla[], s: Situacion) {
	const listo = (a?: Avance) => !!a?.total && a.cumplido >= a.total;
	const opciones = requisito.map(({ codigo, nombre }) => {
		const curso = malla.find((c) => c.codigo === codigo);
		if (curso) return { va: curso.va, detalle: nivelEscrito(curso.nivel) };
		const pide = /^(\d+)\s+cr[eé]ditos/i.exec(nombre);
		const tienes = s.creditos.cumplido + s.electivos.cumplido;
		const va: EstadoCurso = (
			pide
				? tienes >= Number(pide[1])
				: listo(
						/ingl[eé]s/i.test(nombre)
							? s.ingles
							: /pr[aá]ctica/i.test(nombre)
								? s.egreso.find((e) => /pr[aá]ctica/i.test(e.nombre))
								: undefined
					)
		)
			? 'aprobado'
			: 'pendiente';
		return { va, detalle: pide ? `Llevas ${tienes}` : null };
	});
	const mejor =
		opciones.find((o) => o.va === 'aprobado') ??
		opciones.find((o) => o.va === 'en curso') ??
		opciones[0];
	return { nombre: requisito.map((r) => r.nombre).join(' o '), ...mejor };
}
export const nivelEscrito = (nivel: string) =>
	nivel === 'Inicial' ? 'Nivel inicial' : `Nivel ${nivel}`;

/** Al cerrar el ciclo UPC deja los cursos, pero vacía sus notas y su asistencia: quedan las últimas que se leyeron. */
export function conservar(antes: CursoCiclo[] = [], ahora: CursoCiclo[]): CursoCiclo[] {
	if (!ahora.length) return antes;
	return ahora.map((c) => {
		const previo = antes.find((a) => a.codigo === c.codigo && a.periodo === c.periodo);
		return {
			...c,
			...(previo &&
				!conNota(c) &&
				conNota(previo) && {
					notas: previo.notas,
					dpi: previo.dpi,
				}),
			...(previo?.faltas && !c.faltas && { faltas: previo.faltas }),
		};
	});
}

/** «La última fue el jueves 10 de diciembre.» */
export const cuandoAcabo = ({ fecha, examen }: Clase, ahora: Date) =>
	`${examen ? 'Tu último examen' : 'La última'} fue ${fecha === aIso(ahora) ? 'hoy' : `el ${fechaEscrita(deIso(fecha)).toLowerCase()}`}.`;

/** La nota final de inglés sale unos días después de la última clase. */
const ESPERA_INGLES = 7;
/** Con cuánto terminó un curso, o `null` si sigue. La nota final está en el historial; la de inglés, en WeTalk. `clases`: `null` si no se sabe cuándo toca. */
export function cierreDe(
	curso: CursoCiclo,
	clases: Clase[] | null,
	ahora: Date,
	historial: Programa[] = []
): Cierre | null {
	if (clases && proximaClase(clases, ahora)) return null;
	if (esIngles(curso.nombre)) {
		const ultima = clases?.at(-1)?.fecha;
		if (ultima && sumarDias(ultima, ESPERA_INGLES) > aIso(ahora)) return null;
		const notas = curso.notas ?? [];
		const { va } = promedio(notas, NOTA_APROBATORIA);
		const completo = !!ultima && va !== null && notas.every((n) => n.nota !== null);
		// Como los demás cursos, en enteros: UPC redondea y 12.5 es 13. Si WeTalk todavía no publica la final, se calcula.
		const final = curso.notaFinal ?? (completo ? va : null);
		const nota = final === null ? null : Math.round(final + 1e-9);
		return nota === null ? null : { nota, aprobado: aprueba(nota) };
	}
	const suyo = historial
		.flatMap((p) => p.periodos)
		.filter((p) => p.periodo === curso.periodo)
		.flatMap((p) => p.cursos)
		.find((c) => c.codigo === curso.codigo);
	const nota = numero(suyo?.nota);
	return nota === null || !/^(des)?aprobad/i.test(suyo!.estado ?? '')
		? null
		: { nota, aprobado: /^aprobad/i.test(suyo!.estado!) };
}

/** `null` si no se sabe: falta leer el horario, o el calendario del aula no trae las de inglés. */
export function clasesDe({ nombre }: Pick<CursoCiclo, 'nombre'>, horario?: Horario) {
	const suyas = horario && sinFeriados(horario).filter((x) => mismoCurso(x.curso, nombre));
	return !suyas || (esIngles(nombre) && !suyas.length) ? null : suyas;
}

// En 2026-2 UPC cerró el ciclo 5 días después de la última fecha de su calendario, y 10 después de la última clase.
// shortcut: solo se vio ese cierre; revisar los dos plazos cuando se vea uno de verano.
const TRAS_EL_CALENDARIO = 5 + 7;
const TRAS_LAS_CLASES = 10 + 7;
type DelCiclo = { ciclo?: Ciclo; horario?: Horario; historial?: Programa[] };
/** Si ya pasó una semana desde que UPC cerró un ciclo. El día sale de las fechas de UPC y no de cuándo se abre la app: es igual en cualquier teléfono. */
function yaPaso(periodo: string | null, datos: DelCiclo, ahora: Date) {
	const suyo = (datos.historial ?? [])
		.flatMap((p) => p.periodos)
		.find((p) => p.periodo === periodo);
	// Cerró cuando publica el promedio del ciclo: las notas finales salen unos días antes.
	const cerro =
		suyo && (suyo.sinPublicar ? suyo.sinPublicar === 'no cuenta' : suyo.promedio !== null);
	if (!cerro) return false;
	const { fecha, espera } = finDe(periodo, datos);
	// Sin ninguna fecha, es que el calendario y el horario ya son de otro ciclo.
	return !fecha || sumarDias(fecha, espera) <= aIso(ahora);
}
/** La última fecha de un ciclo en el calendario de UPC o, si falta, la de su última clase; y cuántos días después se van los cursos. */
function finDe(periodo: string | null, { ciclo, horario }: DelCiclo) {
	const ultimo = (fechas: string[]) => fechas.reduce((max, f) => (f > max ? f : max), '');
	const fin = ultimo(
		(ciclo?.calendario ?? []).filter((f) => f.periodo === periodo).map((f) => f.hasta)
	);
	if (fin) return { fecha: fin, espera: TRAS_EL_CALENDARIO };
	const clase = ultimo(
		(ciclo?.cursos ?? [])
			.filter((c) => c.periodo === periodo)
			.flatMap((c) => clasesDe(c, horario) ?? [])
			.map((c) => c.fecha)
	);
	return { fecha: clase, espera: TRAS_LAS_CLASES };
}
/** Los cursos que se muestran: los de un ciclo que ya pasó se van aunque UPC todavía los mande. `terminado`: no queda ninguno, y `fin` es el último día que tuvo ese ciclo. */
export function cursosDeAhora(datos: DelCiclo, ahora: Date) {
	const todos = datos.ciclo?.cursos;
	const cursos = (todos ?? []).filter((c) => !yaPaso(c.periodo, datos, ahora));
	const estudio = !!todos?.length || !!datos.historial?.some((p) => p.periodos.length);
	const terminado = !!todos && !cursos.length && estudio;
	const fin = terminado
		? (todos
				.map((c) => finDe(c.periodo, datos).fecha)
				.sort()
				.at(-1) ?? '')
		: '';
	return { cursos, terminado, fin };
}
/** Un nivel de inglés se va el mismo día que los cursos de su ciclo. Si acaba después que ellos, se ve hasta dos semanas después de su última clase. */
export function inglesSeVe(
	clases: Clase[] | null,
	cierre: Cierre | null,
	{ cursos, fin }: Pick<ReturnType<typeof cursosDeAhora>, 'cursos' | 'fin'>,
	horario: Horario | undefined,
	ahora: Date
) {
	const ultima = clases?.at(-1)?.fecha;
	// Sin fechas, hasta que se lean: solo se sabe que acabó si ya tiene nota final.
	if (!ultima) return !cierre;
	if (cierre && ultima <= fin) return false;
	return (
		sumarDias(ultima, 2 * ESPERA_INGLES) > aIso(ahora) ||
		cursos.some((c) => {
			const primera = clasesDe(c, horario)?.[0]?.fecha;
			return !!primera && primera <= ultima;
		})
	);
}

/** Notas que salieron desde la última lectura, para avisarlas en Inicio. */
export function notasNuevas(antes: CursoCiclo[] | undefined, ahora: CursoCiclo[] | undefined) {
	if (!antes || !ahora) return [];
	return ahora.flatMap((c) => {
		const previas = antes.find((a) => a.codigo === c.codigo)?.notas;
		if (!previas) return [];
		// Puede haber dos evaluaciones con el mismo nombre: se comparan por su lugar en la lista.
		return (c.notas ?? []).flatMap((n, i) =>
			n.nota !== null && (previas[i]?.nombre !== n.nombre || previas[i].nota !== n.nota)
				? {
						titulo: `Nueva nota en ${c.nombre}`,
						texto: `${n.nombre}: ${n.nota}`,
						curso: c.nombre,
					}
				: []
		);
	});
}

/** Un nombre sin tildes, mayúsculas ni signos, para comparar. */
export const llave = (v: string) =>
	v
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
/** Cada palabra por separado: «rojas ana» y «ana rojas» encuentran lo mismo. */
export const coincide = (texto: string, busca: string) => {
	const donde = llave(texto);
	return llave(busca)
		.split(' ')
		.every((p) => donde.includes(p));
};
/** Une un curso de Mi UPC con el suyo en el aula virtual: los dos sistemas usan códigos distintos. */
export const mismoCurso = (a: string, b: string) => llave(a) === llave(b);
export const esIngles = (nombre: string) => /^ingles\b/.test(llave(nombre));
/** Primero los de la carrera, después los electivos (los que no están en la malla obligatoria) y al final los de inglés. */
export function enOrden<C extends { nombre: string }>(cursos: C[], malla: CursoMalla[] = []) {
	const obligatorios = new Set(malla.map((c) => llave(c.nombre)));
	const lugar = ({ nombre }: C) =>
		esIngles(nombre) ? 2 : malla.length && !obligatorios.has(llave(nombre)) ? 1 : 0;
	return [...cursos].sort((a, b) => lugar(a) - lugar(b));
}
/** Los cursos en un orden que no cambia entre lecturas: su lugar decide el color de cada uno. */
export function cursosConocidos(cursos: { nombre: string }[] = [], clases: Clase[] = []) {
	const unicos = (nombres: string[]) => [...new Set(nombres.map(llave))].sort();
	return [
		...new Set([...unicos(cursos.map((c) => c.nombre)), ...unicos(clases.map((c) => c.curso))]),
	];
}
/** Los cursos ya pasados o por llevar toman los colores que quedan libres en su grupo, sin mover los de este ciclo. */
export function conOtrosCursos(conocidos: string[], nombres: string[], colores: number) {
	const todos = [...conocidos];
	const suyos = [...new Set(nombres.map(llave))];
	const usados = new Set(
		suyos.flatMap((n) => (todos.includes(n) ? todos.indexOf(n) % colores : []))
	);
	for (const n of suyos.filter((x) => !conocidos.includes(x))) {
		// Un hueco salta el color que ya lleva otro del grupo.
		while (usados.size < colores && usados.has(todos.length % colores)) todos.push('');
		usados.add(todos.length % colores);
		todos.push(n);
	}
	return todos;
}
/** El color que le toca. Solo se repiten si hay más cursos que colores; uno desconocido va en el último, el gris. */
export function lugarDeColor(curso: string, conocidos: string[], colores: number) {
	const i = conocidos.indexOf(llave(curso));
	return i < 0 ? colores - 1 : i % colores;
}
