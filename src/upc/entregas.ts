// Entregas con fecha de todos los cursos, desde el calendario del aula virtual. Solo lectura.
import { enElAula, type CursoAula } from '../aula/blackboard.ts';
import { aIso } from './miupc.ts';

/** `idCurso` abre el curso en la app; falta si el calendario no lo dice. */
export type Entrega = {
	nombre: string;
	curso: string | null;
	idCurso: string | null;
	vence: string;
};
const DIAS = 28;

/** El curso de una entrega, para abrir su contenido; null si el calendario no dice cuál es. */
export const cursoDe = ({ idCurso, curso }: Entrega): CursoAula | null =>
	idCurso ? { id: idCurso, nombre: curso ?? 'Curso', detalle: '', grupo: 'Este ciclo' } : null;

export const LEER_ENTREGAS = enElAula(`
    const en = (dias) => encodeURIComponent(new Date(Date.now() + dias * 864e5).toISOString());
    const items = await leerTodo(API + '/calendars/items?type=GradebookColumn&since=' + en(0) + '&until=' + en(${DIAS}));
    decir({ yo, datos: { items } });`);

export const aEntregas = (datos: any): Entrega[] =>
	(Array.isArray(datos?.items) ? datos.items : [])
		.flatMap((x: any): Entrega[] => {
			const vence = x?.end ?? x?.start;
			if (
				typeof x?.title !== 'string' ||
				!x.title.trim() ||
				!Number.isFinite(Date.parse(vence))
			)
				return [];
			// Blackboard agrega la modalidad al nombre del curso.
			const curso =
				typeof x.calendarName === 'string'
					? x.calendarName
							.replace(/\s+-\s+(Presencial|Virtual|Semipresencial)$/, '')
							.trim()
					: '';
			return [
				{
					nombre: x.title.trim(),
					curso: curso || null,
					idCurso: /^_\d+_\d+$/.test(x.calendarId) ? x.calendarId : null,
					vence: String(vence),
				},
			];
		})
		.sort((a: Entrega, b: Entrega) => Date.parse(a.vence) - Date.parse(b.vence));

const aHora = (d: Date) =>
	`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
/** "Hoy 23:59", "Mañana 08:00" o "Sáb 17". */
export function plazo(vence: string, ahora: Date) {
	const d = new Date(vence);
	const hora = aHora(d);
	if (aIso(d) === aIso(ahora)) return `Hoy ${hora}`;
	const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
	if (aIso(d) === aIso(manana)) return `Mañana ${hora}`;
	return `${CORTOS[d.getDay()]} ${d.getDate()}`;
}
