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
	texto,
	type Acceso,
	type Clase,
	type Fila,
	type Horario,
} from './miupc.ts';

export type Evaluacion = { nombre: string; peso: number; nota: string | null };
export type Faltas = { faltas: number; dictadas: number; porcentaje: number | null };
export type CursoCiclo = {
	codigo: string;
	seccion: string;
	nombre: string;
	modalidad: string | null;
	creditos: number | null;
	profesor: string | null;
	correoProfesor: string | null;
	/** Como lo escribe UPC: 202620. */
	periodo: string | null;
	/** Sin definir: no se pudo leer. Vacía: UPC todavía no publica notas. */
	notas?: Evaluacion[];
	/** null: UPC no registra asistencia en este curso. */
	faltas?: Faltas | null;
};
export type Avance = { nombre: string; cumplido: number; total: number; porcentaje: number };
export type Nivel = { nivel: string; estado: 'aprobado' | 'en curso' | 'pendiente' };
export type CursoMalla = {
	nombre: string;
	nivel: string;
	creditos: number | null;
	nota: string | null;
	estado: string | null;
};
export type Situacion = {
	creditos: Avance;
	electivos: Avance;
	ingles: Avance;
	egreso: Avance[];
	niveles: Nivel[];
	malla: CursoMalla[];
};
export type Fecha = { nombre: string; desde: string; hasta: string; feriado: boolean };
export type Pago = { nombre: string; vence: string | null; monto: string; cuota: string | null };
export type Tramite = { nombre: string; estado: string; pedido: string | null };
export type Reserva = { nombre: string; lugar: string | null; cuando: string; estado: string };
export type Aviso = { titulo: string; texto: string | null; url: string | null };
export type Servicio = { nombre: string; url: string };
export type Ciclo = {
	cursos?: CursoCiclo[];
	situacion?: Situacion;
	calendario?: Fecha[];
	pagos?: Pago[];
	tramites?: Tramite[];
	reservas?: Reserva[];
	avisos?: Aviso[];
	servicios?: Servicio[];
	examenes?: Clase[];
};

const dos = (n: string) => n.padStart(2, '0');
/** UPC escribe las fechas de varias formas según el servicio. */
export function aFecha(v: unknown): string | null {
	const s = typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
	const a = /^(\d{4})-?(\d{2})-?(\d{2})(?!\d)/.exec(s);
	if (a) return `${a[1]}-${a[2]}-${a[3]}`;
	const b = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s);
	return b ? `${b[3]}-${dos(b[2])}-${dos(b[1])}` : null;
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

export const aCursos = (data: unknown): CursoCiclo[] =>
	filas(data)
		.filter((x) => objeto(x.curso) && texto(x.curso.codCurso))
		.map(({ curso: c, profe }) => {
			const lista = Array.isArray(profe) ? profe.filter(objeto) : [];
			const p = lista.find((x) => /^(s|si|sí|y|true|1)$/i.test(String(x.docentePrincipal)));
			const docente = p ?? lista[0];
			const nombre = [docente?.nombresDocente, docente?.apellidosDocente]
				.map(texto)
				.filter(Boolean)
				.join(' ');
			return {
				codigo: String(c.codCurso),
				seccion: String(c.seccion ?? ''),
				nombre: enFrase(texto(c.descEspecialCurso) ?? String(c.codCurso)),
				modalidad: texto(c.modalidad),
				creditos: numero(c.creditos),
				profesor: nombre ? enNombre(nombre) : null,
				correoProfesor: texto(docente?.emailDocente),
				periodo: texto(String(c.periodo ?? '')),
			};
		});

export const aEvaluaciones = (data: unknown): Evaluacion[] =>
	objeto(data)
		? filas(data.notas).flatMap((n) => {
				const peso = numero(String(n.pesoPonderado ?? '').replace('%', ''));
				// Sin peso es una fila de resumen, como el promedio: no cuenta para calcular.
				if (!peso) return [];
				return {
					nombre: enFrase(texto(n.desTipoPrueba) ?? String(n.codTipoPrueba ?? 'Nota')),
					peso,
					nota: texto(typeof n.nota === 'number' ? String(n.nota) : n.nota),
				};
			})
		: [];

export function aFaltas(data: unknown): Faltas | null {
	if (!objeto(data)) return null;
	const faltas = numero(data.clasesInasistidas),
		dictadas = numero(data.clasesDictadas) ?? numero(data.clasesProgramadas);
	if (faltas === null || dictadas === null) return null;
	const porcentaje = numero(String(data.porcentajeInasistidas ?? '').replace('%', ''));
	return { faltas, dictadas, porcentaje };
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
	return {
		creditos: aAvance('Créditos', d.resumenCumplimientoAsignaturasObligatorias?.creditos),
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
				nombre: enFrase(texto(c.curso) ?? String(c.codigo)),
				nivel,
				creditos: numero(c.creditos),
				nota: texto(typeof c.nota === 'number' ? String(c.nota) : c.nota),
				estado: texto(c.estado),
			}))
		),
	};
}

/** PR: académico, FE: feriado, CE: ceremonia. Los demás son notas al pie del calendario. */
export const aCalendario = (data: unknown): Fecha[] =>
	filas(data)
		.flatMap((x) => {
			const desde = aFecha(x.startDate),
				nombre = sinHtml(x.activity);
			if (!desde || !nombre || !/^(PR|FE|CE)$/.test(x.PriorityStatus)) return [];
			return {
				nombre,
				desde,
				hasta: aFecha(x.endDate) ?? desde,
				feriado: x.PriorityStatus === 'FE',
			};
		})
		.sort((a, b) => a.desde.localeCompare(b.desde));

export const aPagos = (data: unknown): Pago[] =>
	filas(data)
		.flatMap((g) => filas(g.clientes ?? []).flatMap((c) => filas(c.documentos ?? [])))
		.map((d) => {
			const monto = numero(d.totalFacturado) ?? numero(d.montoTotal) ?? 0;
			const nombre = Array.isArray(d.descripcion)
				? d.descripcion.map((x: Fila) => sinHtml(x?.texto)).find(Boolean)
				: sinHtml(d.descripcion);
			const cuota = texto(String(d.cuota ?? '')),
				numeroCuota = cuota && Number(cuota) ? String(Number(cuota)) : null;
			return {
				nombre: numeroCuota
					? `Cuota ${numeroCuota}`
					: nombre
						? enFrase(nombre)
						: 'Pago pendiente',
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
					...(notas.status === 'fulfilled' && { notas: aEvaluaciones(notas.value) }),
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
		calendario: async () =>
			aCalendario(
				await dato('/Informativos/v1/CalendarioAcademico', {
					cod_modalidad: p.codModalidadEstActual,
					periodo: p.codPeriodoBanner,
				})
			),
		pagos: async () =>
			aPagos(
				(await dato(`/Pagos/v1/MisPagosInterna/${a.codigo}`, {}, { sinDatos: nada })) ?? []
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

/** Promedio con lo publicado y lo que hace falta en lo que queda. Con una nota en letras (NR, DPI) no se calcula: UPC decide cuánto vale. */
export function promedio(notas: Evaluacion[], meta: number) {
	let suma = 0,
		hecho = 0,
		resta = 0;
	for (const { peso, nota } of notas) {
		const n = numero(nota);
		if (nota !== null && n === null) return { va: null, necesita: null };
		if (n === null) resta += peso;
		else {
			suma += n * peso;
			hecho += peso;
		}
	}
	const total = hecho + resta;
	return {
		va: hecho ? suma / hecho : null,
		// Si los pesos publicados no suman 100, falta alguna evaluación y la cuenta saldría mal.
		necesita:
			resta && Math.abs(total - 100) < 1 ? Math.max(0, (meta * total - suma) / resta) : null,
	};
}

export const NOTA_APROBATORIA = 13;
/** Qué parte del curso ya tiene nota, de 0 a 1. */
export function evaluadoDe(notas: Evaluacion[]) {
	const total = notas.reduce((x, n) => x + n.peso, 0);
	return total ? notas.reduce((x, n) => x + (n.nota === null ? 0 : n.peso), 0) / total : 0;
}

export const minutosDe = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
/** La clase de hoy que está en curso o la siguiente; si ya no hay, la primera de los próximos días. */
export function proximaClase(clases: Clase[], ahora: Date) {
	const hoy = aIso(ahora),
		minuto = ahora.getHours() * 60 + ahora.getMinutes();
	const clase = clases.find(
		(c) => c.fecha > hoy || (c.fecha === hoy && minutosDe(c.fin) > minuto)
	);
	if (!clase) return null;
	const faltan = clase.fecha === hoy ? minutosDe(clase.inicio) - minuto : null;
	return { clase, faltan };
}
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
/** "23 de octubre" */
export const fechaCuota = (iso: string) => {
	const d = deIso(iso);
	return `${d.getDate()} de ${MES[d.getMonth()]}`;
};

/** "Niveles 1 al 4 aprobados. Nivel 5 en curso." */
export function resumenNiveles(niveles: Nivel[]) {
	const frase = (estado: Nivel['estado'], uno: string, varios: string) => {
		const indices = niveles.flatMap((n, i) => (n.estado === estado ? i : []));
		if (!indices.length) return null;
		const nombres = indices.map((i) => niveles[i].nivel.toLowerCase());
		if (nombres.length === 1) return `Nivel ${nombres[0]} ${uno}.`;
		const seguidos = indices.at(-1)! - indices[0] === indices.length - 1;
		const ultimo = nombres.at(-1);
		return seguidos && nombres.length > 2
			? `Niveles ${nombres[0]} al ${ultimo} ${varios}.`
			: `Niveles ${nombres.slice(0, -1).join(', ')} y ${ultimo} ${varios}.`;
	};
	return (
		[frase('aprobado', 'aprobado', 'aprobados'), frase('en curso', 'en curso', 'en curso')]
			.filter(Boolean)
			.join(' ') || 'Todavía no tienes niveles aprobados.'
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

const llave = (v: string) =>
	v
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
/** Une un curso de Mi UPC con el suyo en el aula virtual: los dos sistemas usan códigos distintos. */
export const mismoCurso = (a: string, b: string) => llave(a) === llave(b);
/** Los cursos en un orden que no cambia entre lecturas: su lugar decide el color de cada uno. */
export function cursosConocidos(cursos: { nombre: string }[] = [], clases: Clase[] = []) {
	const unicos = (nombres: string[]) => [...new Set(nombres.map(llave))].sort();
	return [
		...new Set([...unicos(cursos.map((c) => c.nombre)), ...unicos(clases.map((c) => c.curso))]),
	];
}
/** El color que le toca. Solo se repiten si hay más cursos que colores; uno desconocido va en el último, el gris. */
export function lugarDeColor(curso: string, conocidos: string[], colores: number) {
	const i = conocidos.indexOf(llave(curso));
	return i < 0 ? colores - 1 : i % colores;
}
