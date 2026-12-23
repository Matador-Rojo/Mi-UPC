import { useContext, useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { type Actualizaciones } from '../../app/useActualizaciones';
import { ConAnimaciones } from '../../diseno/animacion';
import { Aro } from '../../diseno/Aro';
import { Icono } from '../../diseno/Icono';
import { LogoLleno } from '../../diseno/LogoLleno';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, CuadroIcono, Fila, Lista } from '../../diseno/piezas';
import { ambarSobre, bienSobre, colorDelLogo, enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { leerNotas } from '../../telefono/actualizador';
import { PARTES } from './partes';

const MB = 1024 * 1024;
const PASOS = ['Descargar', 'Comprobar', 'Instalar'];

/** La versión nueva llegando al teléfono: el logo y el círculo se llenan juntos y, al completarse, se puede instalar. */
export function Descarga({
	actualizaciones: a,
	onVolver,
}: {
	actualizaciones: Actualizaciones;
	onVolver: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const { nueva, lista, instalando, cortada } = a;
	const hasta = lista ? 100 : (cortada ?? a.progreso ?? 0);
	const { valor, visto } = useSuave(hasta);
	const total = Math.round((nueva?.tamano ?? 0) / MB);
	const verde = bienSobre(C, modo);
	const color = lista ? verde : cortada !== null ? ambarSobre(C, modo) : C.boton;
	const puntos = nueva ? leerNotas(nueva.notas).secciones : [];
	return (
		<Subpantalla
			titulo="Actualizar"
			sub={nueva ? `Mi UPC ${nueva.version}` : undefined}
			onVolver={onVolver}
			pie={
				instalando ? null : lista ? (
					<>
						<T l="detalle" c="suave" style={s.centro}>
							La app se cierra para instalar. Tus datos se conservan.
						</T>
						<Boton texto="Instalar ahora" onPress={a.instalar} />
						<Pressable
							onPress={onVolver}
							style={({ pressed }) => [s.luego, pressed && s.presionado]}
							accessibilityRole="button"
						>
							<T l="cuerpoFuerte">Más tarde</T>
						</Pressable>
					</>
				) : cortada !== null ? (
					<Boton
						icono="arrows-clockwise"
						texto="Descargar de nuevo"
						onPress={a.descargar}
					/>
				) : (
					<Boton tipo="suave" texto="Seguir usando la app" onPress={onVolver} />
				)
			}
		>
			<View style={s.todo}>
				<Pasos en={lista ? 2 : cortada === null && hasta >= 99 ? 1 : 0} />
				<Late activo={instalando}>
					<View
						accessible
						accessibilityRole="progressbar"
						accessibilityLabel="Descarga"
						accessibilityValue={{ min: 0, max: 100, now: hasta }}
					>
						<Aro
							tam={236}
							grosor={16}
							parte={instalando ? 1 : visto / 100}
							color={color}
							via={C.linea}
						>
							<LogoLleno tam={120} lleno={valor} color={colorDelLogo(C, modo)} />
						</Aro>
					</View>
				</Late>
				<View style={s.texto} accessibilityLiveRegion="polite">
					{lista || cortada !== null ? (
						<T l="pantalla" style={s.centro} maxFontSizeMultiplier={1.2}>
							{instalando
								? `Instalando la ${nueva?.version}`
								: lista
									? 'Lista para instalar'
									: 'Se cortó la descarga'}
						</T>
					) : (
						<T l="aula" maxFontSizeMultiplier={1.1}>
							{Math.round(visto)}%
						</T>
					)}
					{lista && !instalando ? (
						<View style={s.sello}>
							<Icono n="shield-check" tam={22} color={C.bien} />
							<T l="detalleFuerte" c="bien" style={s.encoge}>
								Comprobada: es la original de Mi UPC
							</T>
						</View>
					) : (
						<T c="suave" style={s.centro}>
							{instalando
								? `La app se cierra unos segundos.\n${a.avisara ? 'Te avisamos al terminar.' : 'Vuelve a abrirla después.'}`
								: cortada !== null
									? `Iba en ${cortada} %. Tu versión de ahora sigue igual.`
									: hasta >= 99
										? 'Comprobando que sea la original…'
										: [
												total > 0 &&
													`${Math.round((total * visto) / 100)} de ${total} MB`,
												a.falta,
											]
												.filter(Boolean)
												.join(', ')}
						</T>
					)}
				</View>
			</View>
			{!lista && puntos.length > 0 && (
				<View style={s.grupo}>
					<T l="tarjeta">Lo que está llegando</T>
					<Lista>
						{puntos.flatMap(({ tipo, puntos: lista }) =>
							lista
								.slice(0, 2)
								.map((p, i) => (
									<Fila
										key={`${tipo}${i}`}
										izquierda={
											<CuadroIcono
												icono={PARTES[tipo].icono}
												tono={PARTES[tipo].tono}
												tam={36}
											/>
										}
										titulo={(p.titulo || p.texto).replace(/\.$/, '')}
										sub={p.titulo ? p.texto : undefined}
									/>
								))
						)}
					</Lista>
				</View>
			)}
		</Subpantalla>
	);
}

/** Descargar, comprobar e instalar: en cuál va. */
function Pasos({ en }: { en: number }) {
	const { C, s } = useEstilos(estilos);
	return (
		<View style={s.pasos} accessible accessibilityLabel={`Paso ${en + 1} de 3: ${PASOS[en]}`}>
			{PASOS.map((nombre, i) => (
				<View key={nombre} style={s.paso}>
					{i > 0 && <View style={s.raya} />}
					<View style={[s.punto, i === en && s.puntoAhora, i < en && s.puntoListo]}>
						{i < en ? (
							<View style={s.check} />
						) : (
							<T
								l="chicoFuerte"
								color={i === en ? C.sobreElegido : C.suave}
								maxFontSizeMultiplier={1}
							>
								{i + 1}
							</T>
						)}
					</View>
					<T l="detalleFuerte" c={i === en ? 'texto' : 'suave'} maxFontSizeMultiplier={1}>
						{nombre}
					</T>
				</View>
			))}
		</View>
	);
}

/** Mientras se instala, el logo late. */
function Late({ activo, children }: { activo: boolean; children: ReactNode }) {
	const anima = useContext(ConAnimaciones);
	const [late] = useState(() => new Animated.Value(1));
	useEffect(() => {
		if (!activo || !anima) return;
		const a = (toValue: number, duration: number) =>
			Animated.timing(late, {
				toValue,
				duration,
				easing: Easing.inOut(Easing.quad),
				useNativeDriver: true,
			});
		const latido = Animated.loop(Animated.sequence([a(1.06, 420), a(1, 520)]));
		latido.start();
		return () => {
			latido.stop();
			late.setValue(1);
		};
	}, [activo, anima, late]);
	return <Animated.View style={{ transform: [{ scale: late }] }}>{children}</Animated.View>;
}

/** El avance llega a saltos: esto lo lleva de uno a otro. `valor` va de 0 a 1 para el logo y `visto`, de 0 a 100. */
function useSuave(hasta: number) {
	const anima = useContext(ConAnimaciones);
	const [valor] = useState(() => new Animated.Value(hasta / 100));
	const [visto, setVisto] = useState(hasta);
	useEffect(() => {
		const oye = valor.addListener(({ value }) => setVisto(value * 100));
		return () => valor.removeListener(oye);
	}, [valor]);
	useEffect(() => {
		const cambio = Animated.timing(valor, {
			toValue: hasta / 100,
			duration: anima ? 350 : 0,
			easing: Easing.out(Easing.quad),
			useNativeDriver: false,
		});
		cambio.start();
		return () => cambio.stop();
	}, [valor, hasta, anima]);
	return {
		valor: valor.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
		visto,
	};
}

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		todo: { alignItems: 'center', gap: 26 },
		luego: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
		presionado: { opacity: 0.6 },
		centro: { textAlign: 'center' },
		texto: { alignItems: 'center', gap: 4, minHeight: 100 },
		grupo: { gap: 12 },
		encoge: { flexShrink: 1 },
		sello: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 8,
			marginTop: 8,
			maxWidth: '100%',
			paddingVertical: 9,
			paddingHorizontal: 14,
			borderRadius: 22,
			backgroundColor: C.bienSuave,
		},
		pasos: { flexDirection: 'row', alignItems: 'center', gap: 8 },
		paso: { flexDirection: 'row', alignItems: 'center', gap: 7 },
		raya: { width: 14, height: 2, backgroundColor: C.linea },
		punto: {
			width: 24,
			height: 24,
			borderRadius: 12,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.linea,
		},
		puntoAhora: { backgroundColor: C.elegido },
		puntoListo: { backgroundColor: bienSobre(C, modo) },
		check: {
			width: 6,
			height: 11,
			marginTop: -3,
			borderRightWidth: 2.5,
			borderBottomWidth: 2.5,
			borderColor: modo === 'claro' ? '#FFFFFF' : C.fondo,
			transform: [{ rotate: '45deg' }],
		},
	})
);
