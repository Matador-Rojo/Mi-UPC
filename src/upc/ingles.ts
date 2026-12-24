// El curso de inglés, que Mi UPC no trae: notas y fórmula de WeTalk; asistencia, docente y compañeros del aula virtual.
// Solo lectura: este archivo no matricula ni paga nada.
import { enElAula, type CursoAula } from '../aula/blackboard.ts';
import {
	aEvaluaciones,
	aFormula,
	aVez,
	enFrase,
	enNombre,
	esIngles,
	mismoCurso,
	type Asistida,
	type CursoCiclo,
	type Evaluacion,
	type Profesor,
	type Tramo,
} from './ciclo.ts';
import { type Companero } from './companeros.ts';
import {
	aIso,
	filas,
	leer,
	numero,
	objeto,
	sumarDias,
	texto,
	type Acceso,
	type Clase,
	type Fila,
} from './miupc.ts';

/** Servidor del portal de WeTalk: acepta la misma sesión de Microsoft que Mi UPC. */
const WETALK = 'https://estudiantebe-wetalk.upc.edu.pe';

/** En qué orden se listan, y cómo se llaman las que todavía no aparecen. */
const TIPOS: [string, string][] = [
	['PA', 'Participación'],
	['EC', 'Evaluación continua'],
	['OA', 'Oral production activity'],
	['EA', 'Evaluación parcial'],
	['EB', 'Evaluación final'],
];
const lugar = (sigla: string | null | undefined) => {
	const i = TIPOS.findIndex(([tipo]) => sigla?.startsWith(tipo));
	return (i < 0 ? TIPOS.length : i) * 100 + (Number(/\d+$/.exec(sigla ?? '')?.[0]) || 0);
};

export function aNotasIngles(datos: unknown): Pick<CursoCiclo, 'notas' | 'notaFinal'> {
	const formula = aFormula(datos);
	// Con el nivel abierto llega vacía o en 0.
	const notaFinal = (objeto(datos) && numero(datos.notaFinal)) || null;
	const notas = aEvaluaciones(datos).map((n): Evaluacion => {
		const numeral = /\d+$/.exec(n.sigla ?? '')?.[0] ?? '';
		const tipo = TIPOS.find(([t]) => n.sigla?.startsWith(t));
		return {
			...n,
			nombre: tipo ? `${tipo[1]} ${numeral}`.trim() : n.nombre,
			// shortcut: no se vio un nivel en curso; se supone que lo aún no evaluado llega en 0. Revisar cuando empiece uno.
			nota: Number(n.nota) === 0 && notaFinal === null ? null : n.nota,
		};
	});
	// Lo que está en la fórmula y no en la lista también cuenta: sin eso parecería que ya se evaluó todo.
	for (const [, peso, tipo, n] of (formula ?? '').matchAll(/([\d.]+)\s*%\s*\(([A-Z]+)(\d*)\)/g))
		if (!notas.some((x) => x.sigla === tipo + n))
			notas.push({
				nombre: `${TIPOS.find(([t]) => t === tipo)?.[1] ?? tipo} ${n}`.trim(),
				sigla: tipo + n,
				peso: Number(peso),
				nota: null,
			});
	return { notas: notas.sort((a, b) => lugar(a.sigla) - lugar(b.sigla)), notaFinal };
}

/** Los periodos de los dos años anteriores: hay hasta seis por año. */
export function periodosAntes(periodo: string) {
	let [ano, n] = [Number(periodo.slice(0, 4)), Number(periodo.slice(4))];
	return Array.from({ length: 12 }, () => {
		if (--n < 1) [ano, n] = [ano - 1, 6];
		return `${ano}0${n}`;
	});
}

/** El nivel más reciente del alumno, con la forma de los cursos de Mi UPC; `null` si no lleva inglés. */
export async function leerIngles(a: Acceso, previo?: CursoCiclo): Promise<CursoCiclo | null> {
	const pedir = async (ruta: string, params: Record<string, string>) =>
		(
			await leer(a, ruta, { institucion: 'upc', ...params }, false, {
				origen: WETALK,
				sinDatos: () => true,
			})
		).datos;
	const [p] = filas((await pedir('/Accesos/v1/data_alumno', { CodAlumno: a.codigo })) ?? []);
	const [codigo, periodo, nombre] = [p?.salon, p?.periodo, p?.descCurso].map(texto);
	if (!codigo || !periodo || !nombre || !esIngles(nombre)) return null;
	const seccion = texto(p.seccion) ?? '';
	const detalle = (CodPeriodo: string, Seccion: string) =>
		pedir('/Cursos/v1/Detalle_Curso', {
			CodCurso: codigo,
			Seccion,
			CodPeriodo,
			CodLineaNegocio: 'C',
			CodModalEst: 'CI',
			CodAlumno: a.codigo.slice(1),
			CodUsuario: a.codigo,
		});
	const mismo = previo?.codigo === codigo && previo.periodo === periodo ? previo : null;
	const [datos, vez] = await Promise.all([
		detalle(periodo, seccion),
		// Nadie lo publica: se cuentan los periodos en que tuvo notas del mismo nivel. No cambia, así que se cuenta una vez.
		mismo?.vez ??
			Promise.all(periodosAntes(periodo).map((x) => detalle(x, '')))
				.then((x) =>
					aVez(1 + x.filter((d) => aEvaluaciones(d ?? { notas: [] }).length).length)
				)
				.catch(() => null),
	]);
	const docente = texto(p.profesorNombre);
	return {
		...vacio(enFrase(nombre)),
		// Llega vacío al terminar el nivel; el aula virtual sí conserva el nombre.
		profesores: docente
			? [{ nombre: enNombre(docente), correo: texto(p.profesorEmail) }]
			: undefined,
		codigo,
		seccion,
		periodo,
		vez,
		...(datos ? aNotasIngles(datos) : { notas: mismo?.notas, notaFinal: mismo?.notaFinal }),
	};
}
const vacio = (nombre: string): CursoCiclo => ({
	codigo: 'ingles',
	seccion: '',
	nombre,
	modalidad: null,
	creditos: null,
	profesor: null,
	periodo: null,
});

/** El nivel de ahora: lo dice el aula virtual y, si todavía no se leyó, el último de WeTalk. */
export function inglesDeAhora(
	ingles: CursoCiclo | undefined,
	enElAula: Pick<CursoAula, 'nombre'>[]
) {
	const nombre = enElAula.find((a) => esIngles(a.nombre))?.nombre;
	return !nombre || (ingles && mismoCurso(ingles.nombre, nombre))
		? (ingles ?? null)
		: vacio(enFrase(nombre));
}

// --- Aula virtual ---

export type InglesEnElAula = {
	docentes: Profesor[];
	asistencia: Asistida[] | null;
	tramos: Tramo[];
};

const PERSONAS = (id: string) => `leerTodo(API + '/courses/${id}/users?expand=user&limit=100')`;

/** El docente, si estuviste en cada clase y cada sesión de participación. De las notas del aula solo sale el 0 de quien faltó: las de inglés vienen de WeTalk. */
export const leerInglesEnElAula = (id: string, conCompaneros = false) =>
	enElAula(`
    const en = (dias) => encodeURIComponent(new Date(Date.now() + dias * 864e5).toISOString());
    const [personas, reuniones, mias, nombres, notas, clases, proximas] = await Promise.all([
      ${PERSONAS(id)}.catch(() => []),
      leerTodo(API + '/courses/${id}/meetings?limit=100').catch(() => []),
      leerTodo(API + '/courses/${id}/meetings/users/' + perfil.id + '?limit=100').catch(() => null),
      leerTodo('/learn/api/public/v2/courses/${id}/gradebook/columns?limit=200&fields=id,name').catch(() => []),
      leerTodo('/learn/api/public/v2/courses/${id}/gradebook/users/' + perfil.id + '?limit=200').catch(() => []),
      // shortcut: el calendario no deja pedir más de 16 semanas; ningún nivel dura tanto.
      leerTodo(API + '/calendars/items?courseId=${id}&type=Course&since=' + en(-111) + '&until=' + en(0)).catch(() => []),
      // Las que faltan, para decir hasta qué día va cada participación.
      leerTodo(API + '/calendars/items?courseId=${id}&type=Course&since=' + en(0) + '&until=' + en(60)).catch(() => []),
    ]);
    // La lista se salta algunas reuniones, pero una por una sí las da.
    const faltan = (mias || []).filter((m) => !reuniones.some((r) => String(r.id) === m.meetingId));
    reuniones.push(...await Promise.all(faltan.map((m) =>
      leer(API + '/courses/${id}/meetings/' + m.meetingId).catch(() => null))));
    const columnas = nombres.filter((c) => /^(PROM )?PA /i.test(c.name)).map(({ id, name }) => {
      const n = /^PA /i.test(name) && notas.find((x) => x.columnId === id);
      return { name, nota: n ? (n.displayGrade ? n.displayGrade.score : n.score) : null };
    });
    const filtradas = ${conCompaneros}
      ? personas.filter((p) => !yo.id || (p.userId ?? p.user?.id) !== yo.id)
      : personas.filter((p) => p.courseRoleId === 'Instructor');
    decir({ yo, datos: { personas: filtradas, reuniones, mias, columnas, clases: clases.concat(proximas) } });`);

type Sesion = Asistida & { sigla: string; nota: number | null };

/**
 * «PA W1 S2»… «PA W4 S3», «PROM PA 1»: cada sesión cuenta para el promedio que la sigue.
 * Las semanas se cuentan desde la primera clase del calendario.
 */
function aSesiones(datos: any): { tramos: Tramo[]; sesiones: Sesion[] } {
	const clases = lista(datos?.clases)
		.map((c) => new Date(c.start))
		.filter((d) => !isNaN(+d))
		.sort((a, b) => +a - +b);
	const [inicio] = clases;
	const tramos: Tramo[] = [];
	const sesiones: Sesion[] = [];
	if (!inicio) return { tramos, sesiones };
	const lunes = sumarDias(aIso(inicio), -((inicio.getDay() + 6) % 7));
	const enSemana = (n: number) =>
		clases.filter((d) => {
			const dia = aIso(d);
			return dia >= sumarDias(lunes, 7 * (n - 1)) && dia < sumarDias(lunes, 7 * n);
		});
	let suyas: { semana: number; sesion: number; nota: number | null }[] = [];
	for (const { name, nota } of lista(datos?.columnas)) {
		const x = /^PA\s+W(\d+)\s*S(\d+)/i.exec(String(name));
		if (x) suyas.push({ semana: Number(x[1]), sesion: Number(x[2]), nota: numero(nota) });
		const cierre = /^PROM\s+PA\s*(\d+)/i.exec(String(name));
		if (!cierre || !suyas.length) continue;
		const sigla = `PA${cierre[1]}`;
		const semanas = suyas.map((s) => s.semana);
		const primera = Math.min(...semanas),
			ultima = Math.max(...semanas);
		const hasta = sumarDias(lunes, 7 * ultima - 1);
		const [desde, fin] = [suyas[0], suyas[suyas.length - 1]].map(
			(s) => cuandoFue(enSemana(s.semana)[s.sesion - 1]).fecha
		);
		tramos.push({
			sigla,
			semanas: [primera, ultima],
			hasta,
			clases: suyas.length,
			dias: [desde ?? sumarDias(lunes, 7 * (primera - 1)), fin ?? hasta],
		});
		for (const { semana, sesion, nota } of suyas) {
			// shortcut: si se suspende una clase y la borran del calendario, las siguientes de esa semana salen un día antes.
			const d = enSemana(semana)[sesion - 1];
			sesiones.push({
				sigla,
				nota,
				sesion: `Semana ${semana}, sesión ${sesion}`,
				falto: nota === 0,
				...cuandoFue(d),
			});
		}
		suyas = [];
	}
	return { tramos, sesiones };
}

const dos = (n: number) => String(n).padStart(2, '0');
const cuandoFue = (d?: Date) =>
	d && !isNaN(+d)
		? { fecha: aIso(d), hora: `${dos(d.getHours())}:${dos(d.getMinutes())}` }
		: { fecha: null, hora: null };

/** Las participaciones que ya empezaron, la de ahora al final: cada una aparece al terminar las semanas de la anterior. */
export function participaciones({ notas, tramos }: CursoCiclo, hoy: string) {
	const todas = (notas ?? [])
		.filter((n) => n.sigla?.startsWith('PA'))
		.map((nota) => {
			const tramo = tramos?.find((t) => t.sigla === nota.sigla);
			// Si el aula no dice las semanas, se pasa a la siguiente cuando sale la nota.
			return { nota, tramo, termino: tramo ? tramo.hasta < hoy : nota.nota !== null };
		});
	const ahora = todas.findIndex((x) => !x.termino);
	return todas.slice(0, ahora < 0 ? undefined : ahora + 1);
}

/** Si el aula no dice a qué participación cuenta cada clase, van todas. */
export const clasesDeParticipacion = (asistencia: Asistida[], sigla?: string | null) =>
	asistencia.filter((a) => !a.sigla || !sigla || a.sigla === sigla);

/** Sus clases, del calendario del aula: Mi UPC no las pone en el horario. Vacía si no se pudieron leer. */
export function aClasesIngles(datos: any, curso: string): Clase[] {
	const clases = new Map<string, Clase>();
	for (const x of lista(datos?.clases)) {
		const { fecha, hora } = cuandoFue(new Date(String(x.start)));
		const fin = cuandoFue(new Date(String(x.end))).hora;
		if (!fecha || !hora || !fin) continue;
		const lugar = texto(x.location);
		// La clase en marcha llega dos veces: como pasada y como próxima.
		clases.set(`${fecha} ${hora}`, {
			fecha,
			inicio: hora,
			fin,
			curso: enFrase(curso.trim()),
			aula: null,
			edificio: null,
			campus: null,
			modalidad: !lugar || /class|teams|zoom|virtual/i.test(lugar) ? 'Virtual' : lugar,
		});
	}
	return [...clases.values()];
}

const lista = (v: unknown): Fila[] => (Array.isArray(v) ? v.filter(objeto) : []);
const nombreDe = (u: any, separador: string, ...partes: ('given' | 'family')[]) =>
	partes
		.map((x) => texto(u?.name?.[x]))
		.filter((x) => x !== null)
		.map((x) => enNombre(x.replace(/\s+/g, ' ')))
		.join(separador);

export const aDocentesIngles = (datos: unknown, soloTitulares = false): Profesor[] =>
	lista(objeto(datos) ? datos.personas : null).flatMap((p) => {
		if (soloTitulares && p.courseRoleId !== 'Instructor') return [];
		const nombre = nombreDe(p.user, ' ', 'given', 'family');
		return nombre ? [{ nombre, correo: texto(p.user?.contact?.email) }] : [];
	});

export function aInglesEnElAula(datos: any): InglesEnElAula {
	const cuando = new Map(lista(datos?.reuniones).map((r) => [String(r.id), new Date(r.start)]));
	const registros = lista(datos?.mias).map((m) => ({
		estado: String(m.status).toLowerCase(),
		...cuandoFue(cuando.get(String(m.meetingId))),
	}));
	const justificadas = registros.filter((r) => r.estado === 'excused').map((r) => r.fecha);
	const { tramos, sesiones } = aSesiones(datos);
	return {
		docentes: aDocentesIngles(datos, true),
		tramos,
		// Un 0 en la sesión es una falta, salvo que esté justificada. El registro de asistencia suele estar incompleto: solo se usa si no hay sesiones.
		asistencia: sesiones.some((s) => s.nota !== null)
			? sesiones
					.filter((s) => s.nota !== null)
					.map(({ nota, ...s }) => ({
						...s,
						falto: s.falto && !(s.fecha && justificadas.includes(s.fecha)),
					}))
					.reverse()
			: Array.isArray(datos?.mias)
				? registros
						.map(({ estado, ...r }) => ({ ...r, falto: estado === 'absent' }))
						// La más reciente primero; sin fecha, al final.
						.sort((a, b) =>
							`${b.fecha ?? ''}${b.hora ?? ''}`.localeCompare(
								`${a.fecha ?? ''}${a.hora ?? ''}`
							)
						)
				: null,
	};
}

export const leerCompanerosIngles = (id: string) =>
	enElAula(`
    const personas = await ${PERSONAS(id)};
    decir({ yo, datos: { personas: personas.filter((p) => !yo.id || (p.userId ?? p.user?.id) !== yo.id) } });`);

/** El código de la UPC (U en pregrado, E en EPE/posgrado), con o sin su letra: 2026 y cinco letras o números. */
const CODIGO = /(?:^|[^a-z0-9])([ue])?(20\d{2}[a-z0-9]{5})(?:@|$)/i;
/** El aula casi nunca publica el correo de los demás: sin él queda solo el nombre. */
export const aCompanerosIngles = (datos: any, miCodigo: string): Companero[] =>
	lista(datos?.personas)
		.flatMap((p): Companero[] => {
			const u = p.user;
			const nombre = nombreDe(u, ', ', 'family', 'given');
			if (p.courseRoleId !== 'Student' || p.availability?.available === 'No' || !nombre)
				return [];
			const publicado = texto(u.contact?.email);
			const hallado = [u.userName, u.name?.other, publicado, u.studentId]
				.map((x) => CODIGO.exec(String(x ?? '')))
				.find(Boolean);
			const prefijo = (hallado?.[1] ?? miCodigo[0] ?? 'U').toUpperCase();
			const codigo = hallado ? `${prefijo}${hallado[2].toUpperCase()}` : null;
			if (codigo === miCodigo.toUpperCase()) return [];
			const correo = publicado ?? (codigo && `${codigo.toLowerCase()}@upc.edu.pe`);
			return [{ nombre, codigo, correo }];
		})
		.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
