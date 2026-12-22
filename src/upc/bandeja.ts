// Lo que se acumula en la campana de Inicio. Solo cálculo: sale de los datos guardados, así que funciona sin internet.
import {
	fechaCuota,
	montoCorto,
	PAGO_SIN_NOMBRE,
	tituloDe,
	type Aviso,
	type Pago,
} from './ciclo.ts';
import { plazo, type Entrega } from './entregas.ts';
import { aIso, deIso, sumarDias, type Horario } from './miupc.ts';
import { alas, dondeEs, MINUTOS_ANTES } from './planAvisos.ts';

export type NotaNueva = { titulo: string; texto: string; curso?: string; fecha?: number };
export type AvisoBandeja = {
	id: string;
	titulo: string;
	texto: string | null;
	/** Le da su color; falta si no es de un curso. */
	curso?: string | null;
	/** Cuándo apareció. Los de la UPC no traen fecha. */
	fecha: Date | null;
} & (
	| { tipo: 'nota' | 'pago' | 'clase' }
	| { tipo: 'entrega'; entrega: Entrega }
	| { tipo: 'upc'; url: string | null }
);

const DIAS_PAGO = 8;
const diasHasta = (iso: string, ahora: Date) =>
	Math.round((deIso(iso).getTime() - deIso(aIso(ahora)).getTime()) / 864e5);
const enDias = (n: number) => (n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`);

/** Pagos que ya vencieron o están por vencer. Son lo único de pagos que sale fuera de Servicios. */
export const pagosCerca = (pagos: Pago[] | undefined, ahora: Date) =>
	(pagos ?? []).flatMap((pago) => {
		const { nombre, vence, cuota } = pago;
		if (!vence) return [];
		const dias = diasHasta(vence, ahora);
		if (dias > DIAS_PAGO) return [];
		return {
			id: `pago:${vence}:${nombre}`,
			nombre: `${nombre}, ${montoCorto(pago)}`,
			monto: montoCorto(pago),
			/** Qué se paga, si UPC lo dice. */
			concepto: nombre === PAGO_SIN_NOMBRE ? null : nombre,
			plazo: dias < 0 ? `Venció el ${fechaCuota(vence)}` : `Vence ${enDias(dias)}`,
			titulo:
				dias < 0
					? `Tu ${cuota ? 'cuota' : 'pago'} venció el ${fechaCuota(vence)}`
					: `Tu ${cuota ? 'cuota' : 'pago'} vence ${enDias(dias)}`,
			desde: sumarDias(vence, -DIAS_PAGO),
		};
	});

/** Del más nuevo al más antiguo; al final, los que no tienen fecha. */
export function bandeja(
	{
		notas,
		pagos,
		upc,
		entregas,
		horario,
	}: {
		notas?: NotaNueva[];
		pagos?: Pago[];
		upc?: Aviso[];
		entregas?: Entrega[];
		/** Solo si el alumno pidió avisos de clases: si no, serían ruido. */
		horario?: Horario;
	},
	ahora: Date
): AvisoBandeja[] {
	const hoy = aIso(ahora);
	const avisos: AvisoBandeja[] = [];
	for (const n of notas ?? [])
		avisos.push({
			tipo: 'nota',
			id: `nota:${n.titulo}:${n.texto}`,
			titulo: n.titulo,
			texto: n.texto,
			curso: n.curso,
			fecha: n.fecha ? new Date(n.fecha) : null,
		});
	for (const p of pagosCerca(pagos, ahora))
		avisos.push({
			tipo: 'pago',
			id: p.id,
			titulo: p.titulo,
			texto: p.nombre,
			// Vale desde que empieza el día: con una hora, saldría como si todavía no hubiera pasado.
			fecha: alas(p.desde, '00:00'),
		});
	for (const x of entregas ?? []) {
		const vence = new Date(x.vence);
		const desde = alas(sumarDias(aIso(vence), -1), '18:00');
		if (desde > ahora || vence <= ahora) continue;
		avisos.push({
			tipo: 'entrega',
			id: `entrega:${x.vence}:${x.curso}:${x.nombre}`,
			titulo: x.nombre,
			texto: [`Vence ${plazo(x.vence, ahora).toLowerCase()}`, x.curso]
				.filter(Boolean)
				.join('. '),
			curso: x.curso,
			fecha: desde,
			entrega: x,
		});
	}
	for (const c of horario?.clases ?? []) {
		if (c.fecha !== hoy || (horario!.feriados[hoy] && !c.examen)) continue;
		const fecha = alas(c.fecha, c.inicio);
		fecha.setMinutes(fecha.getMinutes() - MINUTOS_ANTES);
		if (fecha > ahora) continue;
		avisos.push({
			tipo: 'clase',
			id: `clase:${c.fecha}:${c.inicio}:${c.curso}`,
			titulo: tituloDe(c),
			texto: `A las ${c.inicio}. ${dondeEs(c)}`,
			curso: c.curso,
			fecha,
		});
	}
	for (const a of upc ?? [])
		avisos.push({
			tipo: 'upc',
			id: `upc:${a.titulo}:${a.texto}`,
			titulo: a.titulo,
			texto: a.texto,
			fecha: null,
			url: a.url,
		});
	return avisos.sort((x, y) => (y.fecha?.getTime() ?? 0) - (x.fecha?.getTime() ?? 0));
}

/** Los junta por día para leerlos: hoy, ayer, antes y los que no tienen fecha. */
export function porDia(avisos: AvisoBandeja[], ahora: Date) {
	const hoy = aIso(ahora),
		ayer = sumarDias(hoy, -1);
	const grupos: { titulo: string; avisos: AvisoBandeja[] }[] = [];
	for (const a of avisos) {
		const dia = a.fecha && aIso(a.fecha);
		const titulo =
			a.tipo === 'upc' ? 'De la UPC' : dia === hoy ? 'Hoy' : dia === ayer ? 'Ayer' : 'Antes';
		const grupo = grupos.find((g) => g.titulo === titulo);
		if (grupo) grupo.avisos.push(a);
		else grupos.push({ titulo, avisos: [a] });
	}
	return grupos;
}
