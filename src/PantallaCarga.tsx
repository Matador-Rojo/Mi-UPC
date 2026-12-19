import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import {
	AccessibilityInfo,
	Animated,
	Easing,
	StyleSheet,
	useWindowDimensions,
	View,
} from 'react-native';
import { enModos, F, useEstilos } from './estilo';

type Props = {
	/** Indica si las fuentes ya cargaron: hasta entonces la intro espera con el logo completo. */
	listo: boolean;
	/** Se llama cuando termina la salida, para desmontar la pantalla. */
	onTerminar: () => void;
};

const MS_INTRO = 1350;
const MS_SALIDA = 1000;
const LADO = 132;
const ZOOM = 18;
/** Momento de la salida en que los haces ya tapan todo y el logo puede desaparecer. */
const DENTRO = 0.46;
/** Anchos relativos de los haces de luz, de izquierda a derecha. */
const ANCHOS = [4, 2, 6, 3, 7, 2, 5, 3, 8, 3, 4, 2, 7, 3, 6, 2, 4];

/** Parte de una línea de tiempo, muestreada: el motor nativo no acepta curvas dentro de `interpolate`. */
function tramo(
	tiempo: Animated.Value,
	[desde, hasta]: [number, number],
	[de, a]: [number, number],
	curva: (u: number) => number,
	unidad = ''
) {
	const pasos = Array.from({ length: 25 }, (_, i) => i / 24);
	const valores = pasos.map((u) => de + (a - de) * curva(u));
	return tiempo.interpolate({
		inputRange: pasos.map((u) => desde + (hasta - desde) * u),
		outputRange: (unidad ? valores.map((v) => `${v}${unidad}`) : valores) as number[],
		extrapolate: 'clamp',
	});
}

const suave = Easing.inOut(Easing.cubic);
const frena = Easing.out(Easing.cubic);
/** Se balancea cada vez menos, como una flama que se asienta. */
const balanceo = (u: number) => 1 - (1 - u) * Math.cos(2.5 * Math.PI * u);
/** La cámara acelera al acercarse. */
const acercar = (u: number) => (ZOOM ** (u * u) - 1) / (ZOOM - 1);

function crearAnimacion() {
	const intro = new Animated.Value(0);
	const salida = new Animated.Value(0);
	return {
		intro,
		salida,
		degradado: tramo(intro, [0, 0.25], [0, 1], suave),
		// La cuna crece desde abajo hacia las dos puntas.
		verCuna: tramo(intro, [0.04, 0.08], [0, 1], frena),
		giro: tramo(intro, [0.04, 0.5], [180, 0], suave, 'deg'),
		contragiro: tramo(intro, [0.04, 0.5], [-180, 0], suave, 'deg'),
		// La flama se enciende desde su base.
		anchoFlama: tramo(intro, [0.3, 0.6], [0, 1], frena),
		altoFlama: tramo(intro, [0.3, 0.72], [0, 1], Easing.out(Easing.back(1.8))),
		giroFlama: tramo(intro, [0.3, 0.92], [-9, 0], balanceo, 'deg'),
		verBrillo: tramo(intro, [0.32, 0.7], [0, 1], frena),
		escalaBrillo: tramo(intro, [0.32, 1], [0.35, 1], frena),
		subeTexto: tramo(intro, [0.52, 0.84], [44, 0], Easing.out(Easing.exp)),
		// Salida: toma impulso y entra en la flama.
		impulso: tramo(salida, [0, 0.12], [1, 0.93], suave),
		zoom: tramo(salida, [0.1, DENTRO], [1, ZOOM], acercar),
		verTexto: tramo(salida, [0, 0.16], [1, 0], suave),
		verHaces: tramo(salida, [0.32, DENTRO - 0.01], [0, 1], suave),
		verEscena: tramo(salida, [DENTRO, DENTRO + 0.01], [1, 0], suave),
	};
}

/** Intro al abrir la app: se enciende la flama del logo, la cámara entra en ella y se abre en haces de luz. */
export function PantallaCarga({ listo, onTerminar }: Props) {
	const { C, s } = useEstilos(estilos);
	const { width } = useWindowDimensions();
	const [anim] = useState(crearAnimacion);
	const [verTodo] = useState(() => new Animated.Value(1));
	const [fase, setFase] = useState<'intro' | 'completa' | 'quieta'>('intro');

	useEffect(() => {
		let vivo = true;
		void AccessibilityInfo.isReduceMotionEnabled()
			.catch(() => false)
			.then((reducido) => {
				if (!vivo) return;
				if (reducido) {
					anim.intro.setValue(1);
					setFase('quieta');
					return;
				}
				Animated.timing(anim.intro, {
					toValue: 1,
					duration: MS_INTRO,
					easing: Easing.linear,
					useNativeDriver: true,
				}).start(({ finished }) => {
					if (vivo && finished) setFase('completa');
				});
			});
		return () => {
			vivo = false;
			anim.intro.stopAnimation();
		};
	}, [anim]);

	useEffect(() => {
		if (!listo || fase === 'intro') return;
		const salida =
			fase === 'quieta'
				? Animated.timing(verTodo, {
						toValue: 0,
						duration: 240,
						delay: 300,
						useNativeDriver: true,
					})
				: Animated.timing(anim.salida, {
						toValue: 1,
						duration: MS_SALIDA,
						easing: Easing.linear,
						useNativeDriver: true,
					});
		salida.start(({ finished }) => {
			if (finished) onTerminar();
		});
		// Solo depende de la fase: si cambiara `onTerminar`, la salida no debe empezar de nuevo.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [anim, verTodo, fase, listo]);

	return (
		<Animated.View
			style={[s.capa, { opacity: verTodo }]}
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<Animated.View style={[s.capa, s.escena, { opacity: anim.verEscena }]}>
				<Animated.View style={[s.capa, { opacity: anim.degradado }]}>
					<LinearGradient
						colors={C.atmDegradado}
						locations={[0, 0.48, 1]}
						start={{ x: 0.1, y: 0 }}
						end={{ x: 0.9, y: 1 }}
						style={s.capa}
					/>
				</Animated.View>
				<Animated.View
					style={[s.logo, { transform: [{ scale: anim.impulso }, { scale: anim.zoom }] }]}
				>
					<Animated.Image
						source={require('../assets/intro/brillo.png')}
						fadeDuration={0}
						style={[
							s.brillo,
							{
								opacity: anim.verBrillo,
								transform: [{ scale: anim.escalaBrillo }],
							},
						]}
					/>
					<Animated.View style={[s.capa, { opacity: anim.verCuna }]}>
						<View style={[s.mitad, s.izquierda]}>
							<Animated.View
								style={[
									s.mitad,
									s.izquierda,
									s.ejeDerecho,
									{ transform: [{ rotate: anim.contragiro }] },
								]}
							>
								<Animated.Image
									source={require('../assets/intro/cuna.png')}
									fadeDuration={0}
									style={[
										s.pieza,
										s.izquierda,
										s.tinte,
										{ transform: [{ rotate: anim.giro }] },
									]}
								/>
							</Animated.View>
						</View>
						<View style={[s.mitad, s.derecha]}>
							<Animated.View
								style={[
									s.mitad,
									s.izquierda,
									s.ejeIzquierdo,
									{ transform: [{ rotate: anim.giro }] },
								]}
							>
								<Animated.Image
									source={require('../assets/intro/cuna.png')}
									fadeDuration={0}
									style={[
										s.pieza,
										s.corrida,
										s.tinte,
										{ transform: [{ rotate: anim.contragiro }] },
									]}
								/>
							</Animated.View>
						</View>
					</Animated.View>
					<Animated.Image
						source={require('../assets/intro/llama.png')}
						fadeDuration={0}
						style={[
							s.pieza,
							s.tinte,
							s.baseFlama,
							{
								transform: [
									{ rotate: anim.giroFlama },
									{ scaleX: anim.anchoFlama },
									{ scaleY: anim.altoFlama },
								],
							},
						]}
					/>
				</Animated.View>
				<Animated.View style={[s.firma, { opacity: anim.verTexto }]}>
					{/* Sin la letra cargada saldría con la del teléfono y ya no cambiaría. */}
					{listo && (
						<Animated.Text
							style={[s.titulo, { transform: [{ translateY: anim.subeTexto }] }]}
							allowFontScaling={false}
						>
							Mi UPC
						</Animated.Text>
					)}
				</Animated.View>
			</Animated.View>
			<Animated.View style={[s.capa, { opacity: anim.verHaces }]}>
				<Haces salida={anim.salida} ancho={width} />
			</Animated.View>
		</Animated.View>
	);
}

/** El interior de la flama: haces que tapan la pantalla y se abren desde el centro, como si la cámara los cruzara. */
function Haces({ salida, ancho }: { salida: Animated.Value; ancho: number }) {
	const { C } = useEstilos(estilos);
	const total = ANCHOS.reduce((a, b) => a + b, 0);
	return ANCHOS.map((peso, i) => {
		const antes = ANCHOS.slice(0, i).reduce((a, b) => a + b, 0);
		// De -1 (borde izquierdo) a 1 (borde derecho).
		const lugar = ((antes + peso / 2) / total) * 2 - 1;
		const empieza = DENTRO + 0.2 * Math.abs(lugar);
		const tiempo: [number, number] = [empieza, empieza + 0.34];
		const lejos = Math.sign(lugar) * ancho * (0.08 + 0.4 * Math.abs(lugar));
		const tono = C.introHaces[i % C.introHaces.length];
		return (
			<Animated.View
				key={i}
				style={{
					position: 'absolute',
					top: 0,
					bottom: 0,
					// Un punto de más a cada lado: que no se vean rendijas antes de abrirse.
					left: (antes / total) * ancho - 1,
					width: (peso / total) * ancho + 2,
					opacity: tramo(salida, [empieza + 0.2, empieza + 0.34], [1, 0], suave),
					transform: [
						{ translateX: tramo(salida, tiempo, [0, lejos], Easing.in(Easing.quad)) },
						{ scaleX: tramo(salida, tiempo, [1, 0.03], frena) },
					],
				}}
			>
				<LinearGradient
					colors={[C.introHaces[0], tono, C.introHaces[0]]}
					locations={[0, 0.3 + 0.4 * ((i * 0.37) % 1), 1]}
					style={StyleSheet.absoluteFill}
				/>
			</Animated.View>
		);
	});
}

const estilos = enModos((C) =>
	StyleSheet.create({
		capa: { ...StyleSheet.absoluteFill },
		escena: {
			backgroundColor: C.fondo,
			alignItems: 'center',
			justifyContent: 'center',
		},
		// El zoom apunta al cuerpo de la flama, no al centro del logo.
		logo: { width: LADO, height: LADO, marginBottom: 64, transformOrigin: '50% 38%' },
		brillo: {
			position: 'absolute',
			left: -LADO * 0.85,
			top: -LADO * 0.97,
			width: LADO * 2.7,
			height: LADO * 2.7,
			tintColor: C.introBrillo,
		},
		pieza: { position: 'absolute', top: 0, left: 0, width: LADO, height: LADO },
		tinte: { tintColor: C.rojo },
		baseFlama: { transformOrigin: '51% 76%' },
		mitad: {
			position: 'absolute',
			top: 0,
			width: LADO / 2,
			height: LADO,
			overflow: 'hidden',
		},
		izquierda: { left: 0 },
		derecha: { left: LADO / 2 },
		corrida: { left: -LADO / 2 },
		ejeDerecho: { transformOrigin: '100% 50%' },
		ejeIzquierdo: { transformOrigin: '0% 50%' },
		firma: {
			position: 'absolute',
			top: '50%',
			marginTop: LADO / 2,
			height: 44,
			overflow: 'hidden',
		},
		titulo: {
			fontFamily: F.editorial,
			fontSize: 30,
			lineHeight: 44,
			fontWeight: '700',
			letterSpacing: 0.4,
			color: C.texto,
		},
	})
);
