import Storage from 'expo-sqlite/kv-store';
import { useEffect, useRef, useState } from 'react';
import {
	Animated,
	BackHandler,
	Easing,
	Image,
	PixelRatio,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccesoFotoTiu, useFotoTiu, VistaAccesoFotoTiu } from './AccesoFotoTiu';
import { SIN_FOTO } from './CambiarFoto';
import { enModos, F, useEstilos } from './estilo';
import {
	claveFotoTiu,
	estadoTiu,
	fechaTiu,
	horaTiu,
	HORAS_TIU,
	nombreTiu,
	type Alumno,
} from './miupc';

type Props = {
	alumno: Alumno;
	oid?: string;
	comprobado: number;
	actualizando: boolean;
	onActualizar: () => void;
	onVolver: () => void;
};

/**
 * Copia de la pantalla de TIU Offline, con los datos que envía UPC. La foto se carga con la cuenta.
 * Sus colores son fijos y no salen de `estilo.ts`: el modo oscuro no la cambia.
 */
export function Tiu({ alumno, oid, comprobado, actualizando, onActualizar, onVolver }: Props) {
	const { e, s } = useEstilos(estilos);
	const [ahora, setAhora] = useState(() => new Date());
	const [foto, setFoto] = useState(() => Storage.getItemSync(claveFotoTiu(alumno.codUsuario)));
	const fotoTiu = useFotoTiu(alumno, oid, setFoto);
	const estado = estadoTiu(alumno.estado, comprobado, ahora.getTime());
	const mostrandoAcceso = fotoTiu.abierto && !foto && estado === 'vigente';
	useAtras(() => {
		if (mostrandoAcceso) fotoTiu.cancelar();
		else onVolver();
	});
	const { top, bottom } = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const t = medidas(width, PixelRatio.getFontScale());

	useEffect(() => {
		const reloj = setInterval(() => setAhora(new Date()), 250);
		return () => clearInterval(reloj);
	}, []);

	if (mostrandoAcceso) {
		return (
			<View style={s.pantallaTiu}>
				<View
					style={[s.franja, { height: top, top: -top, backgroundColor: '#FFFFFF' }]}
					pointerEvents="none"
				/>
				<View
					style={[
						s.franja,
						{ height: bottom, bottom: -bottom, backgroundColor: '#FFFFFF' },
					]}
					pointerEvents="none"
				/>
				<VistaAccesoFotoTiu
					codigo={alumno.codUsuario}
					pedirCuenta={fotoTiu.pedirCuenta}
					onCodigo={(code, verificador, nonce) => {
						void fotoTiu.completar(code, verificador, nonce);
					}}
					onCancelar={fotoTiu.cancelar}
					onError={fotoTiu.fallar}
				/>
			</View>
		);
	}
	return (
		<View style={s.pantallaTiu}>
			<View
				style={[s.franja, { height: top, top: -top, backgroundColor: '#F8FAFF' }]}
				pointerEvents="none"
			/>
			<View
				style={[s.franja, { height: bottom, bottom: -bottom, backgroundColor: '#FFFFFF' }]}
				pointerEvents="none"
			/>
			<View style={s.cabecera}>
				<Pressable
					onPress={onVolver}
					style={s.volverTiu}
					accessibilityRole="button"
					accessibilityLabel="Volver"
				>
					<View style={s.flechaTiu} />
				</Pressable>
				<Text style={s.tituloTiu} accessibilityRole="header">
					TIU VIRTUAL
				</Text>
			</View>
			{estado !== 'vigente' ? (
				<View style={s.aviso}>
					<Text style={[e.titulo, s.centro]}>
						{estado === 'inactivo'
							? 'TIU no disponible'
							: 'Hay que comprobar tu matrícula'}
					</Text>
					<Text style={[e.texto, s.centro]}>
						{estado === 'inactivo'
							? `UPC indica que tu estado es "${alumno.estado}".`
							: `Pasaron más de ${HORAS_TIU} horas desde la última comprobación. Conéctate a internet y actualiza.`}
					</Text>
					<Pressable
						style={e.boton}
						onPress={onActualizar}
						disabled={actualizando}
						accessibilityRole="button"
					>
						<Text style={e.botonTexto}>
							{actualizando ? 'Actualizando…' : 'Actualizar'}
						</Text>
					</Pressable>
				</View>
			) : (
				<ScrollView
					contentContainerStyle={s.contenido}
					showsVerticalScrollIndicator={false}
				>
					<View
						style={[
							t.carne,
							!foto && { paddingTop: t.circulo.top + t.circulo.height + 16 },
						]}
					>
						<Cielo ancho={width} />
						<View style={t.reloj}>
							<Text style={t.hora} allowFontScaling={false}>
								{horaTiu(ahora)}
							</Text>
						</View>
						<View style={t.dia}>
							<Text style={t.fecha} allowFontScaling={false}>
								{fechaTiu(ahora)}
							</Text>
						</View>
						<View style={t.circulo}>
							<Image
								source={foto ? { uri: foto } : SIN_FOTO.claro}
								style={foto ? t.foto : t.sinFoto}
								fadeDuration={0}
								accessibilityLabel={foto ? 'Foto de perfil' : 'Sin foto'}
							/>
						</View>
						{!foto && (
							<AccesoFotoTiu
								alumno={alumno}
								actualizando={actualizando}
								avance={fotoTiu.avance}
								error={fotoTiu.error}
								onActualizar={onActualizar}
								onAbrir={fotoTiu.abrir}
							/>
						)}
						<View style={t.tarjeta}>
							<Text style={t.nombre} allowFontScaling={false}>
								{nombreTiu(alumno)}
							</Text>
							<Text style={t.etiqueta} allowFontScaling={false}>
								Código de alumno:
							</Text>
							<Text style={t.valor} allowFontScaling={false}>
								{alumno.codAlumno}
							</Text>
							<Text style={t.etiqueta} allowFontScaling={false}>
								ID Banner:
							</Text>
							<Text style={t.valor} allowFontScaling={false}>
								{alumno.idBanner}
							</Text>
							<Text style={[t.valor, t.carrera]} allowFontScaling={false}>
								{alumno.carrera.toUpperCase()}
							</Text>
							<Text
								style={t.campus}
								allowFontScaling={false}
							>{`📍  ${/^campus /i.test(alumno.campus) ? '' : 'Campus '}${alumno.campus}`}</Text>
						</View>
					</View>
				</ScrollView>
			)}
		</View>
	);
}

/** El botón atrás del teléfono hace lo mismo que la flecha. */
function useAtras(onVolver: () => void) {
	const volver = useRef(onVolver);
	useEffect(() => {
		volver.current = onVolver;
	});
	useEffect(() => {
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			volver.current();
			return true;
		});
		return () => atras.remove();
	}, []);
}

/** Encabezado con flecha de las demás pantallas. */
export function Barra({ titulo, onVolver }: { titulo: string; onVolver: () => void }) {
	const { s } = useEstilos(estilos);
	useAtras(onVolver);
	return (
		<View style={s.barra}>
			<Pressable
				onPress={onVolver}
				style={s.volver}
				accessibilityRole="button"
				accessibilityLabel="Volver"
			>
				<View style={s.flecha} />
			</Pressable>
			<Text style={s.titulo} accessibilityRole="header">
				{titulo}
			</Text>
		</View>
	);
}

// Centro (x, y) y escala de cada nube, sobre un paisaje de 440 x 702.
const NUBES = [
	[278.5, 349.5, 0.71287],
	[185.5, 297.5, 0.54455],
	[142.25, 376, 0.35705],
	[361.5, 309.5, 0.35705],
	[23.5, 365.5, 0.2008],
	[60.5, 328.5, 0.35705],
];

/** Paisaje estirado hasta llenar el carné. Las nubes avanzan un ancho de pantalla cada 4 segundos; la segunda copia evita el corte. */
function Cielo({ ancho }: { ancho: number }) {
	const { s } = useEstilos(estilos);
	const [fase] = useState(() => new Animated.Value(0));
	useEffect(() => {
		const vuelta = Animated.loop(
			Animated.timing(fase, {
				toValue: 1,
				duration: 4000,
				easing: Easing.linear,
				useNativeDriver: true,
			})
		);
		vuelta.start();
		return () => vuelta.stop();
	}, [fase]);
	return (
		<View
			style={s.cielo}
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<Image source={require('../assets/tiu-cielo.jpg')} style={s.paisaje} fadeDuration={0} />
			<Animated.View
				style={[
					StyleSheet.absoluteFill,
					{
						transform: [
							{
								translateX: fase.interpolate({
									inputRange: [0, 1],
									outputRange: [0, -ancho],
								}),
							},
						],
					},
				]}
			>
				{[0, 440].flatMap((copia) =>
					NUBES.map(([x, y, k]) => (
						<Image
							key={`${copia}-${x}`}
							source={require('../assets/tiu-nube.png')}
							fadeDuration={0}
							style={[
								s.nube,
								{
									left: `${((x + copia - 50.5 * k) / 440) * 100}%`,
									top: `${((y - 16 * k) / 702) * 100}%`,
									width: `${((101 * k) / 440) * 100}%`,
									height: `${((32 * k) / 702) * 100}%`,
								},
							]}
						/>
					))
				)}
			</Animated.View>
		</View>
	);
}

/** Medidas de TIU Offline: están sobre una pantalla de 1080 de ancho. La letra crece además con el ajuste del teléfono. */
function medidas(ancho: number, letra: number) {
	const u = (n: number) => (n * ancho) / 1080;
	const f = (n: number) => u(n) * letra;
	const gris = { fontFamily: F.texto, color: '#45546C', textAlign: 'center' } as const;
	return StyleSheet.create({
		carne: {
			flexGrow: 1,
			minHeight: u(2012),
			paddingTop: u(1115),
			paddingBottom: u(105),
			justifyContent: 'flex-end',
		},
		reloj: {
			position: 'absolute',
			left: u(295),
			top: u(54),
			width: u(491),
			height: u(166),
			borderRadius: 8,
			backgroundColor: '#DBD9FF',
			alignItems: 'center',
			justifyContent: 'center',
		},
		hora: { fontFamily: F.texto, fontSize: f(96), color: '#000000' },
		dia: {
			position: 'absolute',
			left: u(30),
			top: u(238),
			width: u(1020),
			height: u(64),
			justifyContent: 'center',
		},
		fecha: { ...gris, fontSize: f(42) },
		// La foto mide 370 x 552 y la corta arriba y abajo un círculo más ancho.
		circulo: {
			position: 'absolute',
			left: u(264),
			top: u(379),
			width: u(552),
			height: u(552),
			borderRadius: u(276),
			overflow: 'hidden',
			alignItems: 'center',
		},
		foto: { width: u(370), height: u(552) },
		sinFoto: { width: u(628), height: u(552) },
		tarjeta: {
			marginLeft: u(53),
			width: u(974),
			borderRadius: 12,
			backgroundColor: '#FFFFFF',
			paddingHorizontal: u(42),
			paddingVertical: u(52),
		},
		// paddingTop deja sitio a las tildes, que con lineHeight se recortan; marginBottom compensa ese interlineado.
		nombre: {
			fontFamily: F.titular,
			fontSize: f(105),
			lineHeight: f(118),
			paddingTop: f(10.5),
			marginBottom: -f(7),
			color: '#EB0029',
			textAlign: 'center',
		},
		etiqueta: { ...gris, fontSize: f(37), paddingTop: u(21) },
		valor: { ...gris, fontWeight: '700', fontSize: f(42), paddingTop: u(10) },
		carrera: { paddingTop: u(42) },
		campus: { ...gris, fontSize: f(42), paddingTop: u(13) },
	});
}

const estilos = enModos((C) =>
	StyleSheet.create({
		barra: {
			flexDirection: 'row',
			alignItems: 'center',
			height: 61,
			borderBottomWidth: 1,
			borderColor: C.lineaTiu,
		},
		volver: { width: 72, height: 60, alignItems: 'center', justifyContent: 'center' },
		flecha: {
			width: 11,
			height: 11,
			borderLeftWidth: 3,
			borderBottomWidth: 3,
			borderColor: C.rojo,
			transform: [{ rotate: '45deg' }],
			marginLeft: 4,
		},
		// Solano queda más alta en Android que en la vista web: paddingTop y lineHeight la bajan hasta la altura de la oficial.
		titulo: {
			fontFamily: F.titular,
			fontSize: 19.8,
			lineHeight: 24,
			paddingTop: 3.5,
			color: C.fuerte,
		},

		pantallaTiu: { flex: 1, backgroundColor: '#F8FAFF' },
		// Continúan el color del TIU detrás de la barra de estado y de los botones del teléfono.
		franja: { position: 'absolute', left: 0, right: 0 },
		cabecera: {
			height: 61,
			borderBottomWidth: 1,
			borderColor: '#D4DEEF',
			justifyContent: 'center',
		},
		volverTiu: { position: 'absolute', left: 12, top: 2, width: 48, height: 56 },
		flechaTiu: {
			position: 'absolute',
			left: 21.76,
			top: 23.4,
			width: 8.49,
			height: 8.49,
			borderLeftWidth: 2,
			borderBottomWidth: 2,
			borderColor: '#EB0029',
			transform: [{ rotate: '45deg' }],
		},
		tituloTiu: { marginLeft: 72, fontFamily: F.tituloTiu, fontSize: 20, color: '#000000' },
		aviso: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
		centro: { textAlign: 'center' },
		contenido: { flexGrow: 1 },
		cielo: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
		paisaje: { position: 'absolute', width: '100%', height: '100%', resizeMode: 'stretch' },
		nube: { position: 'absolute', resizeMode: 'stretch' },
	})
);
