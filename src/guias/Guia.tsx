import { useContext, useEffect, useEffectEvent, useState } from 'react';
import { Animated, BackHandler, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConAnimaciones, suave } from '../diseno/animacion';
import { llevarA, medir, type Rect } from '../diseno/foco';
import { Icono } from '../diseno/Icono';
import { Boton } from '../diseno/piezas';
import { bienSobre, enModos, useEstilos } from '../diseno/tema';
import { T } from '../diseno/Texto';
import { guiaDe, type Guia as QueGuia } from './guias';
import { type EnGuia } from './useGuia';

/** Aire entre lo señalado y su borde. */
const AIRE = 6;
/** Lo oscuro es el borde de una vista enorme con un hueco: así funciona en todos los Android. */
const VELO = 1500;
const LADO = 20;
/** Entre lo señalado y la tarjeta, contando la flecha. */
const SEPARA = AIRE + 22;
const CADA = 90;

const iguales = (a: Rect, b: Rect) =>
	Math.abs(a.x - b.x) < 1 &&
	Math.abs(a.y - b.y) < 1 &&
	Math.abs(a.ancho - b.ancho) < 1 &&
	Math.abs(a.alto - b.alto) < 1;

/** El tutorial, encima de la app: oscurece todo menos lo que señala y explica cada paso. */
export function Guia({
	en,
	sigue,
	onSiguiente,
	onAtras,
	onSalir,
	onSeguir,
}: {
	en: EnGuia;
	sigue?: QueGuia;
	onSiguiente: () => void;
	onAtras: () => void;
	onSalir: () => void;
	onSeguir: (g: QueGuia) => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const anima = useContext(ConAnimaciones);
	const { top, bottom } = useSafeAreaInsets();
	const { pasos, final } = guiaDe(en.id);
	const paso = pasos[en.paso];
	const clave = `${en.id}:${en.paso}`;
	const [pantalla, setPantalla] = useState({ ancho: 0, alto: 0 });
	const [altoTarjeta, setAltoTarjeta] = useState(210);
	// Android redondea el alto según dónde cae: sin esto, centrarla cambia su alto y vuelve a centrarla sin fin.
	const guardarAlto = (alto: number) => (antes: number) =>
		Math.abs(antes - alto) < 1 ? antes : alto;
	const teclado = useTeclado();
	/** Lo señalado, ya quieto en su sitio, y de qué paso es. `null`: no se encontró y la tarjeta va sola. */
	const [puesto, setPuesto] = useState<{ clave: string; r: Rect | null } | null>(null);

	const piso = Math.min(pantalla.alto - bottom, teclado ?? Infinity);
	const cabeAbajo = (r: Rect, alto: number) => r.y + r.alto + SEPARA + alto < piso - 8;
	const cabeArriba = (r: Rect, alto: number) => r.y - SEPARA - alto > top + 8;
	const cabe = (r: Rect, alto: number) => cabeAbajo(r, alto) || cabeArriba(r, alto);
	/** Donde se escribe o se toca de verdad, la tarjeta no puede tapar nada: sin sitio, queda en un renglón. */
	const [altoCompacta, setAltoCompacta] = useState(76);
	const esCompacta = (r: Rect) => !!paso?.libre && (teclado !== null || !cabe(r, altoTarjeta));
	const seVe = useEffectEvent(
		(r: Rect) =>
			r.y > top && r.y + r.alto < piso && cabe(r, esCompacta(r) ? altoCompacta : altoTarjeta)
	);
	const nombre = paso && (paso.blanco === 'curso' ? `curso:${en.curso}` : paso.blanco);
	// Se mide todo el tiempo: la pantalla cambia, se desliza o sale el teclado, y el borde lo sigue.
	useEffect(() => {
		if (!nombre || !pantalla.alto) return;
		let vivo = true,
			antes: Rect | null = null,
			ultimo: Rect | null = null,
			llevado = false,
			espera = 0,
			vueltas = 0;
		const mirar = () => {
			if (espera > 0) return void espera--;
			medir(nombre, (r) => {
				if (!vivo) return;
				vueltas++;
				if (!r) {
					// Algo que UPC no mandó: se explica igual.
					if (vueltas === 14 && !ultimo) setPuesto({ clave, r: null });
					return;
				}
				const quieto = antes && iguales(antes, r);
				antes = r;
				if (!quieto || (ultimo && iguales(ultimo, r))) return;
				if (!llevado && !seVe(r)) {
					llevado = true;
					llevarA(nombre, 24, anima);
					espera = anima ? 4 : 1;
					return;
				}
				ultimo = r;
				setPuesto({ clave, r });
			});
		};
		mirar();
		const reloj = setInterval(mirar, CADA);
		return () => {
			vivo = false;
			clearInterval(reloj);
		};
	}, [nombre, clave, pantalla.alto, anima]);

	const atras = useEffectEvent(() => onSalir());
	// El último en registrarse responde primero: va después de la pantalla y de la sección que abrió este paso.
	useEffect(() => {
		let oye: { remove: () => void } | undefined;
		const espera = setTimeout(() => {
			oye = BackHandler.addEventListener('hardwareBackPress', () => {
				atras();
				return true;
			});
		}, 0);
		return () => {
			clearTimeout(espera);
			oye?.remove();
		};
	}, [clave]);

	const listo = puesto?.clave === clave;
	const r = paso ? (puesto?.r ?? null) : null;
	const hueco = r && {
		x: r.x - AIRE,
		y: r.y - AIRE,
		ancho: r.ancho + 2 * AIRE,
		alto: r.alto + 2 * AIRE,
	};
	const compacta = !!r && esCompacta(r);
	const alto = compacta ? altoCompacta : altoTarjeta;
	const abajo = !!r && (cabeAbajo(r, alto) || (!compacta && !cabeArriba(r, alto)));
	const conFlecha = !!r && cabe(r, alto);
	const avanza = (
		<Boton
			chico
			texto={paso?.libre ? 'Listo' : 'Siguiente'}
			onPress={() => {
				Keyboard.dismiss();
				onSiguiente();
			}}
		/>
	);
	return (
		<View
			style={StyleSheet.absoluteFill}
			pointerEvents="box-none"
			onLayout={(e) => {
				const { width: ancho, height: alto } = e.nativeEvent.layout;
				setPantalla({ ancho, alto });
			}}
		>
			<Foco hueco={hueco} radio={paso?.radio ?? 0} pantalla={pantalla} />
			{listo && hueco ? (
				<>
					<Tapa style={{ left: 0, right: 0, top: 0, height: Math.max(0, hueco.y) }} />
					<Tapa style={{ left: 0, right: 0, top: hueco.y + hueco.alto, bottom: 0 }} />
					<Tapa
						style={{
							left: 0,
							width: Math.max(0, hueco.x),
							top: hueco.y,
							height: hueco.alto,
						}}
					/>
					<Tapa
						style={{
							left: hueco.x + hueco.ancho,
							right: 0,
							top: hueco.y,
							height: hueco.alto,
						}}
					/>
					{!paso.libre && (
						<Pressable
							style={{
								position: 'absolute',
								left: hueco.x,
								top: hueco.y,
								width: hueco.ancho,
								height: hueco.alto,
							}}
							onPress={onSiguiente}
							// Hace lo mismo que «Siguiente», que ya se lee.
							accessible={false}
						/>
					)}
				</>
			) : (
				<Tapa style={StyleSheet.absoluteFill} />
			)}
			{paso && listo && (
				<Aparece
					key={clave}
					onLayout={(h) => (compacta ? setAltoCompacta : setAltoTarjeta)(guardarAlto(h))}
					style={[
						s.tarjeta,
						!r
							? { top: (pantalla.alto - alto) / 2 }
							: abajo
								? { top: Math.min(r.y + r.alto + SEPARA, piso - alto - 8) }
								: { top: Math.max(r.y - SEPARA - alto, top + 8) },
					]}
				>
					{conFlecha && (
						<View
							style={[
								s.flecha,
								abajo ? s.flechaArriba : s.flechaAbajo,
								{
									left:
										Math.min(
											pantalla.ancho - 2 * LADO - 44,
											Math.max(24, r.x + r.ancho / 2 - LADO - 10)
										) || 24,
								},
							]}
						/>
					)}
					{compacta ? (
						<View style={s.fila}>
							<T l="tarjeta" style={s.todo} maxFontSizeMultiplier={1.2}>
								{paso.titulo}
							</T>
							{avanza}
						</View>
					) : (
						<>
							<View style={s.fila}>
								<View
									style={s.puntos}
									accessible
									accessibilityLabel={`Paso ${en.paso + 1} de ${pasos.length}`}
								>
									{pasos.map((_, i) => (
										<View
											key={i}
											style={[s.punto, i === en.paso && s.puntoActual]}
										/>
									))}
								</View>
								<Texto texto="Salir" suave onPress={onSalir} />
							</View>
							<View accessibilityLiveRegion="polite" style={s.cuerpo}>
								<T
									l="bloque"
									maxFontSizeMultiplier={1.3}
									accessibilityRole="header"
								>
									{paso.titulo}
								</T>
								<T c="suave" maxFontSizeMultiplier={1.3}>
									{paso.texto}
									{en.ejemplo && en.paso === 0
										? ' Este es inventado, solo para mostrarte cómo se usa.'
										: ''}
								</T>
							</View>
							<View style={s.fila}>
								{en.paso > 0 ? <Texto texto="Atrás" onPress={onAtras} /> : <View />}
								{avanza}
							</View>
						</>
					)}
				</Aparece>
			)}
			{!paso && (
				<Aparece
					key={clave}
					onLayout={(h) => setAltoTarjeta(guardarAlto(h))}
					style={[s.tarjeta, s.final, { top: (pantalla.alto - altoTarjeta) / 2 }]}
				>
					<Icono n="check-circle" tam={76} color={bienSobre(C, modo)} />
					<T l="pantalla" style={s.centro} maxFontSizeMultiplier={1.3}>
						{final[0]}
					</T>
					<T c="suave" style={s.centro} maxFontSizeMultiplier={1.3}>
						{final[1]}
					</T>
					<View style={s.acciones}>
						<Boton texto="Terminar" onPress={onSalir} />
						{sigue && (
							<Texto
								texto={`Seguir con «${sigue.nombre}»`}
								onPress={() => onSeguir(sigue)}
							/>
						)}
					</View>
				</Aparece>
			)}
		</View>
	);
}

/** A qué altura de la pantalla empieza el teclado; `null` si está cerrado. */
function useTeclado() {
	const [desde, setDesde] = useState<number | null>(null);
	useEffect(() => {
		const sale = Keyboard.addListener('keyboardDidShow', (e) =>
			setDesde(e.endCoordinates.screenY)
		);
		const entra = Keyboard.addListener('keyboardDidHide', () => setDesde(null));
		return () => {
			sale.remove();
			entra.remove();
		};
	}, []);
	return desde;
}

/** Lo oscuro y el borde claro, que viajan de un lugar al siguiente. */
function Foco({
	hueco,
	radio,
	pantalla,
}: {
	hueco: Rect | null;
	radio: number;
	pantalla: { ancho: number; alto: number };
}) {
	const { s } = useEstilos(estilos);
	const anima = useContext(ConAnimaciones);
	const [v] = useState(() => ({
		x: new Animated.Value(0),
		y: new Animated.Value(0),
		ancho: new Animated.Value(0),
		alto: new Animated.Value(0),
		radio: new Animated.Value(0),
	}));
	const [borde] = useState(() => new Animated.Value(0));
	const [aparece] = useState(() => new Animated.Value(anima ? 0 : 1));
	useEffect(() => {
		Animated.timing(aparece, { toValue: 1, duration: 220, useNativeDriver: false }).start();
	}, [aparece]);
	// Sin nada que señalar, el hueco se cierra en el centro.
	const { x, y, ancho, alto } = hueco ?? {
		x: pantalla.ancho / 2,
		y: pantalla.alto / 2,
		ancho: 0,
		alto: 0,
	};
	const r = hueco ? Math.min(radio, alto / 2, ancho / 2) : 0;
	const seVe = !!hueco;
	useEffect(() => {
		if (!pantalla.alto) return;
		const ir = (valor: Animated.Value, toValue: number) =>
			Animated.timing(valor, {
				toValue,
				duration: anima ? 380 : 0,
				easing: suave,
				// Mueve medidas: el motor nativo no puede. Son dos vistas y menos de medio segundo.
				useNativeDriver: false,
			});
		const viaje = Animated.parallel([
			ir(v.x, x),
			ir(v.y, y),
			ir(v.ancho, ancho),
			ir(v.alto, alto),
			ir(v.radio, r),
			ir(borde, seVe ? 1 : 0),
		]);
		viaje.start();
		return () => viaje.stop();
	}, [x, y, ancho, alto, r, seVe, anima, v, borde, pantalla.alto]);
	const marco = (grosor: number) => ({
		left: Animated.subtract(v.x, grosor),
		top: Animated.subtract(v.y, grosor),
		width: Animated.add(v.ancho, 2 * grosor),
		height: Animated.add(v.alto, 2 * grosor),
		borderRadius: Animated.add(v.radio, grosor),
		borderWidth: grosor,
	});
	return (
		<Animated.View style={[StyleSheet.absoluteFill, { opacity: aparece }]} pointerEvents="none">
			<Animated.View style={[s.velo, marco(VELO)]} />
			<Animated.View style={[s.halo, marco(9), { opacity: borde }]} />
			<Animated.View style={[s.borde, marco(3.5), { opacity: borde }]} />
		</Animated.View>
	);
}

/** Detiene los toques fuera de lo señalado. */
function Tapa({ style }: { style: object }) {
	return (
		<View style={[{ position: 'absolute' }, style]} onStartShouldSetResponder={() => true} />
	);
}

function Texto({
	texto,
	suave: apagado,
	onPress,
}: {
	texto: string;
	suave?: boolean;
	onPress: () => void;
}) {
	const { s } = useEstilos(estilos);
	return (
		<Pressable
			onPress={onPress}
			hitSlop={10}
			style={({ pressed }) => [s.accion, pressed && s.presionado]}
			accessibilityRole="button"
		>
			<T l="cuerpoFuerte" c={apagado ? 'suave' : 'texto'} style={s.centro}>
				{texto}
			</T>
		</Pressable>
	);
}

function Aparece({
	style,
	onLayout,
	children,
}: {
	style: object;
	onLayout: (alto: number) => void;
	children: React.ReactNode;
}) {
	const anima = useContext(ConAnimaciones);
	const [v] = useState(() => new Animated.Value(anima ? 0 : 1));
	useEffect(() => {
		Animated.timing(v, {
			toValue: 1,
			delay: 160,
			duration: 240,
			useNativeDriver: true,
		}).start();
	}, [v]);
	return (
		<Animated.View
			style={[style, { opacity: v }]}
			onLayout={(e) => onLayout(e.nativeEvent.layout.height)}
			accessibilityViewIsModal
		>
			{children}
		</Animated.View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		velo: { position: 'absolute', borderColor: C.veloGuia },
		halo: { position: 'absolute', borderColor: 'rgba(255, 255, 255, 0.28)' },
		borde: { position: 'absolute', borderColor: '#FFFFFF' },
		tarjeta: {
			position: 'absolute',
			left: LADO,
			right: LADO,
			maxWidth: 520,
			borderRadius: 28,
			paddingVertical: 16,
			paddingHorizontal: 20,
			backgroundColor: C.guia,
		},
		flecha: {
			position: 'absolute',
			width: 20,
			height: 20,
			borderRadius: 5,
			transform: [{ rotate: '45deg' }],
			backgroundColor: C.guia,
		},
		flechaArriba: { top: -9 },
		flechaAbajo: { bottom: -9 },
		fila: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: 12,
		},
		puntos: { flexDirection: 'row', gap: 6, paddingVertical: 8 },
		punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.linea },
		puntoActual: { width: 20, backgroundColor: C.texto },
		cuerpo: { gap: 4, marginTop: 6, marginBottom: 14 },
		todo: { flex: 1 },
		accion: { minHeight: 40, justifyContent: 'center' },
		presionado: { opacity: 0.6 },
		final: { alignItems: 'center', gap: 6, paddingVertical: 26 },
		centro: { textAlign: 'center' },
		acciones: { alignSelf: 'stretch', gap: 10, marginTop: 16 },
	})
);
