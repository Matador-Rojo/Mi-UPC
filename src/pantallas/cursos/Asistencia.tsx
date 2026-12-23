import { StyleSheet, View } from 'react-native';
import { Barra, Fila, Lista, Tarjeta } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { enDpi, fechaEscrita, maximoFaltas, type CursoCiclo } from '../../upc/ciclo';
import { deIso } from '../../upc/miupc';

/** Cuántas faltas tienes, cuántas te quedan y cuándo fue cada una. */
export function Asistencia({ curso }: { curso: CursoCiclo }) {
	const { modo, C, s } = useEstilos(estilos);
	const { faltas } = curso;
	const dpi = enDpi(curso);
	if (faltas === undefined) return <T c="suave">No se pudo leer la asistencia de este curso.</T>;
	if (faltas === null)
		return (
			<T c="suave">
				{dpi
					? 'Tienes DPI: no puedes dar la última evaluación. UPC no publica el detalle.'
					: 'UPC todavía no registra asistencia.'}
			</T>
		);
	const n = faltas.faltas;
	const maximo = maximoFaltas(faltas);
	const quedan = maximo === null ? null : maximo - n;
	const alerta =
		modo === 'rojo'
			? C.texto
			: dpi || quedan === 0
				? ROJO[modo]
				: quedan! <= 2
					? C.ambar
					: C.bien;
	const datos: [string, string][] = [
		...(faltas.programadas
			? [['Clases programadas', `${faltas.programadas}`] as [string, string]]
			: []),
		['Clases dictadas', `${faltas.dictadas}`],
		...(faltas.porcentaje !== null
			? [['Porcentaje de inasistencias', `${faltas.porcentaje} %`] as [string, string]]
			: []),
		...(maximo !== null ? [['Máximo permitido (25 %)', `${maximo}`] as [string, string]] : []),
	];
	return (
		<>
			<Tarjeta style={s.resumen}>
				<View style={s.fila}>
					<View style={s.todo}>
						<T l="tarjeta" color={dpi ? alerta : undefined}>
							{dpi
								? 'DPI'
								: n
									? `${n} ${n === 1 ? 'inasistencia' : 'inasistencias'}`
									: 'Sin inasistencias'}
						</T>
						<T l="detalle" c="suave">
							{dpi
								? 'Pasaste el máximo de faltas: no puedes dar la última evaluación'
								: quedan === null
									? `De ${faltas.dictadas} clases dictadas`
									: quedan === 0
										? 'Ya no puedes faltar: con una más quedas en DPI'
										: `Puedes faltar ${quedan} ${quedan === 1 ? 'vez' : 'veces'} más`}
						</T>
					</View>
					{maximo !== null && (
						<View style={s.cifra}>
							<T l="bloque" color={dpi ? alerta : undefined}>
								{n}
							</T>
							<T l="detalle" c="suave">
								de {maximo}
							</T>
						</View>
					)}
				</View>
				{!!maximo && (
					<Barra parte={n / maximo} alto={10} desdeCero color={alerta} via={C.linea} />
				)}
			</Tarjeta>
			<Lista>
				{datos.map(([nombre, valor]) => (
					<View key={nombre} style={s.dato} accessible>
						<T l="detalle" c="suave" style={s.todo}>
							{nombre}
						</T>
						<T l="cuerpoFuerte">{valor}</T>
					</View>
				))}
			</Lista>
			{!!faltas.registros?.length && (
				<View style={s.registros}>
					<T l="tarjeta">Cuándo faltaste</T>
					<Lista>
						{faltas.registros.map((r, i) => (
							<Fila
								key={i}
								icono="calendar-x"
								tono="rojo"
								titulo={
									r.fecha
										? fechaEscrita(deIso(r.fecha))
										: (r.escrita ?? 'UPC no publicó la fecha')
								}
								derecha={r.hora ? <T l="cuerpoFuerte">{r.hora}</T> : undefined}
							/>
						))}
					</Lista>
				</View>
			)}
		</>
	);
}

/** El rojo que se lee sobre las tarjetas de cada tema. */
export const ROJO = { claro: '#C70812', rojo: '#FFFFFF', oscuro: '#FF9A92', negro: '#FF9A92' };

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		resumen: { gap: 14 },
		fila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		cifra: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
		dato: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 },
		registros: { gap: 12, marginTop: 8 },
	})
);
