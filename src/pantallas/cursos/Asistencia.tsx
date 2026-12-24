import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Blanco } from '../../diseno/foco';
import { L } from '../../diseno/letras';
import { Pastilla, Tarjeta } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoFaltas, type NombreFaltas } from '../../diseno/tonos';
import {
	enDpi,
	fechaEscrita,
	maximoFaltas,
	mesCorto,
	semaforo,
	type CursoCiclo,
	type Falta,
	type Semaforo,
} from '../../upc/ciclo';
import { deIso, DIAS } from '../../upc/miupc';

const TITULOS: Record<Semaforo, string> = {
	bien: 'Vas bien',
	cuidado: 'Cuidado',
	limite: 'Al límite',
	dpi: 'Tienes DPI',
};
const veces = (n: number) => (n === 1 ? 'una vez' : `${n} veces`);

/** Cuántas faltas tienes, cuántas te quedan y cuándo fue cada una. */
export function Asistencia({ curso, cerrado }: { curso: CursoCiclo; cerrado?: boolean }) {
	const { faltas } = curso;
	const { s } = useEstilos(estilos);
	// Sin las clases programadas no se sabe cuántas faltas se permiten: solo se cuentan.
	const estado = semaforo(curso);
	const color = estado ?? 'bien';
	const { etiqueta } = useTonoFaltas(color);
	if (faltas === undefined) return <T c="suave">No se pudo leer la asistencia de este curso.</T>;
	if (faltas === null)
		return (
			<T c="suave">
				{enDpi(curso) && !cerrado
					? 'Tienes DPI: no puedes dar la evaluación final. UPC no publica el detalle.'
					: cerrado
						? 'UPC ya no muestra la asistencia de este curso.'
						: 'UPC todavía no registra asistencia.'}
			</T>
		);
	const n = faltas.faltas;
	const maximo = maximoFaltas(faltas);
	const quedan = (maximo ?? 0) - n;
	const consejo = {
		bien: `Puedes faltar ${veces(quedan)}${n ? ' más' : ''}`,
		cuidado: `Solo puedes faltar ${veces(quedan)} más`,
		limite: 'Con una falta más tienes DPI',
		dpi: 'No puedes dar la evaluación final',
	};
	return (
		<>
			<Blanco n="faltas">
				<Tarjeta>
					<View style={s.cabeza}>
						<Gigante
							n={n}
							color={color}
							detalle={
								!maximo
									? `en ${faltas.dictadas} clases dictadas`
									: `de ${maximo} que ${cerrado || n > maximo ? 'podías' : 'puedes'} tener`
							}
						/>
						{estado && !cerrado && (
							<Pastilla
								texto={TITULOS[estado]}
								fondo={etiqueta[0]}
								letra={etiqueta[1]}
							/>
						)}
					</View>
					{estado && !cerrado && <T l="cuerpoFuerte">{consejo[estado]}</T>}
					<Totales
						datos={[
							cerrado ? null : [`${faltas.dictadas}`, 'dictadas'],
							cerrado
								? [`${faltas.programadas ?? faltas.dictadas}`, 'clases']
								: faltas.programadas
									? [`${faltas.programadas}`, 'en total']
									: null,
							faltas.porcentaje !== null
								? [`${faltas.porcentaje} %`, 'de faltas']
								: null,
						]}
					/>
				</Tarjeta>
			</Blanco>
			<CuandoFaltaste faltas={faltas.registros} color={color} />
			{curso.faltasGuardadas && (
				<T l="detalle" c="suave">
					Guardada en tu teléfono. UPC ya no la muestra.
				</T>
			)}
		</>
	);
}

/** El número de faltas, en grande. */
export function Gigante({
	n,
	color,
	detalle,
}: {
	n: number;
	color: NombreFaltas;
	detalle: string;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.gigante} accessible>
			<T style={s.numero} color={useTonoFaltas(color).numero} maxFontSizeMultiplier={1}>
				{n}
			</T>
			<View style={s.todo}>
				<T l="principal">{n === 1 ? 'falta' : 'faltas'}</T>
				<T l="detalle" c="suave">
					{detalle}
				</T>
			</View>
		</View>
	);
}

/** Clases dictadas, en total y qué parte faltaste, al pie de la misma tarjeta. */
export function Totales({ datos }: { datos: ([string, string] | null)[] }) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.totales}>
			{datos
				.filter((d) => d !== null)
				.map(([valor, nombre], i) => (
					<View key={nombre} style={[s.total, i > 0 && s.conLinea]} accessible>
						<T l="seccion" maxFontSizeMultiplier={1.3}>
							{valor}
						</T>
						<T l="chico" c="suave" maxFontSizeMultiplier={1.3}>
							{nombre}
						</T>
					</View>
				))}
		</View>
	);
}

type Fecha = Falta & { sesion?: string };
/** Cada fecha con su número en grande, de dos en dos. */
export function CuandoFaltaste({ faltas, color }: { faltas?: Fecha[]; color: NombreFaltas }) {
	const { s } = useEstilos(estilos);
	const angosta = useWindowDimensions().fontScale > 1.15;
	if (!faltas?.length) return null;
	const porFila = angosta || faltas.length === 1 ? 1 : 2;
	const filas = Array.from({ length: Math.ceil(faltas.length / porFila) }, (_, i) =>
		faltas.slice(i * porFila, (i + 1) * porFila)
	);
	return (
		<Blanco n="fechas" style={s.registros}>
			<T l="tarjeta">Cuándo faltaste</T>
			{filas.map((fila, i) => (
				<View key={i} style={s.fila}>
					{fila.map((f, j) => (
						<FechaFalta key={j} falta={f} color={color} />
					))}
					{/* Una fecha sola no se estira: queda del ancho de las demás. */}
					{fila.length < porFila && <View style={s.hueco} />}
				</View>
			))}
		</Blanco>
	);
}

function FechaFalta({ falta: f, color }: { falta: Fecha; color: NombreFaltas }) {
	const { s } = useEstilos(estilos);
	const tono = useTonoFaltas(color);
	const sesion = f.sesion?.replace('Semana', 'Sem.').replace('sesión', 'ses.');
	const d = f.fecha ? deIso(f.fecha) : null;
	return (
		<Tarjeta style={s.fecha}>
			<View
				style={s.dentroFecha}
				accessible
				accessibilityLabel={[
					d ? fechaEscrita(d) : (f.escrita ?? 'UPC no publicó la fecha'),
					f.hora,
					f.sesion,
				]
					.filter(Boolean)
					.join(', ')}
			>
				{d && (
					<T style={s.dia} color={tono.numero} maxFontSizeMultiplier={1.15}>
						{d.getDate()}
					</T>
				)}
				<View style={s.todo}>
					<T l="detalleFuerte">
						{d ? DIAS[d.getDay()] : (f.escrita ?? 'UPC no publicó la fecha')}
					</T>
					<T l="chico" c="suave">
						{[d && mesCorto(d), f.hora].filter(Boolean).join(', ')}
					</T>
					{!!sesion && (
						<T l="chico" c="suave">
							{sesion}
						</T>
					)}
				</View>
			</View>
		</Tarjeta>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		cabeza: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
		gigante: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
		numero: { ...L.pantalla, fontSize: 64, lineHeight: 70 },
		totales: {
			flexDirection: 'row',
			borderTopWidth: 1,
			borderTopColor: C.linea,
			marginTop: 14,
			paddingTop: 14,
		},
		total: { flex: 1, alignItems: 'center' },
		conLinea: { borderLeftWidth: 1, borderLeftColor: C.linea },
		registros: { gap: 10, marginTop: 4 },
		fila: { flexDirection: 'row', gap: 10 },
		fecha: { flex: 1, borderRadius: 24, paddingVertical: 11, paddingHorizontal: 14 },
		// El mismo margen interior que una fecha: sin él, la otra sale más ancha.
		hueco: { flex: 1, paddingHorizontal: 14 },
		dentroFecha: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
		dia: { ...L.cabeza, minWidth: 44 },
	})
);
