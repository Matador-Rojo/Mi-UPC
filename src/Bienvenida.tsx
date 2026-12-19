import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
	BackHandler,
	Image,
	Linking,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { avisar } from './Avisos';
import { enModos, ESTILO_INICIAL, F, useEstilos, type EstiloVisual } from './estilo';
import { Barra } from './Tiu';
import { hostDe } from './miupc';
import { Web } from './Web';

// Página de Microsoft a la que lleva la UPC para cambiar la contraseña. Se abre dentro de la app en un WebView; la app no lee lo que escribe el alumno.
const RECUPERAR = 'https://passwordreset.microsoftonline.com/';
const FRASE_ACTIVAR = 'PRIMER PASO OBLIGATORIO: ACTIVA TU CUENTA';
const WHATSAPP_UPC = {
	numero: '962 222 408',
	limpio: '962222408',
	enlace: 'https://wa.me/51962222408',
};
const HITOS_ATM = [
	{ num: '01', texto: 'Abre chat' },
	{ num: '02', texto: 'Pega en lupa' },
	{ num: '03', texto: 'Sigue el mensaje' },
] as const;
const PASOS_NORDICO = [
	{ num: '1', texto: 'Abre chat' },
	{ num: '2', texto: 'Usa lupa' },
	{ num: '3', texto: 'Sigue pasos' },
] as const;

// PlusJakartaSans tiene un ligero sesgo vertical en Android; 1px lo centra ópticamente dentro de botones y píldoras.
const AJUSTE_ANDROID_ATM = Platform.OS === 'android' ? 1 : 0;

type Props = {
	aviso?: string;
	cargando: boolean;
	onEntrar: () => void;
	/** Por defecto arranca en Atmosférico; Póster Solano y Nórdico Limpio quedan guardados para Configuración. */
	estiloVisual?: EstiloVisual;
};

type PropsPortada = {
	aviso?: string;
	cargando: boolean;
	onEntrar: () => void;
	onRecuperar: () => void;
	onActivar: () => void;
};

/** Bienvenida y activación con 3 estilos guardados: Atmosférico (por defecto), Póster Solano y Nórdico Limpio. */
export function Bienvenida({ aviso, cargando, onEntrar, estiloVisual = ESTILO_INICIAL }: Props) {
	const [vista, setVista] = useState<'portada' | 'activar' | 'recuperar'>('portada');
	if (vista === 'recuperar')
		return (
			<PaginaWeb
				titulo="RECUPERAR CLAVE"
				url={RECUPERAR}
				onVolver={() => setVista('portada')}
			/>
		);
	if (vista === 'activar') {
		if (estiloVisual === 'poster')
			return <ActivarPoster onVolver={() => setVista('portada')} />;
		if (estiloVisual === 'nordico')
			return <ActivarNordico onVolver={() => setVista('portada')} />;
		return <ActivarAtmosferico onVolver={() => setVista('portada')} />;
	}

	const propsPortada: PropsPortada = {
		aviso,
		cargando,
		onEntrar,
		onRecuperar: () => setVista('recuperar'),
		onActivar: () => setVista('activar'),
	};
	if (estiloVisual === 'poster') return <PortadaPoster {...propsPortada} />;
	if (estiloVisual === 'nordico') return <PortadaNordico {...propsPortada} />;
	return <PortadaAtmosferico {...propsPortada} />;
}

/** Lógica común de "Activa tu cuenta": botón atrás de Android, copiado en 1 toque y apertura de WhatsApp. */
function useActivar(onVolver: () => void) {
	const [copiado, setCopiado] = useState<'numero' | 'frase' | null>(null);
	const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
	const volverRef = useRef(onVolver);
	useEffect(() => {
		volverRef.current = onVolver;
	});

	useEffect(() => {
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			volverRef.current();
			return true;
		});
		return () => {
			atras.remove();
			if (reloj.current) clearTimeout(reloj.current);
		};
	}, []);

	const copiar = async (tipo: 'numero' | 'frase', valor: string) => {
		try {
			await Clipboard.setStringAsync(valor);
			setCopiado(tipo);
			if (reloj.current) clearTimeout(reloj.current);
			reloj.current = setTimeout(() => setCopiado(null), 2200);
		} catch {
			avisar('No se pudo copiar', 'Copia el texto manualmente.');
		}
	};

	const abrirWhatsapp = () => {
		Linking.openURL(WHATSAPP_UPC.enlace).catch(() => {
			avisar(
				'No se pudo abrir WhatsApp',
				`Copia el número ${WHATSAPP_UPC.numero} y escríbele desde el equipo donde tengas WhatsApp.`,
				[
					{ text: 'Cerrar', style: 'cancel' },
					{ text: 'Copiar número', onPress: () => copiar('numero', WHATSAPP_UPC.limpio) },
				]
			);
		});
	};

	return { copiado, copiar, abrirWhatsapp };
}

/* ========================================================================== */
/*  OPCIÓN A · ATMOSFÉRICO (POR DEFECTO)                                      */
/* ========================================================================== */

/** Degradado de borde a borde: sale de la zona segura para cubrir también la barra de estado y la de navegación. */
export function FondoAtmosferico() {
	const { C } = useEstilos(estilosAtm);
	const { top, bottom } = useSafeAreaInsets();
	return (
		<LinearGradient
			colors={C.atmDegradado}
			locations={[0, 0.48, 1]}
			start={{ x: 0.1, y: 0 }}
			end={{ x: 0.9, y: 1 }}
			style={{ position: 'absolute', left: 0, right: 0, top: -top, bottom: -bottom }}
			pointerEvents="none"
		/>
	);
}

function PortadaAtmosferico({ aviso, cargando, onEntrar, onRecuperar, onActivar }: PropsPortada) {
	const { C, s } = useEstilos(estilosAtm);

	return (
		<View style={s.todo}>
			<FondoAtmosferico />
			<Image
				source={require('../assets/logo-upc.png')}
				style={[s.marcaAgua, { tintColor: C.atmMarcaAgua }]}
				importantForAccessibility="no"
			/>
			<ScrollView contentContainerStyle={s.contenido} showsVerticalScrollIndicator={false}>
				<View style={s.marca}>
					<Image
						source={require('../assets/logo-upc.png')}
						style={[s.logo, { tintColor: C.rojo }]}
						accessibilityLabel="Logo de la UPC"
					/>
					<Text style={s.marcaTexto}>Mi UPC</Text>
				</View>

				<View style={s.centro}>
					<View style={s.cejaFila}>
						<View style={s.punto} />
						<Text style={s.ceja}>PORTAL ESTUDIANTIL</Text>
					</View>

					<Text style={s.titulo} accessibilityRole="header">
						{'Tu campus.\n'}
						<Text style={s.tituloRojo}>A tu ritmo.</Text>
					</Text>

					<Text style={s.texto}>
						Ingresa con tu cuenta institucional y lleva toda tu experiencia UPC en un
						solo lugar.
					</Text>

					{aviso && (
						<View style={s.cajaError} accessibilityLiveRegion="polite">
							<Text style={s.errorTexto}>{aviso}</Text>
						</View>
					)}

					<Pressable
						style={({ pressed }) => [
							s.ctaPildora,
							(pressed || cargando) && s.presionado,
						]}
						disabled={cargando}
						onPress={onEntrar}
						accessibilityRole="button"
					>
						<View style={s.ctaFila}>
							<Text style={s.ctaTexto}>
								{cargando ? 'Cargando tus datos…' : 'Iniciar sesión'}
							</Text>
							{!cargando && (
								<View style={s.ctaFlecha}>
									<FlechaDerecha color={C.sobreBoton} />
								</View>
							)}
						</View>
					</Pressable>
				</View>

				<View style={s.pie}>
					<Pressable
						onPress={onRecuperar}
						hitSlop={10}
						style={s.enlaceToque}
						accessibilityRole="button"
					>
						<Text style={s.enlaceSuave}>Olvidé mi contraseña</Text>
					</Pressable>
					<Pressable
						onPress={onActivar}
						hitSlop={10}
						style={s.enlaceToque}
						accessibilityRole="button"
					>
						<Text style={s.enlaceRojo}>Activa tu cuenta aquí</Text>
					</Pressable>
				</View>
			</ScrollView>
		</View>
	);
}

function ActivarAtmosferico({ onVolver }: { onVolver: () => void }) {
	const { C, s } = useEstilos(estilosAtm);
	const { copiado, copiar, abrirWhatsapp } = useActivar(onVolver);

	return (
		<View style={s.todo}>
			<FondoAtmosferico />
			<Image
				source={require('../assets/logo-upc.png')}
				style={[s.marcaAguaAct, { tintColor: C.atmMarcaAgua }]}
				importantForAccessibility="no"
			/>
			<ScrollView contentContainerStyle={s.contenidoAct} showsVerticalScrollIndicator={false}>
				<View style={s.navLimpia}>
					<Pressable
						onPress={onVolver}
						hitSlop={10}
						style={({ pressed }) => [s.btnAtras, pressed && s.presionado]}
						accessibilityRole="button"
						accessibilityLabel="Volver"
					>
						<FlechaAtras color={C.rojo} />
					</Pressable>
					<Text style={s.navEtiqueta}>ACTIVACIÓN</Text>
				</View>

				<View style={s.cabeceraAct}>
					<Text style={s.tituloAct} accessibilityRole="header">
						{'Actívala desde\n'}
						<Text style={s.tituloRojo}>WhatsApp.</Text>
					</Text>
					<Text style={s.subAct}>Solo si nunca activaste tu cuenta en la Intranet.</Text>
				</View>

				<View style={s.bandas}>
					<View style={s.banda}>
						<View style={s.filaNumero}>
							<View style={s.colFlexible}>
								<Text style={s.microEtiqueta}>WHATSAPP OFICIAL UPC</Text>
								<Text style={s.numero} selectable>
									{WHATSAPP_UPC.numero}
								</Text>
							</View>
							<Pressable
								onPress={() => copiar('numero', WHATSAPP_UPC.limpio)}
								style={({ pressed }) => [
									s.btnFantasma,
									copiado === 'numero' && s.btnCopiado,
									pressed && s.presionado,
								]}
								accessibilityRole="button"
								accessibilityLabel="Copiar número de WhatsApp oficial de la UPC"
							>
								<Text
									style={[
										s.btnFantasmaTxt,
										copiado === 'numero' && s.btnCopiadoTxt,
									]}
								>
									{copiado === 'numero' ? '✓ Copiado' : 'Copiar'}
								</Text>
							</Pressable>
						</View>
					</View>

					<View style={s.banda}>
						<Text style={[s.microEtiqueta, s.microRoja]}>
							BUSCA CON LA LUPA EN EL CHAT
						</Text>
						<Text style={s.frase} selectable>
							{FRASE_ACTIVAR}
						</Text>
						<Pressable
							onPress={() => copiar('frase', FRASE_ACTIVAR)}
							style={({ pressed }) => [
								s.btnFantasma,
								s.btnFraseMargen,
								copiado === 'frase' && s.btnCopiado,
								pressed && s.presionado,
							]}
							accessibilityRole="button"
							accessibilityLabel="Copiar frase para buscar en WhatsApp"
						>
							<Text
								style={[s.btnFantasmaTxt, copiado === 'frase' && s.btnCopiadoTxt]}
							>
								{copiado === 'frase' ? '✓ Frase copiada' : 'Copiar frase'}
							</Text>
						</Pressable>
					</View>
				</View>

				<View style={s.flujo}>
					{HITOS_ATM.map((hito, i) => (
						<View
							key={hito.num}
							style={i < HITOS_ATM.length - 1 ? s.tramoConFlecha : s.tramoFinal}
						>
							<View style={s.hito}>
								<Text style={s.hitoNum}>{hito.num}</Text>
								<Text style={s.hitoTxt}>{hito.texto}</Text>
							</View>
							{i < HITOS_ATM.length - 1 && (
								<View style={s.flechaTramo}>
									<FlechaPaso color={C.suave} />
								</View>
							)}
						</View>
					))}
				</View>

				<Pressable
					onPress={abrirWhatsapp}
					style={({ pressed }) => [s.ctaAncho, pressed && s.presionado]}
					accessibilityRole="button"
				>
					<View style={s.ctaFila}>
						<Text style={s.ctaTexto}>Abrir WhatsApp de la UPC</Text>
						<View style={s.ctaFlecha}>
							<FlechaDerecha color={C.sobreBoton} />
						</View>
					</View>
				</Pressable>
			</ScrollView>
		</View>
	);
}

/* ========================================================================== */
/*  OPCIÓN B · PÓSTER SOLANO (GUARDADO PARA CONFIGURACIÓN)                    */
/* ========================================================================== */

function PortadaPoster({ aviso, cargando, onEntrar, onRecuperar, onActivar }: PropsPortada) {
	const { C, s } = useEstilos(estilosPoster);

	return (
		<View style={s.todo}>
			<ScrollView contentContainerStyle={s.contenido} showsVerticalScrollIndicator={false}>
				<View style={s.cabecera}>
					<Text style={s.etiqueta}>PORTAL ESTUDIANTIL</Text>
					<Image
						source={require('../assets/logo-upc.png')}
						style={[s.logo, { tintColor: C.rojo }]}
						accessibilityLabel="Logo de la UPC"
					/>
				</View>

				<View style={s.centro}>
					<View style={s.rayitas}>
						<View style={s.rayitaRoja} />
						<View style={s.rayitaLila} />
					</View>

					<Text style={s.titulo} accessibilityRole="header">
						{'MI UPC\n'}
						<Text style={s.tituloRojo}>CONTIGO</Text>
					</Text>

					<Text style={s.texto}>
						Accede con tu cuenta institucional a todo lo que necesitas en tu vida
						universitaria.
					</Text>
				</View>

				<View style={s.bloqueAcciones}>
					{aviso && (
						<View style={s.cajaError} accessibilityLiveRegion="polite">
							<Text style={s.errorTexto}>{aviso}</Text>
						</View>
					)}

					<Pressable
						style={({ pressed }) => [s.ctaAncho, (pressed || cargando) && s.presionado]}
						disabled={cargando}
						onPress={onEntrar}
						accessibilityRole="button"
					>
						<Text style={s.ctaTexto}>
							{cargando ? 'Cargando tus datos…' : 'Iniciar sesión'}
						</Text>
					</Pressable>

					<View style={s.enlaces}>
						<Pressable
							onPress={onRecuperar}
							hitSlop={10}
							style={s.enlaceToque}
							accessibilityRole="button"
						>
							<Text style={s.enlaceSuave}>Olvidé mi contraseña</Text>
							<Chevron color={C.suave} />
						</Pressable>
						<Pressable
							onPress={onActivar}
							hitSlop={10}
							style={s.enlaceToque}
							accessibilityRole="button"
						>
							<Text style={s.enlaceRojo}>Activa tu cuenta aquí</Text>
							<Chevron color={C.rojo} />
						</Pressable>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}

function ActivarPoster({ onVolver }: { onVolver: () => void }) {
	const { C, s } = useEstilos(estilosPoster);
	const { copiado, copiar, abrirWhatsapp } = useActivar(onVolver);

	return (
		<View style={s.todo}>
			<ScrollView contentContainerStyle={s.contenidoAct} showsVerticalScrollIndicator={false}>
				<View style={s.navLimpia}>
					<Pressable
						onPress={onVolver}
						hitSlop={10}
						style={({ pressed }) => [s.btnAtras, pressed && s.presionado]}
						accessibilityRole="button"
						accessibilityLabel="Volver"
					>
						<FlechaAtras color={C.rojo} />
					</Pressable>
					<Text style={s.navNota}>Solo si nunca usaste Intranet</Text>
				</View>

				<View style={s.cabeceraAct}>
					<View style={s.rayitas}>
						<View style={s.rayitaRojaChica} />
						<View style={s.rayitaLilaChica} />
					</View>
					<Text style={s.tituloAct} accessibilityRole="header">
						{'ACTIVA TU '}
						<Text style={s.tituloRojo}>CUENTA</Text>
					</Text>
				</View>

				<View style={s.manual}>
					<View style={s.filaPaso}>
						<Text style={s.indice}>01</Text>
						<View style={s.colPaso}>
							<Text style={s.pasoTitulo}>WhatsApp oficial de UPC</Text>
							<View style={s.filaNumero}>
								<Text style={s.numeroSolano} selectable>
									{WHATSAPP_UPC.numero}
								</Text>
								<Pressable
									onPress={() => copiar('numero', WHATSAPP_UPC.limpio)}
									style={({ pressed }) => [
										s.chip,
										copiado === 'numero' && s.chipCopiado,
										pressed && s.presionado,
									]}
									accessibilityRole="button"
									accessibilityLabel="Copiar número de WhatsApp oficial de la UPC"
								>
									<Text
										style={[
											s.chipTxt,
											copiado === 'numero' && s.chipCopiadoTxt,
										]}
									>
										{copiado === 'numero' ? '✓ Copiado' : 'Copiar'}
									</Text>
								</Pressable>
							</View>
						</View>
					</View>

					<View style={s.filaPaso}>
						<Text style={s.indice}>02</Text>
						<View style={s.colPaso}>
							<Text style={s.pasoTitulo}>Busca esta frase con la lupa</Text>
							<View style={s.cajaFrase}>
								<Text style={s.fraseTxt} selectable>
									{FRASE_ACTIVAR}
								</Text>
								<Pressable
									onPress={() => copiar('frase', FRASE_ACTIVAR)}
									style={({ pressed }) => [
										s.chipLila,
										copiado === 'frase' && s.chipCopiado,
										pressed && s.presionado,
									]}
									accessibilityRole="button"
									accessibilityLabel="Copiar frase para buscar en WhatsApp"
								>
									<Text
										style={[s.chipTxt, copiado === 'frase' && s.chipCopiadoTxt]}
									>
										{copiado === 'frase' ? '✓ Frase copiada' : 'Copiar frase'}
									</Text>
								</Pressable>
							</View>
						</View>
					</View>

					<View style={s.filaPaso}>
						<Text style={s.indice}>03</Text>
						<View style={s.colPaso}>
							<Text style={s.pasoTitulo}>Sigue los pasos del mensaje</Text>
							<Text style={s.pasoDesc}>
								Completa las indicaciones que aparecen dentro del chat de WhatsApp.
							</Text>
						</View>
					</View>
				</View>

				<Pressable
					onPress={abrirWhatsapp}
					style={({ pressed }) => [s.ctaAncho, pressed && s.presionado]}
					accessibilityRole="button"
				>
					<Text style={s.ctaTexto}>Abrir WhatsApp de la UPC</Text>
				</Pressable>
			</ScrollView>
		</View>
	);
}

/* ========================================================================== */
/*  OPCIÓN C · NÓRDICO LIMPIO (GUARDADO PARA CONFIGURACIÓN)                   */
/* ========================================================================== */

function PortadaNordico({ aviso, cargando, onEntrar, onRecuperar, onActivar }: PropsPortada) {
	const { C, s } = useEstilos(estilosNordico);

	return (
		<View style={s.todo}>
			<ScrollView contentContainerStyle={s.contenido} showsVerticalScrollIndicator={false}>
				<View style={s.cabecera}>
					<Image
						source={require('../assets/logo-upc.png')}
						style={[s.logo, { tintColor: C.rojo }]}
						accessibilityLabel="Logo de la UPC"
					/>
				</View>

				<View style={s.centro}>
					<View style={s.etiquetaSuave}>
						<Text style={s.etiquetaTxt}>Mi UPC</Text>
					</View>

					<Text style={s.titulo} accessibilityRole="header">
						{'Tu universidad,\nmás simple.'}
					</Text>

					<Text style={s.texto}>
						Rápida, clara y pensada para acompañarte durante toda tu carrera.
					</Text>
				</View>

				<View style={s.bloqueAcciones}>
					{aviso && (
						<View style={s.cajaError} accessibilityLiveRegion="polite">
							<Text style={s.errorTexto}>{aviso}</Text>
						</View>
					)}

					<Pressable
						style={({ pressed }) => [
							s.ctaCapsula,
							(pressed || cargando) && s.presionado,
						]}
						disabled={cargando}
						onPress={onEntrar}
						accessibilityRole="button"
					>
						<Text style={s.ctaTexto}>
							{cargando ? 'Cargando tus datos…' : 'Iniciar sesión'}
						</Text>
					</Pressable>

					<View style={s.pildoras}>
						<Pressable
							onPress={onRecuperar}
							style={({ pressed }) => [s.pildoraSuave, pressed && s.presionado]}
							accessibilityRole="button"
						>
							<Text style={s.pildoraSuaveTxt}>Olvidé mi contraseña</Text>
						</Pressable>
						<Pressable
							onPress={onActivar}
							style={({ pressed }) => [s.pildoraRoja, pressed && s.presionado]}
							accessibilityRole="button"
						>
							<Text style={s.pildoraRojaTxt}>Activa tu cuenta aquí</Text>
						</Pressable>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}

function ActivarNordico({ onVolver }: { onVolver: () => void }) {
	const { C, s } = useEstilos(estilosNordico);
	const { copiado, copiar, abrirWhatsapp } = useActivar(onVolver);

	return (
		<View style={s.todo}>
			<ScrollView contentContainerStyle={s.contenidoAct} showsVerticalScrollIndicator={false}>
				<View style={s.navLimpia}>
					<Pressable
						onPress={onVolver}
						hitSlop={10}
						style={({ pressed }) => [s.btnAtras, pressed && s.presionado]}
						accessibilityRole="button"
						accessibilityLabel="Volver"
					>
						<FlechaAtras color={C.texto} />
					</Pressable>
					<View style={s.etiquetaSuave}>
						<Text style={s.etiquetaTxt}>Primera vez</Text>
					</View>
				</View>

				<View style={s.cabeceraAct}>
					<Text style={s.tituloAct} accessibilityRole="header">
						Activa tu cuenta.
					</Text>
					<Text style={s.subAct}>Solo si nunca la activaste en la Intranet.</Text>
				</View>

				<View style={s.bento}>
					<View style={s.bloqueLila}>
						<View style={s.filaNumero}>
							<View style={s.colFlexible}>
								<Text style={s.bloqueEtiqueta}>WhatsApp oficial</Text>
								<Text style={s.numero} selectable>
									{WHATSAPP_UPC.numero}
								</Text>
							</View>
							<Pressable
								onPress={() => copiar('numero', WHATSAPP_UPC.limpio)}
								style={({ pressed }) => [
									s.pildoraCopiar,
									copiado === 'numero' && s.pildoraCopiada,
									pressed && s.presionado,
								]}
								accessibilityRole="button"
								accessibilityLabel="Copiar número de WhatsApp oficial de la UPC"
							>
								<Text
									style={[
										s.pildoraCopiarTxt,
										copiado === 'numero' && s.pildoraCopiadaTxt,
									]}
								>
									{copiado === 'numero' ? '✓ Copiado' : 'Copiar'}
								</Text>
							</Pressable>
						</View>
					</View>

					<View style={s.bloqueRojo}>
						<Text style={[s.bloqueEtiqueta, s.bloqueEtiquetaRoja]}>
							Mensaje a buscar con la lupa
						</Text>
						<Text style={s.fraseTxt} selectable>
							{FRASE_ACTIVAR}
						</Text>
						<Pressable
							onPress={() => copiar('frase', FRASE_ACTIVAR)}
							style={({ pressed }) => [
								s.pildoraCopiarFrase,
								copiado === 'frase' && s.pildoraCopiada,
								pressed && s.presionado,
							]}
							accessibilityRole="button"
							accessibilityLabel="Copiar frase para buscar en WhatsApp"
						>
							<Text
								style={[
									s.pildoraCopiarFraseTxt,
									copiado === 'frase' && s.pildoraCopiadaTxt,
								]}
							>
								{copiado === 'frase' ? '✓ Frase copiada' : 'Copiar frase'}
							</Text>
						</Pressable>
					</View>

					<View style={s.trio}>
						{PASOS_NORDICO.map((p) => (
							<View key={p.num} style={s.miniBloque}>
								<Text style={s.miniNum}>{p.num}</Text>
								<Text style={s.miniTxt}>{p.texto}</Text>
							</View>
						))}
					</View>
				</View>

				<Pressable
					onPress={abrirWhatsapp}
					style={({ pressed }) => [s.ctaCapsula, pressed && s.presionado]}
					accessibilityRole="button"
				>
					<Text style={s.ctaTexto}>Abrir WhatsApp de la UPC</Text>
				</Pressable>
			</ScrollView>
		</View>
	);
}

/* ========================================================================== */
/*  RECUPERAR CONTRASEÑA (WEBVIEW INTEGRADO)                                  */
/* ========================================================================== */

/** Página externa dentro de la app, con flecha para volver. */
export function PaginaWeb({
	titulo,
	url,
	onVolver,
}: {
	titulo: string;
	url: string;
	onVolver: () => void;
}) {
	const { s } = useEstilos(estilosWeb);
	const [fallo, setFallo] = useState(false);
	const [intento, setIntento] = useState(0);
	// Sin barra de direcciones, una página falsa de Microsoft no se distinguiría de la real.
	const [direccion, setDireccion] = useState(hostDe(url));

	return (
		<View style={s.todo}>
			<Barra titulo={titulo} onVolver={onVolver} />
			<Text
				style={s.direccion}
				numberOfLines={1}
				accessibilityLabel={`Dirección: ${direccion}`}
			>
				{direccion}
			</Text>
			{fallo ? (
				<View style={s.errorWeb}>
					<Text style={s.errorWebTitulo}>No se pudo cargar la página</Text>
					<Text style={s.errorWebTexto}>
						Revisa tu conexión a internet e inténtalo de nuevo.
					</Text>
					<Pressable
						onPress={() => {
							setFallo(false);
							setIntento((n) => n + 1);
						}}
						style={({ pressed }) => [s.btnReintentar, pressed && s.presionado]}
						accessibilityRole="button"
					>
						<Text style={s.btnReintentarTxt}>Reintentar</Text>
					</Pressable>
				</View>
			) : (
				<Web
					key={intento}
					source={{ uri: url }} // Sin `incognito`: en Android borraría también las cookies del inicio de sesión.
					setSupportMultipleWindows={false} // Si no, los enlaces que piden otra ventana abren el navegador.
					allowsFullscreenVideo
					downloadingMessage="Guardando en Descargas…"
					lackPermissionToDownloadMessage="Falta el permiso para guardar archivos."
					onNavigationStateChange={(nav) => setDireccion(hostDe(nav.url))}
					onError={() => setFallo(true)}
					onHttpError={({ nativeEvent }) => {
						if (nativeEvent.statusCode >= 500) setFallo(true);
					}}
				/>
			)}
		</View>
	);
}

/* ========================================================================== */
/*  ICONOS GEOMÉTRICOS (CENTRADO EXACTO EN ANDROID E IOS)                     */
/* ========================================================================== */

function FlechaAtras({ color }: { color: string }) {
	return (
		<View style={iconos.cajaAtras} importantForAccessibility="no">
			<View style={[iconos.chevronAtras, { borderColor: color }]} />
		</View>
	);
}

function FlechaDerecha({ color }: { color: string }) {
	return (
		<View style={iconos.cajaFlecha} importantForAccessibility="no">
			<View style={[iconos.lineaFlecha, { backgroundColor: color }]} />
			<View style={[iconos.puntaFlecha, { borderColor: color }]} />
		</View>
	);
}

function FlechaPaso({ color }: { color: string }) {
	return (
		<View style={iconos.cajaPaso} importantForAccessibility="no">
			<View style={[iconos.lineaPaso, { backgroundColor: color }]} />
			<View style={[iconos.puntaPaso, { borderColor: color }]} />
		</View>
	);
}

function Chevron({ color }: { color: string }) {
	return (
		<View style={iconos.cajaChevron} importantForAccessibility="no">
			<View style={[iconos.puntaChevron, { borderColor: color }]} />
		</View>
	);
}

const iconos = StyleSheet.create({
	cajaAtras: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
	chevronAtras: {
		width: 9,
		height: 9,
		borderLeftWidth: 2.2,
		borderBottomWidth: 2.2,
		transform: [{ rotate: '45deg' }],
		marginLeft: 3,
	},
	cajaFlecha: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
	lineaFlecha: { width: 11, height: 1.8, borderRadius: 1, marginRight: 2 },
	puntaFlecha: {
		position: 'absolute',
		right: 1,
		width: 7,
		height: 7,
		borderTopWidth: 1.8,
		borderRightWidth: 1.8,
		transform: [{ rotate: '45deg' }],
	},
	cajaPaso: {
		width: 14,
		height: 12,
		alignItems: 'center',
		justifyContent: 'center',
		opacity: 0.55,
	},
	lineaPaso: { width: 10, height: 1.5, borderRadius: 1, marginRight: 2 },
	puntaPaso: {
		position: 'absolute',
		right: 1,
		width: 6,
		height: 6,
		borderTopWidth: 1.5,
		borderRightWidth: 1.5,
		transform: [{ rotate: '45deg' }],
	},
	cajaChevron: { width: 12, height: 12, alignItems: 'center', justifyContent: 'center' },
	puntaChevron: {
		width: 6.5,
		height: 6.5,
		borderTopWidth: 1.8,
		borderRightWidth: 1.8,
		transform: [{ rotate: '45deg' }],
		marginRight: 2,
	},
});

/* ========================================================================== */
/*  ESTILOS · OPCIÓN A (ATMOSFÉRICO)                                          */
/* ========================================================================== */

const estilosAtm = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		marcaAgua: {
			position: 'absolute',
			right: -92,
			top: 82,
			width: 340,
			height: 340,
			resizeMode: 'contain',
		},
		marcaAguaAct: {
			position: 'absolute',
			right: -108,
			top: 28,
			width: 285,
			height: 285,
			resizeMode: 'contain',
			opacity: 0.72,
		},
		contenido: {
			flexGrow: 1,
			justifyContent: 'space-between',
			paddingHorizontal: 26,
			paddingTop: 18,
			paddingBottom: 26,
		},
		marca: { flexDirection: 'row', alignItems: 'center', gap: 10 },
		logo: { width: 30, height: 30, resizeMode: 'contain' },
		marcaTexto: {
			fontFamily: F.editorial,
			fontSize: 18,
			fontWeight: '700',
			color: C.texto,
			letterSpacing: -0.3,
		},

		centro: { gap: 14, paddingVertical: 20 },
		cejaFila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
		punto: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.rojo },
		ceja: {
			fontFamily: F.editorial,
			fontSize: 11,
			fontWeight: '600',
			letterSpacing: 1.6,
			color: C.rojo,
		},
		titulo: {
			fontFamily: F.editorial,
			fontSize: 44,
			fontWeight: '300',
			lineHeight: 48,
			letterSpacing: -1.3,
			color: C.texto,
		},
		tituloRojo: { fontFamily: F.editorial, fontWeight: '600', color: C.rojo },
		texto: {
			fontFamily: F.editorial,
			fontSize: 15,
			lineHeight: 23,
			color: C.suave,
			maxWidth: 300,
		},
		cajaError: { backgroundColor: C.aviso, borderRadius: 12, padding: 12 },
		errorTexto: { fontFamily: F.editorial, fontSize: 14, lineHeight: 20, color: C.texto },

		ctaPildora: {
			alignSelf: 'flex-start',
			marginTop: 8,
			backgroundColor: C.boton,
			borderRadius: 999,
			paddingVertical: 17,
			paddingLeft: 26,
			paddingRight: 22,
			alignItems: 'center',
			justifyContent: 'center',
		},
		ctaAncho: {
			width: '100%',
			minHeight: 54,
			backgroundColor: C.boton,
			borderRadius: 999,
			paddingHorizontal: 24,
			alignItems: 'center',
			justifyContent: 'center',
		},
		ctaFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
		ctaFlecha: { marginLeft: 10, justifyContent: 'center', alignItems: 'center' },
		ctaTexto: {
			fontFamily: F.editorial,
			fontSize: 15.5,
			lineHeight: 20,
			fontWeight: '700',
			color: C.sobreBoton,
			includeFontPadding: false,
			textAlignVertical: 'center',
			paddingBottom: AJUSTE_ANDROID_ATM,
		},
		presionado: { opacity: 0.78 },

		pie: {
			paddingTop: 14,
			flexDirection: 'row',
			justifyContent: 'space-between',
			alignItems: 'center',
			gap: 12,
		},
		enlaceToque: { minHeight: 44, justifyContent: 'center' },
		enlaceSuave: { fontFamily: F.editorial, fontSize: 13.5, fontWeight: '600', color: C.suave },
		enlaceRojo: { fontFamily: F.editorial, fontSize: 13.5, fontWeight: '600', color: C.rojo },

		contenidoAct: {
			flexGrow: 1,
			justifyContent: 'space-between',
			paddingHorizontal: 26,
			paddingTop: 14,
			paddingBottom: 26,
			gap: 18,
		},
		navLimpia: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		btnAtras: {
			width: 38,
			height: 38,
			borderRadius: 19,
			backgroundColor: C.atmSuperficie,
			borderWidth: 1,
			borderColor: C.atmLinea,
			alignItems: 'center',
			justifyContent: 'center',
		},
		navEtiqueta: {
			fontFamily: F.editorial,
			fontSize: 11.5,
			fontWeight: '600',
			letterSpacing: 1.8,
			color: C.suave,
		},

		cabeceraAct: { gap: 6 },
		tituloAct: {
			fontFamily: F.editorial,
			fontSize: 36,
			fontWeight: '300',
			lineHeight: 40,
			letterSpacing: -1.1,
			color: C.texto,
		},
		subAct: { fontFamily: F.editorial, fontSize: 14, lineHeight: 20, color: C.suave },

		bandas: { borderTopWidth: 1, borderColor: C.atmLinea },
		banda: { paddingVertical: 16, borderBottomWidth: 1, borderColor: C.atmLinea, gap: 6 },
		filaNumero: {
			flexDirection: 'row',
			justifyContent: 'space-between',
			alignItems: 'center',
			gap: 12,
		},
		colFlexible: { flex: 1 },
		microEtiqueta: {
			fontFamily: F.mono,
			fontSize: 10,
			fontWeight: '600',
			letterSpacing: 0.9,
			color: C.suave,
		},
		microRoja: { color: C.rojo },
		numero: {
			fontFamily: F.editorial,
			fontSize: 25,
			fontWeight: '600',
			letterSpacing: -0.3,
			color: C.texto,
			marginTop: 2,
		},
		frase: {
			fontFamily: F.mono,
			fontSize: 12.5,
			fontWeight: '600',
			lineHeight: 19,
			color: C.texto,
		},
		btnFantasma: {
			minHeight: 36,
			paddingHorizontal: 16,
			borderRadius: 999,
			borderWidth: 1,
			borderColor: C.atmLinea,
			backgroundColor: C.atmSuperficie,
			alignItems: 'center',
			justifyContent: 'center',
		},
		btnFraseMargen: { alignSelf: 'flex-start', marginTop: 4 },
		btnCopiado: { borderColor: C.bien, backgroundColor: C.tarjeta },
		btnFantasmaTxt: {
			fontFamily: F.editorial,
			fontSize: 12.5,
			lineHeight: 16,
			fontWeight: '600',
			color: C.texto,
			includeFontPadding: false,
			textAlignVertical: 'center',
			paddingBottom: AJUSTE_ANDROID_ATM,
		},
		btnCopiadoTxt: { color: C.bien },

		flujo: { flexDirection: 'row', alignItems: 'center' },
		tramoConFlecha: { flex: 1, flexDirection: 'row', alignItems: 'center' },
		tramoFinal: { flexDirection: 'row', alignItems: 'center' },
		hito: { flexShrink: 1, gap: 2 },
		hitoNum: { fontFamily: F.mono, fontSize: 10.5, fontWeight: '600', color: C.rojo },
		hitoTxt: { fontFamily: F.editorial, fontSize: 12, fontWeight: '600', color: C.texto },
		flechaTramo: {
			flex: 1,
			alignItems: 'center',
			justifyContent: 'center',
			paddingHorizontal: 4,
		},
	})
);

/* ========================================================================== */
/*  ESTILOS · OPCIÓN B (PÓSTER SOLANO)                                        */
/* ========================================================================== */

const estilosPoster = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1, backgroundColor: C.fondo },
		contenido: {
			flexGrow: 1,
			justifyContent: 'space-between',
			paddingHorizontal: 26,
			paddingTop: 18,
			paddingBottom: 26,
		},
		cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
		etiqueta: {
			fontFamily: F.poster,
			fontSize: 11.5,
			fontWeight: '600',
			letterSpacing: 1.7,
			color: C.suave,
		},
		logo: { width: 44, height: 44, resizeMode: 'contain' },

		centro: { gap: 15, paddingVertical: 20 },
		rayitas: { flexDirection: 'row', gap: 7 },
		rayitaRoja: { width: 38, height: 4, borderRadius: 2, backgroundColor: C.rojo },
		rayitaLila: { width: 22, height: 4, borderRadius: 2, backgroundColor: C.lila },
		rayitaRojaChica: { width: 32, height: 3.5, borderRadius: 2, backgroundColor: C.rojo },
		rayitaLilaChica: { width: 18, height: 3.5, borderRadius: 2, backgroundColor: C.lila },

		titulo: { fontFamily: F.titular, fontSize: 66, lineHeight: 65, color: C.texto },
		tituloRojo: { color: C.rojo },
		texto: {
			fontFamily: F.poster,
			fontSize: 15.5,
			lineHeight: 23,
			color: C.suave,
			maxWidth: 300,
		},

		bloqueAcciones: { gap: 14 },
		cajaError: { backgroundColor: C.aviso, borderRadius: 14, padding: 12 },
		errorTexto: { fontFamily: F.poster, fontSize: 14, lineHeight: 20, color: C.texto },

		ctaAncho: {
			width: '100%',
			minHeight: 56,
			backgroundColor: C.boton,
			borderRadius: 22,
			paddingHorizontal: 24,
			alignItems: 'center',
			justifyContent: 'center',
		},
		ctaTexto: {
			fontFamily: F.poster,
			fontSize: 16,
			lineHeight: 20,
			fontWeight: '600',
			color: C.sobreBoton,
			includeFontPadding: false,
			textAlignVertical: 'center',
		},
		presionado: { opacity: 0.78 },

		enlaces: {
			flexDirection: 'row',
			justifyContent: 'space-between',
			alignItems: 'center',
			gap: 12,
			paddingHorizontal: 2,
		},
		enlaceToque: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
		enlaceSuave: {
			fontFamily: F.poster,
			fontSize: 13.5,
			fontWeight: '600',
			color: C.suave,
			includeFontPadding: false,
		},
		enlaceRojo: {
			fontFamily: F.poster,
			fontSize: 13.5,
			fontWeight: '600',
			color: C.rojo,
			includeFontPadding: false,
		},

		contenidoAct: {
			flexGrow: 1,
			justifyContent: 'space-between',
			paddingHorizontal: 24,
			paddingTop: 14,
			paddingBottom: 24,
			gap: 18,
		},
		navLimpia: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: 12,
		},
		btnAtras: {
			width: 38,
			height: 38,
			borderRadius: 12,
			backgroundColor: C.franja,
			alignItems: 'center',
			justifyContent: 'center',
		},
		navNota: { fontFamily: F.poster, fontSize: 12, fontWeight: '600', color: C.suave },

		cabeceraAct: { gap: 8 },
		tituloAct: { fontFamily: F.titular, fontSize: 46, lineHeight: 46, color: C.texto },

		manual: { gap: 18 },
		filaPaso: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
		indice: {
			fontFamily: F.titular,
			fontSize: 38,
			lineHeight: 38,
			color: C.rojo,
			width: 34,
			paddingTop: 2,
		},
		colPaso: { flex: 1, gap: 6 },
		pasoTitulo: { fontFamily: F.poster, fontSize: 15, fontWeight: '700', color: C.texto },
		pasoDesc: { fontFamily: F.poster, fontSize: 13.5, lineHeight: 20, color: C.suave },
		filaNumero: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: 10,
		},
		numeroSolano: {
			fontFamily: F.titular,
			fontSize: 31,
			lineHeight: 34,
			letterSpacing: 1,
			color: C.texto,
		},

		chip: {
			minHeight: 34,
			paddingHorizontal: 14,
			borderRadius: 10,
			backgroundColor: C.franja,
			borderWidth: 1,
			borderColor: C.linea,
			alignItems: 'center',
			justifyContent: 'center',
		},
		chipLila: {
			alignSelf: 'flex-start',
			minHeight: 34,
			paddingHorizontal: 14,
			borderRadius: 10,
			backgroundColor: C.lila,
			alignItems: 'center',
			justifyContent: 'center',
		},
		chipCopiado: { borderWidth: 1, borderColor: C.bien, backgroundColor: C.tarjeta },
		chipTxt: {
			fontFamily: F.poster,
			fontSize: 12.5,
			lineHeight: 16,
			fontWeight: '600',
			color: C.texto,
			includeFontPadding: false,
			textAlignVertical: 'center',
		},
		chipCopiadoTxt: { color: C.bien },

		cajaFrase: { backgroundColor: C.franja, borderRadius: 14, padding: 12, gap: 10 },
		fraseTxt: {
			fontFamily: F.mono,
			fontSize: 11.5,
			fontWeight: '600',
			lineHeight: 17,
			color: C.texto,
		},
	})
);

/* ========================================================================== */
/*  ESTILOS · OPCIÓN C (NÓRDICO LIMPIO)                                       */
/* ========================================================================== */

const estilosNordico = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1, backgroundColor: C.fondo },
		contenido: {
			flexGrow: 1,
			justifyContent: 'space-between',
			paddingHorizontal: 26,
			paddingTop: 20,
			paddingBottom: 26,
		},
		cabecera: { flexDirection: 'row', alignItems: 'center' },
		logo: { width: 52, height: 52, resizeMode: 'contain' },

		centro: { gap: 13, paddingVertical: 20 },
		etiquetaSuave: {
			alignSelf: 'flex-start',
			backgroundColor: C.rojoSuave,
			paddingHorizontal: 12,
			paddingVertical: 6,
			borderRadius: 9,
		},
		etiquetaTxt: {
			fontFamily: F.nordico,
			fontSize: 12.5,
			lineHeight: 16,
			fontWeight: '700',
			color: C.rojo,
			includeFontPadding: false,
		},
		titulo: {
			fontFamily: F.nordico,
			fontSize: 40,
			fontWeight: '800',
			lineHeight: 44,
			letterSpacing: -1.1,
			color: C.texto,
		},
		texto: {
			fontFamily: F.nordico,
			fontSize: 15.5,
			lineHeight: 23,
			color: C.suave,
			maxWidth: 305,
		},

		bloqueAcciones: { gap: 12 },
		cajaError: { backgroundColor: C.aviso, borderRadius: 16, padding: 14 },
		errorTexto: { fontFamily: F.nordico, fontSize: 14, lineHeight: 20, color: C.texto },

		ctaCapsula: {
			width: '100%',
			minHeight: 58,
			backgroundColor: C.boton,
			borderRadius: 29,
			paddingHorizontal: 24,
			alignItems: 'center',
			justifyContent: 'center',
		},
		ctaTexto: {
			fontFamily: F.nordico,
			fontSize: 16,
			lineHeight: 20,
			fontWeight: '700',
			color: C.sobreBoton,
			includeFontPadding: false,
			textAlignVertical: 'center',
		},
		presionado: { opacity: 0.78 },

		pildoras: { flexDirection: 'row', gap: 10 },
		pildoraSuave: {
			flex: 1,
			minHeight: 48,
			borderRadius: 24,
			backgroundColor: C.franja,
			paddingHorizontal: 10,
			alignItems: 'center',
			justifyContent: 'center',
		},
		pildoraRoja: {
			flex: 1,
			minHeight: 48,
			borderRadius: 24,
			backgroundColor: C.rojoSuave,
			paddingHorizontal: 10,
			alignItems: 'center',
			justifyContent: 'center',
		},
		pildoraSuaveTxt: {
			fontFamily: F.nordico,
			fontSize: 12.5,
			lineHeight: 16,
			fontWeight: '600',
			color: C.suave,
			textAlign: 'center',
			includeFontPadding: false,
			textAlignVertical: 'center',
		},
		pildoraRojaTxt: {
			fontFamily: F.nordico,
			fontSize: 12.5,
			lineHeight: 16,
			fontWeight: '600',
			color: C.rojo,
			textAlign: 'center',
			includeFontPadding: false,
			textAlignVertical: 'center',
		},

		contenidoAct: {
			flexGrow: 1,
			justifyContent: 'space-between',
			paddingHorizontal: 24,
			paddingTop: 14,
			paddingBottom: 24,
			gap: 18,
		},
		navLimpia: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		btnAtras: {
			width: 38,
			height: 38,
			borderRadius: 19,
			backgroundColor: C.franja,
			alignItems: 'center',
			justifyContent: 'center',
		},

		cabeceraAct: { gap: 5 },
		tituloAct: {
			fontFamily: F.nordico,
			fontSize: 33,
			fontWeight: '800',
			lineHeight: 36,
			letterSpacing: -0.9,
			color: C.texto,
		},
		subAct: { fontFamily: F.nordico, fontSize: 14, lineHeight: 20, color: C.suave },

		bento: { gap: 12 },
		bloqueLila: {
			backgroundColor: C.franja,
			borderRadius: 22,
			paddingHorizontal: 18,
			paddingVertical: 16,
		},
		bloqueRojo: {
			backgroundColor: C.rojoSuave,
			borderRadius: 22,
			paddingHorizontal: 18,
			paddingVertical: 16,
			gap: 10,
		},
		filaNumero: {
			flexDirection: 'row',
			justifyContent: 'space-between',
			alignItems: 'center',
			gap: 12,
		},
		colFlexible: { flex: 1 },
		bloqueEtiqueta: {
			fontFamily: F.nordico,
			fontSize: 12.5,
			fontWeight: '700',
			color: C.suave,
		},
		bloqueEtiquetaRoja: { color: C.rojo },
		numero: {
			fontFamily: F.nordico,
			fontSize: 25,
			fontWeight: '800',
			letterSpacing: -0.3,
			color: C.texto,
			marginTop: 2,
		},
		fraseTxt: {
			fontFamily: F.nordico,
			fontSize: 13.5,
			fontWeight: '700',
			lineHeight: 19,
			color: C.texto,
		},

		pildoraCopiar: {
			minHeight: 38,
			paddingHorizontal: 16,
			borderRadius: 999,
			backgroundColor: C.tarjeta,
			alignItems: 'center',
			justifyContent: 'center',
		},
		pildoraCopiarFrase: {
			alignSelf: 'flex-start',
			minHeight: 38,
			paddingHorizontal: 16,
			borderRadius: 999,
			backgroundColor: C.tarjeta,
			alignItems: 'center',
			justifyContent: 'center',
		},
		pildoraCopiada: { backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.bien },
		pildoraCopiarTxt: {
			fontFamily: F.nordico,
			fontSize: 13,
			lineHeight: 16,
			fontWeight: '700',
			color: C.texto,
			includeFontPadding: false,
			textAlignVertical: 'center',
		},
		pildoraCopiarFraseTxt: {
			fontFamily: F.nordico,
			fontSize: 13,
			lineHeight: 16,
			fontWeight: '700',
			color: C.rojo,
			includeFontPadding: false,
			textAlignVertical: 'center',
		},
		pildoraCopiadaTxt: { color: C.bien },

		trio: { flexDirection: 'row', gap: 9 },
		miniBloque: {
			flex: 1,
			backgroundColor: C.franja,
			borderRadius: 18,
			paddingVertical: 12,
			paddingHorizontal: 8,
			alignItems: 'center',
			justifyContent: 'center',
			gap: 3,
		},
		miniNum: {
			fontFamily: F.nordico,
			fontSize: 16,
			fontWeight: '800',
			color: C.texto,
			includeFontPadding: false,
		},
		miniTxt: {
			fontFamily: F.nordico,
			fontSize: 11.5,
			fontWeight: '600',
			color: C.suave,
			textAlign: 'center',
			includeFontPadding: false,
		},
	})
);

/* ========================================================================== */
/*  ESTILOS · RECUPERAR CONTRASEÑA (WEBVIEW)                                  */
/* ========================================================================== */

const estilosWeb = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1, backgroundColor: C.fondo },
		direccion: {
			fontFamily: F.mono,
			fontSize: 12,
			color: C.suave,
			textAlign: 'center',
			paddingHorizontal: 20,
			paddingBottom: 6,
		},
		errorWeb: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
		errorWebTitulo: {
			fontFamily: F.editorial,
			fontSize: 18,
			fontWeight: '700',
			color: C.texto,
			textAlign: 'center',
		},
		errorWebTexto: {
			fontFamily: F.editorial,
			fontSize: 14.5,
			lineHeight: 21,
			color: C.suave,
			textAlign: 'center',
		},
		btnReintentar: {
			marginTop: 8,
			backgroundColor: C.boton,
			borderRadius: 999,
			minHeight: 48,
			paddingHorizontal: 26,
			alignItems: 'center',
			justifyContent: 'center',
		},
		btnReintentarTxt: {
			fontFamily: F.editorial,
			fontSize: 15,
			lineHeight: 19,
			fontWeight: '700',
			color: C.sobreBoton,
			includeFontPadding: false,
			textAlignVertical: 'center',
			paddingBottom: AJUSTE_ANDROID_ATM,
		},
		presionado: { opacity: 0.78 },
	})
);
