import type { NombreIcono } from '../diseno/Icono';
import type { Seccion } from '../diseno/Menu';
import type { NombreTono } from '../diseno/tonos';
import {
	cierreDe,
	clasesDe,
	esIngles,
	NOTA_APROBATORIA,
	promedio,
	type CursoCiclo,
} from '../upc/ciclo.ts';
import type { Datos } from '../upc/datosLocales';
import { aIso, HORAS_TIU, sumarDias } from '../upc/miupc.ts';

export type IdGuia = 'conoce' | 'notas' | 'faltas' | 'avisos' | 'tiu';
export type Paso = {
	/** Qué pantalla se ve. `curso` abre el del tutorial y deja a la vista esa parte. */
	en: { seccion: Seccion; perfil?: boolean; curso?: 'notas' | 'simulador' | 'asistencia' };
	/** Lo que se señala: el nombre de un `Blanco`. `curso` es la tarjeta del curso del tutorial. */
	blanco: string;
	radio: number;
	titulo: string;
	texto: string;
	/** Se puede usar de verdad; en los demás, tocarlo es pasar al siguiente. */
	libre?: boolean;
};
export type Guia = {
	id: IdGuia;
	icono: NombreIcono;
	tono: NombreTono;
	nombre: string;
	sub: string;
	pasos: Paso[];
	final: [titulo: string, texto: string];
};

const INICIO = { seccion: 'Inicio' } as const;
const CURSOS = { seccion: 'Cursos' } as const;
const PERFIL = { seccion: 'Inicio', perfil: true } as const;
const REDONDO = 36;
const TARJETA = 34;

export const GUIAS: Guia[] = [
	{
		id: 'conoce',
		icono: 'house',
		tono: 'indigo',
		nombre: 'Conoce la app',
		sub: 'Qué hay en cada sección',
		pasos: [
			{
				en: INICIO,
				blanco: 'proxima',
				radio: TARJETA,
				titulo: 'Tu próxima clase',
				texto: 'Aquí ves cuánto falta y a qué aula ir. Si la tocas, se abre tu horario.',
			},
			{
				en: CURSOS,
				blanco: 'menu:Cursos',
				radio: REDONDO,
				titulo: 'Cursos',
				texto: 'Las notas, el horario y las faltas de cada uno, con un simulador para saber cuánto necesitas.',
			},
			{
				en: { seccion: 'Académico' },
				blanco: 'menu:Académico',
				radio: REDONDO,
				titulo: 'Académico',
				texto: 'Tu promedio, tus créditos, el historial de notas, la malla y el calendario.',
			},
			{
				en: { seccion: 'Servicios' },
				blanco: 'menu:Servicios',
				radio: REDONDO,
				titulo: 'Servicios',
				texto: 'El aula virtual completa, pagos, trámites, reservas y el plano de tu sede.',
			},
			{
				en: INICIO,
				blanco: 'menu:TIU',
				radio: 42,
				titulo: 'Tu TIU',
				texto: 'Tu carné, a un toque desde cualquier sección. También abre sin internet.',
			},
			{
				en: INICIO,
				blanco: 'campana',
				radio: 30,
				titulo: 'Tus avisos',
				texto: 'Notas nuevas, pagos y entregas. Jala un aviso hacia un lado para borrarlo.',
			},
			{
				en: INICIO,
				blanco: 'foto',
				radio: 30,
				titulo: 'Tu perfil',
				texto: 'Toca tu foto para cambiar el tema, el ícono o los avisos. Ahí también están los tutoriales.',
			},
		],
		final: ['Ya conoces la app', 'Puedes repetir esta guía en Perfil, en Tutoriales.'],
	},
	{
		id: 'notas',
		icono: 'calculator',
		tono: 'naranja',
		nombre: 'Simula tus notas',
		sub: 'Cuánto necesitas para aprobar',
		pasos: [
			{
				en: CURSOS,
				blanco: 'curso',
				radio: TARJETA,
				titulo: 'Entra a un curso',
				texto: 'Tócalo para ver sus notas.',
			},
			{
				en: { ...CURSOS, curso: 'notas' },
				blanco: 'simular',
				radio: REDONDO,
				titulo: 'Abre el simulador',
				texto: 'Está al final de las notas.',
			},
			{
				en: { ...CURSOS, curso: 'simulador' },
				blanco: 'pruebas',
				radio: 24,
				titulo: 'Escribe tus notas',
				texto: 'Pon las que crees que sacarás. Debajo te dice con cuánto terminas.',
				libre: true,
			},
		],
		final: ['Ya sabes simular', 'Lo que escribes no se guarda ni se envía a la UPC.'],
	},
	{
		id: 'faltas',
		icono: 'calendar-check',
		tono: 'verde',
		nombre: 'Revisa tus faltas',
		sub: 'Cuántas te quedan antes del DPI',
		pasos: [
			{
				en: CURSOS,
				blanco: 'curso',
				radio: TARJETA,
				titulo: 'Entra a un curso',
				texto: 'Cada uno lleva su propia cuenta de faltas.',
			},
			{
				en: { ...CURSOS, curso: 'notas' },
				blanco: 'partes',
				radio: 30,
				titulo: 'Abre Asistencia',
				texto: 'Está al lado de Notas y Horario.',
			},
			{
				en: { ...CURSOS, curso: 'asistencia' },
				blanco: 'faltas',
				radio: TARJETA,
				titulo: 'Cuántas llevas',
				texto: 'El color te avisa qué tan cerca estás del DPI.',
			},
			{
				en: { ...CURSOS, curso: 'asistencia' },
				blanco: 'fechas',
				radio: 30,
				titulo: 'Cuándo faltaste',
				texto: 'Cada falta con su día y su hora.',
			},
		],
		final: [
			'Ya sabes revisar tus faltas',
			'Míralas antes de faltar: con DPI no puedes dar la evaluación final.',
		],
	},
	{
		id: 'avisos',
		icono: 'bell',
		tono: 'azul',
		nombre: 'Activa tus avisos',
		sub: 'Clases, entregas y pagos',
		pasos: [
			{
				en: INICIO,
				blanco: 'foto',
				radio: 30,
				titulo: 'Abre tu perfil',
				texto: 'Toca tu foto, arriba en Inicio.',
			},
			{
				en: PERFIL,
				blanco: 'avisos',
				radio: TARJETA,
				titulo: 'Elige qué te avisa',
				texto: 'Enciende los que quieras. La primera vez, el teléfono te pide permiso.',
				libre: true,
			},
			{
				en: INICIO,
				blanco: 'campana',
				radio: 30,
				titulo: 'Míralos después',
				texto: 'Lo que ya se avisó queda guardado en la campana.',
			},
		],
		final: [
			'Ya sabes activar tus avisos',
			'Abre la app cada pocos días: salen con los últimos datos guardados.',
		],
	},
	{
		id: 'tiu',
		icono: 'identification-card',
		tono: 'rosa',
		nombre: 'Usa el TIU sin internet',
		sub: 'Qué hacer antes de llegar al campus',
		pasos: [
			{
				en: INICIO,
				blanco: 'menu:TIU',
				radio: 42,
				titulo: 'Aquí está tu carné',
				texto: 'Se abre desde cualquier sección.',
			},
			{
				en: PERFIL,
				blanco: 'foto-tiu',
				radio: 24,
				titulo: 'Revisa tu foto',
				texto: 'Con internet, la app trae la que te aprobó la UPC. Si te falta, puedes elegir una.',
			},
			{
				en: INICIO,
				blanco: 'menu:TIU',
				radio: 42,
				titulo: 'Prepáralo antes de salir',
				texto: `Abre tu TIU con internet. Desde ahí funciona ${HORAS_TIU} horas sin conexión.`,
			},
		],
		final: [
			'Ya puedes ir sin datos',
			`Si pasan las ${HORAS_TIU} horas, conéctate un momento y ábrelo otra vez.`,
		],
	},
];
export const guiaDe = (id: IdGuia) => GUIAS.find((g) => g.id === id)!;

/** Para cuando ningún curso sirve de muestra, por ejemplo con el ciclo terminado. No se guarda ni se mezcla con los del alumno. */
export function cursoDeEjemplo(ahora: Date): CursoCiclo {
	const hoy = aIso(ahora);
	return {
		codigo: 'EJEMPLO',
		seccion: '',
		nombre: 'Curso de ejemplo',
		modalidad: 'Presencial',
		creditos: 4,
		profesor: null,
		vez: 'Primera vez',
		periodo: null,
		notas: [
			{ nombre: 'Práctica calificada 1', sigla: 'PC1', peso: 15, nota: '14' },
			{ nombre: 'Evaluación parcial', sigla: 'EA', peso: 30, nota: '13' },
			{ nombre: 'Práctica calificada 2', sigla: 'PC2', peso: 15, nota: null },
			{ nombre: 'Trabajo final', sigla: 'TF', peso: 10, nota: null },
			{ nombre: 'Evaluación final', sigla: 'EB', peso: 30, nota: null },
		],
		faltas: {
			faltas: 2,
			dictadas: 18,
			programadas: 28,
			porcentaje: 7,
			registros: [
				{ fecha: sumarDias(hoy, -9), hora: '10:00' },
				{ fecha: sumarDias(hoy, -23), hora: '10:00' },
			],
		},
	};
}

/** Un curso del alumno donde se vea lo que enseña la guía, o `null` si hay que usar el de ejemplo. */
export function cursoPara(id: IdGuia, { ciclo, horario, historial }: Datos, ahora: Date) {
	const sirve = (c: CursoCiclo) => {
		if (esIngles(c.nombre) || cierreDe(c, clasesDe(c, horario), ahora, historial)) return false;
		if (id === 'faltas') return !!c.faltas?.programadas && !!c.faltas.registros?.length;
		const notas = c.notas ?? [];
		return (
			notas.some((n) => n.nota !== null) &&
			promedio(notas, NOTA_APROBATORIA).necesita !== null
		);
	};
	return ciclo?.cursos?.find(sirve) ?? null;
}

/** Los datos del alumno, pero con el curso de ejemplo como único curso. */
export function conEjemplo(datos: Datos, ahora: Date): Datos {
	const curso = cursoDeEjemplo(ahora);
	return {
		...datos,
		ciclo: { ...datos.ciclo, cursos: [curso] },
		ingles: undefined,
		clasesIngles: undefined,
		horario: {
			feriados: {},
			clases: [
				{
					fecha: sumarDias(aIso(ahora), 1),
					inicio: '10:00',
					fin: '12:00',
					curso: curso.nombre,
					aula: 'A-304',
					edificio: 'A',
					campus: null,
					modalidad: curso.modalidad,
				},
			],
		},
	};
}
