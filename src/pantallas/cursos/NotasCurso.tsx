import LottieView from 'lottie-react-native';
import { useContext, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type GestureResponderEvent } from 'react-native';
import { Blanco, Guiado, useBlanco } from '../../diseno/foco';
import { L } from '../../diseno/letras';
import { Boton, Linea, Tarjeta } from '../../diseno/piezas';
import { aporteSobre, enModos, rojoSobre, useColores, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import { useToqueFuera } from '../../diseno/toques';
import { dibujoQuieto, figura, grupo, relleno } from '../../diseno/vector';
import {
	aportaDe,
	aprueba,
	enDpi,
	enPuntos,
	esDpiLaNota,
	NOTA_APROBATORIA,
	promedio,
	type CursoCiclo,
	type Evaluacion,
} from '../../upc/ciclo';
import { numero } from '../../upc/miupc';

/** Puntos ganados, notas publicadas y simulador; con el curso cerrado, solo las notas. En el simulador, lo que escribes se queda en pantalla, no se guarda ni se envía. */
export function NotasCurso({ curso, cerrado }: { curso: CursoCiclo; cerrado?: boolean }) {
	const { notas } = curso;
	const { modo, C, s } = useEstilos(estilos);
	const color = aporteSobre(useTonoCurso()(curso.nombre).icono, modo);
	/** Las notas de prueba, por su lugar en la lista; `null` con el simulador cerrado. */
	const [escritas, setPruebas] = useState<Record<number, string> | null>(null);
	const enTutorial = useContext(Guiado) === 'simulador';
	const pruebas = escritas ?? (enTutorial ? {} : null);
	const blanco = useBlanco('pruebas');
	if (!notas) return <T c="suave">No se pudieron leer las notas de este curso.</T>;
	if (!notas.length)
		return (
			<T c="suave">
				{cerrado
					? 'UPC ya no muestra las notas de este curso.'
					: 'UPC todavía no publica notas.'}
			</T>
		);
	const { ganados, necesita } = cerrado
		? { ganados: null, necesita: null }
		: promedio(notas, NOTA_APROBATORIA);
	/** Al cerrar el ciclo UPC vacía las notas: si no se guardaron, solo quedan los pesos. */
	const soloPesos = cerrado && notas.every((n) => n.nota === null);
	const dpi = enDpi(curso);
	/** UPC ya puso el DPI en una evaluación; si no, solo se sabe que será la última. */
	const enSuNota = notas.some(esDpiLaNota);
	const aviso =
		necesita === null
			? null
			: pruebas
				? simulado(notas, pruebas)
				: dpi && !enSuNota
					? 'Pon 0 en la última evaluación para ver con cuánto terminas.'
					: sinVuelta(necesita);

	const escribir = (i: number, v: string) => {
		const limpio = v.replace(',', '.');
		if (/^(\d{1,2}(\.\d?)?)?$/.test(limpio) && Number(limpio) <= 20)
			setPruebas((x) => ({ ...x, [i]: limpio }));
	};
	return (
		<>
			{ganados !== null && <Puntos curso={curso} notas={notas} ganados={ganados} />}
			<Tarjeta>
				<View style={s.cabecera}>
					<T l="chico" c="suave" style={s.todo}>
						Evaluación
					</T>
					{(['Peso', ...(soloPesos ? [] : (['Nota', 'Aporta'] as const))] as const).map(
						(x) => (
							<T
								key={x}
								l="chico"
								c="suave"
								style={s[x]}
								maxFontSizeMultiplier={1.15}
							>
								{x}
							</T>
						)
					)}
				</View>
				{notas.map((n, i) => {
					const aporta = aportaDe({ ...n, nota: n.nota ?? (pruebas?.[i] || null) });
					const probando = n.nota === null && !!pruebas;
					const perdida = esDpiLaNota(n);
					const letra = perdida ? 'texto' : 'suave';
					return (
						<View key={i} style={perdida && s.dpi}>
							{!perdida && <Linea />}
							<View
								ref={probando ? blanco : undefined}
								style={s.fila}
								accessible={!probando}
								accessibilityLabel={
									probando
										? undefined
										: `${n.nombre}, vale ${n.peso} %, ${n.nota !== null ? `nota ${sinCeros(n.nota)}` : cerrado ? 'sin nota' : 'pendiente'}${aporta === null ? '' : `, aporta ${enPuntos(aporta)}`}`
								}
							>
								<View style={s.todo}>
									<T l="cuerpoFuerte">{n.nombre}</T>
									{!!n.sigla && (
										<T l="chico" c={letra}>
											{n.sigla}
										</T>
									)}
								</View>
								<T
									l="detalle"
									c={letra}
									style={s.Peso}
									maxFontSizeMultiplier={1.15}
								>
									{n.peso}%
								</T>
								{!soloPesos && (
									<>
										{probando ? (
											<TextInput
												style={s.entrada}
												value={pruebas[i] ?? ''}
												onChangeText={(v) => escribir(i, v)}
												keyboardType="decimal-pad"
												maxLength={4}
												maxFontSizeMultiplier={1.15}
												accessibilityLabel={`Nota de prueba para ${n.nombre}, de 0 a 20`}
											/>
										) : (
											<T
												l={n.nota === null ? 'cuerpo' : 'principal'}
												c={n.nota === null ? 'suave' : 'texto'}
												color={perdida ? C.letraDpi : undefined}
												style={[
													s.Nota,
													n.nota !== null && !perdida && s.publicada,
												]}
												maxFontSizeMultiplier={1.15}
												numberOfLines={1}
												adjustsFontSizeToFit
											>
												{n.nota === null ? '—' : sinCeros(n.nota)}
											</T>
										)}
										<T
											l={aporta === null ? 'cuerpo' : 'detalle'}
											color={
												perdida
													? C.texto
													: aporta === null || probando
														? C.suave
														: color
											}
											style={s.Aporta}
											maxFontSizeMultiplier={1.15}
										>
											{aporta === null ? '—' : `+${enPuntos(aporta)}`}
										</T>
									</>
								)}
							</View>
							{perdida && (
								<T l="detalle">
									{cerrado
										? 'Por el DPI, esta evaluación valió 0.'
										: 'Tienes DPI: no puedes dar esta evaluación y vale 0. Aprobar el curso depende de tus otras notas.'}
								</T>
							)}
						</View>
					);
				})}
				{!cerrado && dpi && !enSuNota && (
					<View style={[s.dpi, s.dpiSuelto]}>
						<T l="detalle">
							Tienes DPI: no puedes dar la última evaluación y vale 0. Aprobar el
							curso depende de tus otras notas.
						</T>
					</View>
				)}
				{!cerrado && (
					<>
						<Linea />
						<View ref={pruebas ? blanco : undefined} style={s.pie}>
							<Dato nombre="Mínimo para aprobar" valor={String(NOTA_APROBATORIA)} />
							{aviso ? (
								<T l="cuerpoFuerte" accessibilityLiveRegion="polite">
									{aviso}
								</T>
							) : (
								// Hacia arriba: con 12.24 no alcanza, con 12.3 sí.
								necesita !== null && (
									<Dato
										nombre="Necesitas en lo que falta"
										valor={String(Math.ceil(necesita * 10 - 1e-6) / 10)}
									/>
								)
							)}
						</View>
					</>
				)}
			</Tarjeta>
			{(soloPesos || curso.notasGuardadas) && (
				<T l="detalle" c="suave">
					{soloPesos
						? 'UPC ya no muestra la nota de cada evaluación de este curso.'
						: 'Guardadas en tu teléfono. UPC ya no las muestra.'}
				</T>
			)}
			{necesita !== null && (
				<Blanco n="simular">
					<Boton
						tipo="fuerte"
						icono={pruebas ? 'x' : 'calculator'}
						texto={pruebas ? 'Cerrar el simulador' : 'Simular mis notas'}
						onPress={() => setPruebas(pruebas ? null : {})}
					/>
				</Blanco>
			)}
		</>
	);
}

/** En Carmesí el color del curso no se lee sobre el fondo rojo: va en blanco. */
function useColorPuntos(nombre: string) {
	const { modo, C } = useColores();
	const tono = useTonoCurso()(nombre);
	return modo === 'rojo' ? C.texto : tono.icono;
}

/** Su propio toque ya abre o cierra el globo: si además contara como fuera, lo volvería a abrir. */
const noEsFuera = (e: GestureResponderEvent) => e.stopPropagation();

/** Los puntos de los 20 que ya son tuyos, un tramo por nota. El mínimo solo se dice al tocar su punto. */
function Puntos({
	curso,
	notas,
	ganados,
}: {
	curso: CursoCiclo;
	notas: Evaluacion[];
	ganados: number;
}) {
	const { modo, s } = useEstilos(estilos);
	const color = useColorPuntos(curso.nombre);
	const [abierto, setAbierto] = useState<'minimo' | 'perdidos' | null>(null);
	const alternar = (x: 'minimo' | 'perdidos') => setAbierto(abierto === x ? null : x);
	useToqueFuera(!!abierto, () => setAbierto(null));
	/** Cuánto pesa lo que ya no se puede dar por DPI, en %. */
	const perdido = notas.filter(esDpiLaNota).reduce((suma, n) => suma + n.peso, 0);
	return (
		<Tarjeta style={s.puntos}>
			<View style={s.titular} accessible>
				<T l="pantalla" color={color} style={s.ganados}>
					{enPuntos(ganados)}
				</T>
				<View style={s.todo}>
					<T l="cuerpoFuerte">puntos ya ganados</T>
					<T l="detalle" c="suave">
						de los 20 del curso
					</T>
				</View>
			</View>
			<View style={s.medida}>
				<View style={s.via}>
					{notas.map((n, i) => {
						const aporta = aportaDe(n);
						return (
							!!aporta && (
								<View
									key={i}
									style={{
										width: `${aporta * 5}%`,
										backgroundColor: color,
										opacity: i % 2 ? 0.68 : 1,
									}}
								/>
							)
						);
					})}
				</View>
				{perdido > 0 && (
					<Pressable
						style={[s.perdidos, { width: `${perdido}%` }]}
						onTouchStart={noEsFuera}
						onPress={() => alternar('perdidos')}
						hitSlop={{ top: 14, bottom: 14 }}
						accessibilityRole="button"
						accessibilityLabel="Ver los puntos que ya no puedes ganar"
						accessibilityState={{ expanded: abierto === 'perdidos' }}
					>
						{RAYAS.map((x) => (
							<View
								key={x}
								style={[s.rayita, { left: x, backgroundColor: rojoSobre(modo) }]}
							/>
						))}
					</Pressable>
				)}
				<Pressable
					style={s.marca}
					onTouchStart={noEsFuera}
					onPress={() => alternar('minimo')}
					accessibilityRole="button"
					accessibilityLabel="Ver el mínimo para aprobar"
					accessibilityState={{ expanded: abierto === 'minimo' }}
				>
					<View style={s.raya} />
					{/* El globo de las rayas pasa por encima: el punto asomaría detrás. */}
					{abierto !== 'perdidos' && <View style={s.punto} />}
				</Pressable>
				{abierto === 'minimo' && (
					<Globo en={NOTA_APROBATORIA * 5} alto={42}>
						{`Mínimo para aprobar: ${NOTA_APROBATORIA}`}
					</Globo>
				)}
				{abierto === 'perdidos' && (
					<Globo en={Math.min(90, 100 - perdido / 2)} alto={22}>
						{`${enPuntos(perdido / 5)} puntos que ya no puedes ganar`}
					</Globo>
				)}
			</View>
		</Tarjeta>
	);
}

/** shortcut: rayas para una barra de hasta 580 puntos; en una tableta más ancha habría que contarlas con su ancho. */
const RAYAS = Array.from({ length: 50 }, (_, i) => i * 12 - 12);

const PUNTA = { ancho: 30, alto: 12 };
/** Sube y baja en curva, para que la punta nazca del globo y no parezca otra pieza. */
const punta = (color: string) =>
	dibujoQuieto(PUNTA.ancho, PUNTA.alto, [
		grupo(
			figura({
				c: true,
				v: [
					[0, 11],
					[15, 1],
					[30, 11],
					[30, 12],
					[0, 12],
				],
				i: [
					[0, 0],
					[-3, 0],
					[-7, 0],
					[0, 0],
					[0, 0],
				],
				o: [
					[7, 0],
					[3, 0],
					[0, 0],
					[0, 0],
					[0, 0],
				],
			}),
			relleno(color)
		),
	]);

/** Mensaje corto que señala un lugar de la barra: `en` es ese lugar, en % del ancho, y `alto`, dónde va la punta. */
function Globo({ en, alto, children }: { en: number; alto: number; children: string }) {
	const { C, s } = useEstilos(estilos);
	const [fondo, letra] = C.globo;
	return (
		<View style={[s.lugarGlobo, { top: alto + PUNTA.alto - 1 }]} pointerEvents="none">
			<View style={s.globo}>
				<T
					l="cuerpoFuerte"
					color={letra}
					maxFontSizeMultiplier={1.15}
					accessibilityLiveRegion="polite"
				>
					{children}
				</T>
			</View>
			{/* Después del globo: así su sombra no oscurece la punta. */}
			<LottieView
				key={fondo}
				source={punta(fondo)}
				style={[s.punta, { left: `${en}%` }]}
				loop={false}
			/>
		</View>
	);
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.dato} accessible>
			<T l="detalle" c="suave" style={s.todo}>
				{nombre}
			</T>
			<T l="cuerpoFuerte">{valor}</T>
		</View>
	);
}

/** UPC publica «15.00»: basta con 15. Las letras (DPI, NR) quedan igual. */
const sinCeros = (nota: string) => String(numero(nota) ?? nota);

/** Cuando ya no hay una nota que buscar. */
function sinVuelta(necesita: number) {
	if (necesita === 0) return `Ya aseguraste ${NOTA_APROBATORIA} aunque saques 0 en lo que falta.`;
	if (necesita > 20) return `Con lo que falta ya no se llega a ${NOTA_APROBATORIA}.`;
	return null;
}

function simulado(notas: Evaluacion[], pruebas: Record<number, string>) {
	const con = notas.map((n, i) => ({ ...n, nota: n.nota ?? (pruebas[i]?.trim() || null) }));
	const { va } = promedio(con, NOTA_APROBATORIA);
	if (va === null || !con.every((n) => numero(n.nota) !== null))
		return 'Escribe las notas que crees que sacarás.';
	const final = enPuntos(va);
	return aprueba(va)
		? `Terminarías con ${final}: apruebas.`
		: `Terminarías con ${final}: no llegas a ${NOTA_APROBATORIA}.`;
}

const estilos = enModos((C) => {
	const columna = { textAlign: 'right' as const, fontVariant: ['tabular-nums' as const] };
	return StyleSheet.create({
		todo: { flex: 1 },
		cabecera: { flexDirection: 'row', gap: 6, paddingBottom: 6 },
		fila: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 6,
			minHeight: 56,
			paddingVertical: 8,
		},
		Peso: { width: 42, ...columna },
		Nota: { width: 60, ...columna },
		publicada: { fontSize: 22, lineHeight: 28 },
		Aporta: { width: 54, ...columna },
		entrada: {
			...L.cuerpoFuerte,
			width: 60,
			minHeight: 44,
			paddingVertical: 0,
			paddingHorizontal: 2,
			textAlign: 'center',
			borderRadius: 14,
			borderWidth: 1.5,
			borderColor: C.suave,
			color: C.texto,
		},
		pie: { gap: 6, paddingTop: 12 },
		dato: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		dpi: {
			...C.fondoDpi,
			marginHorizontal: -10,
			paddingHorizontal: C.fondoDpi.borderWidth ? 9 : 10,
			paddingBottom: 12,
			marginBottom: 10,
			borderRadius: 20,
		},
		dpiSuelto: { paddingTop: 12 },
		// Por encima del cuadro de abajo, para que el globo no quede tapado.
		puntos: { zIndex: 1 },
		titular: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		ganados: { fontSize: 60, lineHeight: 63 },
		medida: { height: 46, marginTop: 14 },
		via: {
			flexDirection: 'row',
			gap: 2,
			height: 20,
			borderRadius: 10,
			overflow: 'hidden',
			backgroundColor: C.linea,
		},
		marca: {
			position: 'absolute',
			left: `${NOTA_APROBATORIA * 5}%`,
			top: -5,
			width: 48,
			height: 51,
			marginLeft: -24,
			alignItems: 'center',
		},
		raya: { width: 3, height: 30, borderRadius: 2, backgroundColor: C.texto },
		punto: {
			width: 12,
			height: 12,
			marginTop: 4,
			borderRadius: 6,
			backgroundColor: C.texto,
		},
		perdidos: {
			position: 'absolute',
			right: 0,
			height: 20,
			borderTopRightRadius: 10,
			borderBottomRightRadius: 10,
			overflow: 'hidden',
		},
		rayita: {
			position: 'absolute',
			top: -8,
			width: 3,
			height: 36,
			transform: [{ rotate: '45deg' }],
		},
		lugarGlobo: { position: 'absolute', left: 0, right: 0, alignItems: 'flex-end' },
		globo: {
			minWidth: '80%',
			alignItems: 'center',
			borderRadius: 18,
			paddingVertical: 8,
			paddingHorizontal: 14,
			backgroundColor: C.globo[0],
			boxShadow: '0px 8px 22px rgba(0, 0, 0, 0.3)',
		},
		punta: {
			position: 'absolute',
			top: 1 - PUNTA.alto,
			width: PUNTA.ancho,
			height: PUNTA.alto,
			marginLeft: -PUNTA.ancho / 2,
		},
	});
});
