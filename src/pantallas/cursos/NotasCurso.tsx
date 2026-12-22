import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { L } from '../../diseno/letras';
import { Boton, Lista, Tarjeta } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import {
	enDpi,
	esDpiLaNota,
	NOTA_APROBATORIA,
	promedio,
	type CursoCiclo,
	type Evaluacion,
} from '../../upc/ciclo';
import { numero } from '../../upc/miupc';
import { ROJO } from './Asistencia';

/** Notas publicadas y simulador: lo que escribes se queda en pantalla, no se guarda ni se envía. */
export function NotasCurso({ curso }: { curso: CursoCiclo }) {
	const { nombre, notas, formula } = curso;
	const { modo, C, s } = useEstilos(estilos);
	const tono = useTonoCurso()(nombre);
	/** Las notas de prueba, por su lugar en la lista; `null` con el simulador cerrado. */
	const [pruebas, setPruebas] = useState<Record<number, string> | null>(null);
	if (!notas) return <T c="suave">No se pudieron leer las notas de este curso.</T>;
	if (!notas.length) return <T c="suave">UPC todavía no publica notas.</T>;
	const { necesita } = promedio(notas, NOTA_APROBATORIA);
	const dpi = enDpi(curso);

	const escribir = (i: number, v: string) => {
		const limpio = v.replace(',', '.');
		if (/^(\d{1,2}(\.\d?)?)?$/.test(limpio) && Number(limpio) <= 20)
			setPruebas((x) => ({ ...x, [i]: limpio }));
	};
	return (
		<>
			<Lista>
				{notas.map((n, i) => (
					<View key={i} style={s.fila}>
						<View
							style={[
								s.peso,
								{ backgroundColor: C.linea },
								n.nota !== null && {
									backgroundColor: tono.cuadro,
									borderColor: tono.borde,
								},
							]}
						>
							<T
								l="chicoFuerte"
								color={n.nota === null ? C.suave : tono.icono}
								maxFontSizeMultiplier={1.1}
							>
								{n.peso}%
							</T>
						</View>
						<View style={s.todo}>
							<T l="cuerpoFuerte">{n.nombre}</T>
							{/* Con la fórmula a la vista, dice cuál es cuál. */}
							{!!formula && !!n.sigla && (
								<T l="chico" c="suave">
									{n.sigla}
								</T>
							)}
						</View>
						{n.nota !== null ? (
							<T l="principal" color={esDpiLaNota(n) ? ROJO[modo] : undefined}>
								{n.nota}
							</T>
						) : pruebas ? (
							<TextInput
								style={s.entrada}
								value={pruebas[i] ?? ''}
								onChangeText={(v) => escribir(i, v)}
								keyboardType="decimal-pad"
								placeholder="0-20"
								placeholderTextColor={C.suave}
								accessibilityLabel={`Nota de prueba para ${n.nombre}`}
							/>
						) : (
							<T l="detalle" c="suave">
								Falta
							</T>
						)}
					</View>
				))}
			</Lista>
			{dpi && (
				<Tarjeta style={s.formula}>
					<T l="cuerpoFuerte" color={ROJO[modo]}>
						Tienes DPI
					</T>
					<T l="detalle" c="suave">
						No puedes dar la última evaluación, así que vale 0. Aprobar el curso depende
						de tus otras notas.
					</T>
				</Tarjeta>
			)}
			<Tarjeta style={s.formula}>
				<T l="detalle" c="suave">
					Fórmula de la nota final
				</T>
				<T l="cuerpoFuerte" selectable>
					{formula ?? notas.map((n) => `${n.peso} % ${n.nombre}`).join(' + ')}
				</T>
			</Tarjeta>
			{necesita !== null && (
				<Tarjeta style={s.simulador}>
					<T l="cuerpoFuerte" accessibilityLiveRegion="polite">
						{pruebas
							? simulado(notas, pruebas)
							: dpi && !notas.some(esDpiLaNota)
								? 'Pon 0 en la última evaluación para ver con cuánto terminas.'
								: loQueFalta(necesita)}
					</T>
					<Boton
						tipo="fuerte"
						icono={pruebas ? 'x' : 'calculator'}
						texto={pruebas ? 'Cerrar el simulador' : 'Simular mis notas'}
						onPress={() => setPruebas(pruebas ? null : {})}
					/>
				</Tarjeta>
			)}
		</>
	);
}

function loQueFalta(necesita: number) {
	if (necesita === 0) return `Ya aseguraste ${NOTA_APROBATORIA} aunque saques 0 en lo que falta.`;
	if (necesita > 20) return `Con lo que falta ya no se llega a ${NOTA_APROBATORIA}.`;
	// Hacia arriba: con 12.24 no alcanza, con 12.3 sí.
	const nota = (Math.ceil(necesita * 10) / 10).toFixed(1);
	return `Para terminar con ${NOTA_APROBATORIA} necesitas ${nota} en lo que falta.`;
}

function simulado(notas: Evaluacion[], pruebas: Record<number, string>) {
	const con = notas.map((n, i) => ({ ...n, nota: n.nota ?? (pruebas[i]?.trim() || null) }));
	const { va } = promedio(con, NOTA_APROBATORIA);
	return va !== null && con.every((n) => numero(n.nota) !== null)
		? `Terminarías con ${va.toFixed(1)}.`
		: 'Escribe las notas que crees que sacarás.';
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		fila: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 14,
			minHeight: 58,
			paddingVertical: 8,
		},
		peso: {
			minWidth: 42,
			minHeight: 42,
			paddingHorizontal: 4,
			borderRadius: 15,
			borderWidth: 1,
			borderColor: 'transparent',
			alignItems: 'center',
			justifyContent: 'center',
		},
		formula: { gap: 4 },
		simulador: { gap: 14 },
		entrada: {
			...L.cuerpoFuerte,
			minWidth: 68,
			minHeight: 44,
			paddingVertical: 0,
			paddingHorizontal: 8,
			textAlign: 'center',
			borderRadius: 14,
			borderWidth: 1.5,
			borderColor: C.suave,
			color: C.texto,
		},
	})
);
