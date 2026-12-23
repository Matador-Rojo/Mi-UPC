import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Cuenta } from '../../diseno/Cuenta';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { CuadroCurso, Grupo, Linea, Tarjeta, Vacio } from '../../diseno/piezas';
import { ambarSobre, bienSobre, enModos, useEstilos, verdeCopiado } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ColoresPara } from '../../diseno/tonos';
import { cambioDePromedio, cicloDe } from '../../upc/ciclo';
import { nota, type Periodo, type Programa } from '../../upc/miupc';
import { Cabeza } from './Cabeza';

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Tus ciclos unidos por una línea, cada uno con su promedio; al tocarlo se ven sus cursos. El acumulado no va aquí: ya está en Académico. */
export function Historial({
	programas,
	onVolver,
}: {
	programas?: Programa[];
	onVolver: () => void;
}) {
	return (
		<Subpantalla titulo="Historial de notas" onVolver={onVolver}>
			{!programas?.length && <Vacio>Todavía no se pudo leer tu historial.</Vacio>}
			{programas?.map((p, i) =>
				programas.length === 1 ? (
					<UnPrograma key={i} programa={p} />
				) : (
					<Grupo key={i} titulo={p.nombre}>
						<UnPrograma programa={p} />
					</Grupo>
				)
			)}
		</Subpantalla>
	);
}

function UnPrograma({ programa: { periodos } }: { programa: Programa }) {
	const { s } = useEstilos(estilos);
	const [abierto, setAbierto] = useState<string | null>(periodos[0]?.periodo ?? null);
	const cursos = periodos.reduce((n, p) => n + p.cursos.length, 0);
	const mejor = periodos.reduce<Periodo | null>(
		(m, p) => ((p.promedio ?? 0) > (m?.promedio ?? 0) ? p : m),
		null
	);
	return (
		<View style={s.programa}>
			<Cabeza
				rotulo="Tu recorrido"
				valor={cursos}
				resto={`${cursos === 1 ? 'curso' : 'cursos'} en ${cuantos(periodos.length, 'ciclo', 'ciclos')}`}
				derecha={
					mejor && periodos.length > 1 && `Tu mejor ciclo\n${cicloDe(mejor.periodo)}`
				}
			/>
			<View style={s.ciclos}>
				{periodos.map((p, i) => (
					<Ciclo
						key={p.periodo}
						ciclo={p}
						cambio={cambioDePromedio(periodos, i)}
						ultimo={i === periodos.length - 1}
						abierto={abierto === p.periodo}
						onTocar={() => setAbierto(abierto === p.periodo ? null : p.periodo)}
					/>
				))}
			</View>
		</View>
	);
}

function Ciclo({
	ciclo: p,
	cambio,
	ultimo,
	abierto,
	onTocar,
}: {
	ciclo: Periodo;
	cambio: ReturnType<typeof cambioDePromedio>;
	ultimo: boolean;
	abierto: boolean;
	onTocar: () => void;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.ciclo}>
			<View style={s.riel}>
				{!ultimo && <View style={s.tramo} />}
				<View style={[s.punto, abierto && s.puntoLleno]} />
			</View>
			<Tarjeta style={s.tarjeta}>
				<Pressable
					onPress={onTocar}
					style={({ pressed }) => pressed && s.presionado}
					accessibilityRole="button"
					accessibilityState={{ expanded: abierto }}
				>
					<View style={s.fila}>
						<View style={s.todo}>
							<T l="seccion">{cicloDe(p.periodo)}</T>
							<T l="detalle" c="suave">
								{[
									cuantos(p.cursos.length, 'curso', 'cursos'),
									p.merito && `mérito ${p.merito}`,
									p.tercio?.toLowerCase(),
								]
									.filter(Boolean)
									.join(', ')}
							</T>
						</View>
						{p.promedio !== null && (
							<Cuenta
								l="pantalla"
								valor={p.promedio}
								decimales={2}
								desdeCero
								espera={250}
								maxFontSizeMultiplier={1.2}
							/>
						)}
					</View>
					{cambio && <Cambio {...cambio} />}
					{p.sinPublicar && (
						<T l="detalle" c="suave" style={s.cambio}>
							{p.sinPublicar === 'no cuenta'
								? 'No cuenta para tu promedio.'
								: 'Calculado con tus notas: la UPC todavía no lo publica.'}
						</T>
					)}
				</Pressable>
				{abierto && (
					<View style={s.cursos}>
						<Linea />
						<ColoresPara cursos={p.cursos.map((c) => c.nombre)}>
							{p.cursos.map((c, i) => {
								const valor = nota(c.nota);
								const numerica = /^\d/.test(valor);
								// Aprobado se entiende por la nota; otro estado (retirado, convalidado) sí se dice.
								const estado = /^aprobad/i.test(c.estado ?? '') ? null : c.estado;
								return (
									<View key={i} style={s.fila} accessible>
										<CuadroCurso curso={c.nombre} tam={44} />
										<View style={s.todo}>
											<T l="cuerpoFuerte">{c.nombre}</T>
											<T l="detalle" c="suave">
												{[
													c.creditos !== null &&
														cuantos(c.creditos, 'crédito', 'créditos'),
													estado?.toLowerCase(),
												]
													.filter(Boolean)
													.join(', ')}
											</T>
										</View>
										<T
											l={numerica ? 'bloque' : 'detalle'}
											c={numerica ? 'texto' : 'suave'}
											maxFontSizeMultiplier={1.2}
										>
											{valor}
										</T>
									</View>
								);
							})}
						</ColoresPara>
					</View>
				)}
			</Tarjeta>
		</View>
	);
}

function Cambio({ cambio, desde }: { cambio: number; desde: string }) {
	const { modo, C, s } = useEstilos(estilos);
	if (!cambio)
		return (
			<T l="detalleFuerte" c="suave" style={s.cambio}>
				Igual que en el {cicloDe(desde)}
			</T>
		);
	const color = cambio > 0 ? verdeCopiado(C, modo) : ambarSobre(C, modo);
	return (
		<View style={[s.cambio, s.renglon]}>
			<View style={cambio < 0 && s.bajando}>
				<Icono n="trend-up" tam={18} color={color} />
			</View>
			<T l="detalleFuerte" color={color} style={s.todo}>
				{cambio > 0 ? 'Subió' : 'Bajó'} {Math.abs(cambio).toFixed(2)} desde el{' '}
				{cicloDe(desde)}
			</T>
		</View>
	);
}

const SEPARACION_CICLOS = 11;
const PUNTO = 24;
/** A qué altura de la tarjeta queda el punto: la del promedio. */
const ALTURA_PUNTO = 26;
const estilos = enModos((C, modo) =>
	StyleSheet.create({
		todo: { flex: 1 },
		programa: { gap: 28 },
		ciclos: { gap: SEPARACION_CICLOS },
		ciclo: { flexDirection: 'row', gap: 12 },
		riel: { width: PUNTO },
		tramo: {
			position: 'absolute',
			left: PUNTO / 2 - 2,
			top: ALTURA_PUNTO + PUNTO,
			bottom: -(SEPARACION_CICLOS + ALTURA_PUNTO),
			width: 4,
			backgroundColor: bienSobre(C, modo),
			opacity: 0.4,
		},
		punto: {
			marginTop: ALTURA_PUNTO,
			width: PUNTO,
			height: PUNTO,
			borderRadius: PUNTO / 2,
			borderWidth: 6,
			borderColor: bienSobre(C, modo),
		},
		puntoLleno: { backgroundColor: bienSobre(C, modo) },
		tarjeta: { flex: 1 },
		presionado: { opacity: 0.65 },
		fila: { flexDirection: 'row', alignItems: 'center', gap: 13 },
		cambio: { marginTop: 6 },
		renglon: { flexDirection: 'row', alignItems: 'center', gap: 6 },
		bajando: { transform: [{ scaleY: -1 }] },
		cursos: { gap: 14, marginTop: 13 },
	})
);
