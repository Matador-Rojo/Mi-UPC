import { fechaCuota, type Aviso, type Pago } from './ciclo';
import { type Datos } from './datosLocales';
import { aIso, deIso } from './miupc';
import { type Pagina } from './Perfil';
import { Fila, Lista, Subpantalla, Vacio } from './piezas';

const DIAS_AVISO = 8;
export const diasHasta = (iso: string, ahora: Date) =>
	Math.round((deIso(iso).getTime() - deIso(aIso(ahora)).getTime()) / 864e5);
const enDias = (n: number) => (n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`);

/** Pagos que ya vencieron o están por vencer. Son lo único de pagos que sale fuera de Servicios. */
const pagosCerca = (pagos: Pago[] | undefined, ahora: Date) =>
	(pagos ?? []).filter((p) => p.vence && diasHasta(p.vence, ahora) <= DIAS_AVISO);

type Dato = { nota: { titulo: string; texto: string } } | { pago: Pago } | { aviso: Aviso };
const avisosDe = (datos: Datos, ahora: Date): Dato[] => [
	...(datos.notasNuevas ?? []).map((nota) => ({ nota })),
	...pagosCerca(datos.ciclo?.pagos, ahora).map((pago) => ({ pago })),
	...(datos.ciclo?.avisos ?? []).map((aviso) => ({ aviso })),
];
export const hayAvisos = (datos: Datos, ahora: Date) => avisosDe(datos, ahora).length > 0;

type Props = {
	datos: Datos;
	ahora: Date;
	tope?: number;
	onPagina: (p: Pagina) => void;
	onCursos: () => void;
	onServicios: () => void;
};

export function FilasAvisos({ datos, ahora, tope, onPagina, onCursos, onServicios }: Props) {
	const avisos = avisosDe(datos, ahora).slice(0, tope);
	if (!avisos.length) return <Vacio>No tienes avisos.</Vacio>;
	return (
		<Lista>
			{avisos.map((a, i) => {
				if ('nota' in a)
					return (
						<Fila
							key={i}
							primera={!i}
							icono="exam"
							titulo={a.nota.titulo}
							sub={a.nota.texto}
							onPress={onCursos}
						/>
					);
				if ('pago' in a) {
					const dias = diasHasta(a.pago.vence!, ahora);
					return (
						<Fila
							key={i}
							primera={!i}
							icono="credit-card"
							titulo={
								dias < 0
									? `Tu cuota venció el ${fechaCuota(a.pago.vence!)}`
									: `Tu cuota vence ${enDias(dias)}`
							}
							sub="Ver en Servicios"
							onPress={onServicios}
						/>
					);
				}
				const { titulo, texto, url } = a.aviso;
				return (
					<Fila
						key={i}
						primera={!i}
						icono="bell"
						titulo={titulo}
						sub={texto}
						onPress={url ? () => onPagina({ titulo: 'Aviso', url }) : undefined}
					/>
				);
			})}
		</Lista>
	);
}

/** Todos los avisos, desde la campana de Inicio. */
export function Novedades({ onVolver, ...resto }: Props & { onVolver: () => void }) {
	return (
		<Subpantalla titulo="Avisos" onVolver={onVolver}>
			<FilasAvisos {...resto} />
		</Subpantalla>
	);
}
