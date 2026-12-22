// Qué avisos del teléfono tocan y cuándo. Solo cálculo: programarlos es cosa de avisosTelefono.ts.
import { pabellonDe, tituloDe, type Pago } from './ciclo.ts';
import { type Entrega } from './entregas.ts';
import { aIso, deIso, sumarDias, type Clase, type Horario } from './miupc.ts';

export type TipoAviso = 'clases' | 'entregas' | 'pagos';
export type Preferencias = Record<TipoAviso, boolean>;
type AvisoTelefono = {
	id: string;
	tipo: TipoAviso;
	titulo: string;
	texto: string;
	fecha: Date;
};

export const MINUTOS_ANTES = 20;
/** iPhone guarda 64 como máximo; al abrir la app se programan los siguientes. */
const TOPE = 60;

export const alas = (iso: string, hora: string) => {
	const d = deIso(iso);
	d.setHours(Number(hora.slice(0, 2)), Number(hora.slice(3, 5)), 0, 0);
	return d;
};
const horaDe = (d: Date) =>
	`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const dondeEs = (c: Clase) => {
	const pabellon = pabellonDe(c);
	if (!c.aula) return 'Virtual';
	return `Aula ${c.aula}${pabellon ? `, pabellón ${pabellon}` : ''}`;
};

export function planAvisos(
	{ horario, entregas, pagos }: { horario?: Horario; entregas?: Entrega[]; pagos?: Pago[] },
	quiere: Preferencias,
	ahora: Date
): AvisoTelefono[] {
	const avisos: AvisoTelefono[] = [];
	if (quiere.clases)
		for (const c of horario?.clases ?? []) {
			if (horario!.feriados[c.fecha] && !c.examen) continue;
			const fecha = alas(c.fecha, c.inicio);
			fecha.setMinutes(fecha.getMinutes() - MINUTOS_ANTES);
			avisos.push({
				id: `clases:${c.fecha}:${c.inicio}:${c.curso}`,
				tipo: 'clases',
				titulo: tituloDe(c),
				// La hora va escrita: si el aviso se lee tarde, "en 20 min" ya no sería cierto.
				texto: `Empieza a las ${c.inicio}. ${dondeEs(c)}`,
				fecha,
			});
		}
	if (quiere.entregas)
		for (const x of entregas ?? []) {
			const vence = new Date(x.vence);
			const dia = aIso(vence);
			const aviso = (cual: string, texto: string, fecha: Date) =>
				avisos.push({
					id: `entregas:${cual}:${x.vence}:${x.curso}:${x.nombre}`,
					tipo: 'entregas',
					titulo: x.nombre,
					texto: [`${texto} a las ${horaDe(vence)}`, x.curso].filter(Boolean).join('. '),
					fecha,
				});
			aviso('vispera', 'Vence mañana', alas(sumarDias(dia, -1), '18:00'));
			const antes = new Date(vence.getTime() - 3 * 3600_000);
			// De madrugada no se avisa: queda el de la víspera.
			if (aIso(antes) === dia && antes.getHours() >= 7) aviso('hoy', 'Vence hoy', antes);
		}
	if (quiere.pagos)
		for (const p of pagos ?? []) {
			if (!p.vence) continue;
			// Sin el monto: el aviso se puede leer con el teléfono bloqueado.
			const aviso = (texto: string, dia: string) =>
				avisos.push({
					id: `pagos:${dia}:${p.vence}:${p.nombre}`,
					tipo: 'pagos',
					titulo: p.nombre,
					texto: `${texto}. Míralo en Servicios`,
					fecha: alas(dia, '10:00'),
				});
			aviso('Vence en 3 días', sumarDias(p.vence, -3));
			aviso('Vence hoy', p.vence);
		}
	return avisos
		.filter((x) => x.fecha > ahora)
		.sort((x, y) => x.fecha.getTime() - y.fecha.getTime())
		.slice(0, TOPE);
}
