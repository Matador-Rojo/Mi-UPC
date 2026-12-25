import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Tarjeta } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { entreFechas, type Asistida, type CursoCiclo } from '../../upc/ciclo';
import { clasesDeParticipacion, participaciones } from '../../upc/ingles';
import { aIso, nota } from '../../upc/miupc';
import { CuandoFaltaste, Gigante, Totales } from './Asistencia';

type Actual = ReturnType<typeof participaciones>[number] & {
	/** Las clases que ya se registraron en ella; `null` si no se pudo leer el aula. */
	clases: Asistida[] | null;
};
const enClases = (n: number) => `en ${n} ${n === 1 ? 'clase' : 'clases'}`;

/** Inglés no tiene DPI: la asistencia se califica en la participación. */
export function AsistenciaIngles({ curso, aviso }: { curso: CursoCiclo; aviso?: string | null }) {
	const { asistencia } = curso;
	const todas = participaciones(curso, aIso(new Date())).map((p) => ({
		...p,
		clases: asistencia ? clasesDeParticipacion(asistencia, p.nota.sigla) : null,
	}));
	/** La participación a la vista: los totales y las fechas son los suyos. */
	const [vista, setVista] = useState(todas.length - 1);
	const actual = todas[vista] ?? todas.at(-1);
	const clases = actual ? actual.clases : asistencia;
	const faltas = clases?.filter((a) => a.falto) ?? [];
	return (
		<>
			<Participaciones todas={todas} onVista={setVista} />
			{clases?.length ? (
				<>
					<CuandoFaltaste faltas={faltas} color="ingles" />
					<T l="detalle" c="suave">
						En inglés no hay DPI: tu asistencia cuenta en la participación.
					</T>
				</>
			) : (
				<T c="suave">
					{aviso ??
						(clases
							? 'El aula virtual todavía no registra asistencia.'
							: 'No se pudo leer tu asistencia en el aula virtual.')}
				</T>
			)}
		</>
	);
}

/** Margen de la pantalla, espacio entre cuadros y cuánto se angostan para que se asome el borde del otro, sin sus letras. */
const MARGEN = 20,
	ENTRE = 10,
	ASOMA = 6;
/** Se ve una, primero la de ahora; las anteriores están a su izquierda y salen al arrastrar el cuadro. */
function Participaciones({ todas, onVista }: { todas: Actual[]; onVista: (i: number) => void }) {
	const { s } = useEstilos(estilos);
	const ancho = useWindowDimensions().width - 2 * MARGEN - ASOMA;
	// La última queda pegada al otro margen, con la anterior asomada detrás.
	const paradas = todas.map((_, i) =>
		Math.max(0, i * (ancho + ENTRE) - (i === todas.length - 1 ? ASOMA : 0))
	);
	// Fijo: si cambiara al arrastrar, el cuadro volvería solo a su sitio.
	const [inicio] = useState({ x: paradas.at(-1) ?? 0, y: 0 });
	if (todas.length < 2) return todas.map((p) => <Participacion key={p.nota.sigla} {...p} />);
	return (
		<ScrollView
			horizontal
			contentOffset={inicio}
			// Con más de 16, Android puede perder el último movimiento y la lista no cambiaría.
			scrollEventThrottle={16}
			onScroll={(e) => onVista(Math.round(e.nativeEvent.contentOffset.x / (ancho + ENTRE)))}
			showsHorizontalScrollIndicator={false}
			decelerationRate="fast"
			disableIntervalMomentum
			snapToOffsets={paradas}
			style={s.fuera}
			contentContainerStyle={s.tiras}
		>
			{todas.map((p) => (
				<View key={p.nota.sigla} style={{ width: ancho }}>
					<Participacion {...p} />
				</View>
			))}
		</ScrollView>
	);
}

function Participacion({ nota: n, tramo, clases }: Actual) {
	const { s } = useEstilos(estilos);
	const faltas = clases?.filter((c) => c.falto).length ?? 0;
	const semanas =
		tramo &&
		(tramo.semanas[0] === tramo.semanas[1]
			? `Semana ${tramo.semanas[0]}`
			: `Semanas ${tramo.semanas.join(' a ')}`);
	return (
		<Tarjeta style={s.crece}>
			<View style={s.fila}>
				<View style={s.todo}>
					<T l="tarjeta">{n.nombre}</T>
					<T l="detalle" c="suave">
						Vale {n.peso} % de tu nota final
					</T>
				</View>
				<T l="seccion" c={n.nota === null ? 'suave' : 'texto'}>
					{n.nota === null ? 'Sin nota' : nota(n.nota)}
				</T>
			</View>
			{!!clases?.length && (
				<Gigante n={faltas} color="ingles" detalle={enClases(clases.length)} />
			)}
			{semanas && (
				<View style={s.cuando}>
					<T l="detalleFuerte">{semanas}</T>
					{tramo.dias && <T l="detalleFuerte">{entreFechas(tramo.dias)}</T>}
				</View>
			)}
			{!!clases?.length && (
				<Totales
					datos={[
						[`${clases.length}`, 'dictadas'],
						tramo?.clases ? [`${tramo.clases}`, 'en total'] : null,
						[`${Math.round((100 * faltas) / clases.length)} %`, 'de faltas'],
					]}
				/>
			)}
		</Tarjeta>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		// Las dos participaciones del mismo alto, aunque una tenga menos datos.
		crece: { flexGrow: 1 },
		fuera: { marginHorizontal: -MARGEN, flexGrow: 0 },
		tiras: { paddingHorizontal: MARGEN, gap: ENTRE },
		fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		cuando: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			justifyContent: 'space-between',
			columnGap: 12,
			marginTop: 6,
		},
	})
);
