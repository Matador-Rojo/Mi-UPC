import * as Clipboard from 'expo-clipboard';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
	Image,
	type ImageSourcePropType,
	Modal,
	NativeModules,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { formatearTamano, type Actualizacion } from './actualizador';
import Storage from './almacen';
import { avisar } from './Avisos';
import { CambiarFoto, SIN_FOTO } from './CambiarFoto';
import { enModos, F, useEstilos, type Tema } from './estilo';
import { claveFotoElegida, fotoOficialGuardada } from './fotoAlumno';
import { ICONOS, nombreIcono, type IdIcono } from './iconos';
import {
	aplicarIconoApp,
	leerIconoGuardado,
	sincronizarIconoActual,
	soportaCambioIcono,
} from './iconosNativo';
import { type Alumno } from './miupc';
import { leerRegistro, limpiarRegistro, textoRegistro, type Evento } from './registro';

const VISTA_ICONO: Record<IdIcono, ImageSourcePropType> = {
	claro: require('../assets/iconos/claro.png'),
	oscuro: require('../assets/iconos/oscuro.png'),
	navidad_claro: require('../assets/iconos/navidad-claro.png'),
	navidad_oscuro: require('../assets/iconos/navidad-oscuro.png'),
};

export type Pagina = { titulo: string; url: string };
const AYUDA: { texto: string; pagina: Pagina }[] = [
	{
		texto: 'Explora UPC: consultas',
		pagina: { titulo: 'EXPLORA UPC', url: 'https://explora.upc.edu.pe/' },
	},
	{
		texto: 'Cambiar mi contraseña',
		pagina: { titulo: 'CAMBIAR CLAVE', url: 'https://passwordreset.microsoftonline.com/' },
	},
];

// Claro va primero: es el tema con el que empieza la app.
const TEMAS: [Tema, string][] = [
	['claro', 'Claro'],
	['oscuro', 'Oscuro'],
	['sistema', 'Sistema'],
];

const privacidad = NativeModules.PrivacidadApp as { borrarDatos(): Promise<boolean> } | undefined;

function confirmarBorradoLocal() {
	avisar(
		'¿Borrar los datos de Mi UPC?',
		'Android cerrará y restablecerá Mi UPC. Se borrarán las cuentas recordadas, las fotos, los horarios, las notas y los ajustes guardados por la app. Los datos de la UPC y los archivos que guardaste en Descargas siguen allí.',
		[
			{ text: 'Cancelar', style: 'cancel' },
			{
				text: 'Borrar datos',
				style: 'destructive',
				onPress: async () => {
					const borrado = await privacidad?.borrarDatos().catch(() => false);
					if (!borrado) avisar('No se pudieron borrar los datos', 'Vuelve a intentarlo.');
				},
			},
		]
	);
}

export type EstadoActualizacion = {
	versionActual: string;
	disponible: Actualizacion | null;
	buscando: boolean;
	progreso: number | null;
	onBuscar: () => void;
	onInstalar: () => void;
};

type Props = {
	alumno: Alumno;
	avisoFoto: string | null;
	actualizacion: EstadoActualizacion;
	tema: Tema;
	onTema: (tema: Tema) => void;
	onPagina: (p: Pagina) => void;
	onSalir: () => void;
};

export function Perfil({
	alumno,
	avisoFoto,
	actualizacion,
	tema,
	onTema,
	onPagina,
	onSalir,
}: Props) {
	const { modo, e, s } = useEstilos(estilos);
	const [editando, setEditando] = useState(false);
	const [viendoIconos, setViendoIconos] = useState(false);
	const [iconoApp, setIconoApp] = useState<IdIcono>(() => leerIconoGuardado());
	const [cambiandoIcono, setCambiandoIcono] = useState(false);
	const [viendoLog, setViendoLog] = useState(false);
	const [eventos, setEventos] = useState<Evento[]>([]);
	const [copiado, setCopiado] = useState(false);

	useEffect(() => {
		let activo = true;
		void sincronizarIconoActual().then((id) => {
			if (activo) setIconoApp(id);
		});
		return () => {
			activo = false;
		};
	}, []);

	const elegirIcono = (id: IdIcono) => {
		if (cambiandoIcono || id === iconoApp) return;
		if (!soportaCambioIcono()) {
			avisar(
				'Disponible en la app instalada',
				'El cambio de ícono funciona en el APK instalado de Mi UPC en Android.'
			);
			return;
		}
		// Android cierra la app al cambiar el ícono: el aviso va antes, para que se alcance a leer.
		avisar(
			'Ícono actualizado',
			`Mi UPC usará el ícono ${nombreIcono(id)}. Al aceptar, la app se cerrará para aplicarlo; Android puede tardar unos segundos en mostrarlo en tu pantalla de inicio.`,
			[
				{ text: 'Cancelar', style: 'cancel' },
				{ text: 'Aceptar', onPress: () => void aplicarIcono(id) },
			]
		);
	};

	const aplicarIcono = async (id: IdIcono) => {
		setCambiandoIcono(true);
		try {
			const aplicado = await aplicarIconoApp(id);
			setIconoApp(aplicado);
			setViendoIconos(false);
		} catch (err) {
			avisar(
				'No se pudo cambiar el ícono',
				err instanceof Error ? err.message : 'Intenta nuevamente.'
			);
		} finally {
			setCambiandoIcono(false);
		}
	};
	const clave = claveFotoElegida(alumno.codUsuario);
	const elegida = Storage.getItemSync(clave);
	const foto = elegida ?? fotoOficialGuardada(alumno.codUsuario);
	const guardarFoto = (nueva: string | null) => {
		if (nueva) Storage.setItemSync(clave, nueva);
		else Storage.removeItemSync(clave);
		setEditando(false);
	};
	const abrirLog = () => {
		setCopiado(false);
		setEventos(leerRegistro());
		setViendoLog(true);
	};
	const copiarLog = async () => {
		const texto = textoRegistro();
		if (!texto) return;
		await Clipboard.setStringAsync(texto);
		setCopiado(true);
	};
	const borrarLog = () => {
		limpiarRegistro();
		setEventos([]);
		setCopiado(false);
	};
	const tamano = actualizacion.disponible ? formatearTamano(actualizacion.disponible.tamano) : '';
	const ocupada = actualizacion.buscando || actualizacion.progreso !== null;
	const subActualizacion =
		actualizacion.progreso !== null
			? `Descargando y verificando… ${actualizacion.progreso}%`
			: actualizacion.buscando
				? 'Buscando actualizaciones…'
				: actualizacion.disponible
					? `Nueva versión ${actualizacion.disponible.version}${tamano ? ` (${tamano})` : ''}`
					: `Versión ${actualizacion.versionActual}`;
	const datos = [
		['Código de alumno', alumno.codAlumno],
		['Correo', `${alumno.codUsuario.toLowerCase()}@upc.edu.pe`],
		['Campus', alumno.campus],
	];
	return (
		<ScrollView contentContainerStyle={e.contenido}>
			<View style={s.persona}>
				<Image
					source={foto ? { uri: foto } : SIN_FOTO[modo]}
					style={s.foto}
					accessibilityIgnoresInvertColors
				/>
				<View style={s.todo}>
					<Text style={s.nombre}>{alumno.nombre}</Text>
					<Text style={e.suave}>{alumno.carrera}</Text>
				</View>
			</View>

			<View style={[e.tarjeta, s.lista]}>
				{datos.map(([etiqueta, valor], i) => (
					<View key={etiqueta} style={[s.dato, i > 0 && s.linea]}>
						<Text style={e.suave}>{etiqueta}</Text>
						<Text style={e.titulo} selectable>
							{valor}
						</Text>
					</View>
				))}
			</View>

			<Text style={s.grupo} accessibilityRole="header">
				Ayuda
			</Text>
			<View style={[e.tarjeta, s.lista]}>
				{AYUDA.map(({ texto, pagina }, i) => (
					<Pressable
						key={texto}
						onPress={() => onPagina(pagina)}
						style={[e.fila, s.opcion, i > 0 && s.linea]}
						accessibilityRole="button"
					>
						<Text style={e.texto}>{texto}</Text>
						<View style={s.flecha} />
					</Pressable>
				))}
			</View>

			<Text style={s.grupo} accessibilityRole="header">
				Ajustes
			</Text>
			<View style={[e.tarjeta, s.lista]}>
				<Pressable
					style={[e.fila, s.opcion]}
					onPress={() => setEditando(true)}
					accessibilityRole="button"
				>
					<View style={s.todo}>
						<Text style={e.texto}>Cambiar foto</Text>
						{!!avisoFoto && (
							<Text style={e.suave} accessibilityLiveRegion="polite">
								{avisoFoto}
							</Text>
						)}
					</View>
					<View style={s.flecha} />
				</Pressable>
				<View style={[s.opcion, s.linea, s.temaBloque]}>
					<Text style={e.texto}>Tema</Text>
					<View style={s.temaFila} accessibilityRole="radiogroup">
						{TEMAS.map(([id, nombre]) => {
							const activo = id === tema;
							return (
								<Pressable
									key={id}
									onPress={() => onTema(id)}
									style={[s.temaOpcion, activo && s.temaActiva]}
									accessibilityRole="radio"
									accessibilityState={{ checked: activo }}
									accessibilityLabel={`Tema ${nombre}`}
								>
									<Text style={[s.temaTexto, activo && s.temaTextoActivo]}>
										{nombre}
									</Text>
								</Pressable>
							);
						})}
					</View>
				</View>
				<Pressable
					onPress={() => setViendoIconos(true)}
					style={[e.fila, s.opcion, s.linea]}
					accessibilityRole="button"
				>
					<View style={s.todo}>
						<Text style={e.texto}>Ícono de la app</Text>
						<Text style={e.suave}>{nombreIcono(iconoApp)}</Text>
					</View>
					<View style={s.iconoFila}>
						<Image
							source={VISTA_ICONO[iconoApp]}
							style={s.iconoMini}
							accessibilityIgnoresInvertColors
						/>
						<View style={s.flecha} />
					</View>
				</Pressable>
				<Pressable
					onPress={
						actualizacion.disponible ? actualizacion.onInstalar : actualizacion.onBuscar
					}
					disabled={ocupada}
					style={[e.fila, s.opcion, s.linea]}
					accessibilityRole="button"
				>
					<View style={s.todo}>
						<Text style={e.texto}>Actualizaciones</Text>
						<Text style={e.suave}>{subActualizacion}</Text>
					</View>
					<Text style={ocupada ? e.suave : s.accion}>
						{actualizacion.progreso !== null
							? `${actualizacion.progreso}%`
							: actualizacion.buscando
								? 'Revisando'
								: actualizacion.disponible
									? 'Instalar'
									: 'Buscar'}
					</Text>
				</Pressable>
				<Pressable
					onPress={abrirLog}
					style={[e.fila, s.opcion, s.linea]}
					accessibilityRole="button"
				>
					<View style={s.todo}>
						<Text style={e.texto}>Registro de eventos</Text>
						<Text style={e.suave}>Diagnóstico técnico (sin datos personales)</Text>
					</View>
					<View style={s.flecha} />
				</Pressable>
				<Pressable
					onPress={onSalir}
					style={[e.fila, s.opcion, s.linea]}
					accessibilityRole="button"
				>
					<Text style={s.salir}>Cerrar sesión</Text>
				</Pressable>
				{Platform.OS === 'android' && privacidad && (
					<Pressable
						onPress={confirmarBorradoLocal}
						style={[e.fila, s.opcion, s.linea]}
						accessibilityRole="button"
					>
						<Text style={s.salir}>Borrar datos de este teléfono</Text>
					</Pressable>
				)}
			</View>
			{editando && (
				<CambiarFoto
					actual={elegida}
					onCambiar={guardarFoto}
					onCerrar={() => setEditando(false)}
				/>
			)}
			<Modal
				visible={viendoIconos}
				animationType="slide"
				onRequestClose={() => setViendoIconos(false)}
			>
				<StatusBar style={modo === 'claro' ? 'dark' : 'light'} />
				<SafeAreaProvider>
					<SafeAreaView style={s.modal}>
						<View style={[e.fila, s.modalBarra]}>
							<Text style={[e.titulo, s.todo]} accessibilityRole="header">
								Ícono de la app
							</Text>
							<Pressable
								onPress={() => setViendoIconos(false)}
								hitSlop={12}
								accessibilityRole="button"
							>
								<Text style={s.accion}>Cerrar</Text>
							</Pressable>
						</View>
						<ScrollView contentContainerStyle={s.iconosContenido}>
							<Text style={e.suave}>
								Elige el ícono que aparecerá en tu pantalla de inicio.
							</Text>
							<View style={s.iconosGrid}>
								{ICONOS.map((item) => {
									const activo = item.id === iconoApp;
									return (
										<Pressable
											key={item.id}
											onPress={() => {
												elegirIcono(item.id);
											}}
											disabled={cambiandoIcono}
											style={[
												s.iconoTarjeta,
												activo && s.iconoTarjetaActiva,
												cambiandoIcono && s.iconoDeshabilitado,
											]}
											accessibilityRole="button"
											accessibilityState={{ selected: activo }}
										>
											<Image
												source={VISTA_ICONO[item.id]}
												style={s.iconoPreview}
												accessibilityIgnoresInvertColors
											/>
											<Text style={s.iconoNombre}>{item.nombre}</Text>
											<Text style={activo ? s.iconoActivo : e.suave}>
												{activo ? 'Activo' : item.etiqueta}
											</Text>
										</Pressable>
									);
								})}
							</View>
							<Text style={s.iconoNota}>
								Al cambiar el ícono, Android puede tardar unos segundos o cerrar
								brevemente la app para actualizar tu pantalla de inicio.
							</Text>
						</ScrollView>
					</SafeAreaView>
				</SafeAreaProvider>
			</Modal>
			<Modal
				visible={viendoLog}
				animationType="slide"
				onRequestClose={() => setViendoLog(false)}
			>
				<StatusBar style={modo === 'claro' ? 'dark' : 'light'} />
				<SafeAreaProvider>
					<SafeAreaView style={s.modal}>
						<View style={[e.fila, s.modalBarra]}>
							<Text style={[e.titulo, s.todo]} accessibilityRole="header">
								Registro de eventos
							</Text>
							<Pressable
								onPress={() => setViendoLog(false)}
								hitSlop={12}
								accessibilityRole="button"
							>
								<Text style={s.accion}>Cerrar</Text>
							</Pressable>
						</View>
						<View style={[e.fila, s.modalAcciones]}>
							<Pressable
								style={s.botonSec}
								disabled={!eventos.length}
								onPress={() => {
									void copiarLog();
								}}
								accessibilityRole="button"
							>
								<Text style={eventos.length ? s.accion : e.suave}>
									{copiado ? 'Copiado' : 'Copiar registro'}
								</Text>
							</Pressable>
							<Pressable
								style={s.botonSec}
								disabled={!eventos.length}
								onPress={borrarLog}
								accessibilityRole="button"
							>
								<Text style={e.suave}>Limpiar</Text>
							</Pressable>
						</View>
						<ScrollView contentContainerStyle={s.logLista}>
							{!eventos.length ? (
								<Text style={e.suave}>Todavía no hay eventos registrados.</Text>
							) : (
								eventos.map((ev, idx) => (
									<View
										key={`${ev.hora}-${idx}`}
										style={[s.logItem, idx > 0 && s.linea]}
									>
										<Text style={s.logMeta}>
											{ev.hora} · {ev.modulo}
										</Text>
										<Text style={s.logTexto} selectable>
											{ev.mensaje}
										</Text>
									</View>
								))
							)}
						</ScrollView>
					</SafeAreaView>
				</SafeAreaProvider>
			</Modal>
		</ScrollView>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		persona: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
		foto: { width: 76, height: 76, borderRadius: 38, resizeMode: 'cover' },
		nombre: {
			fontFamily: F.editorial,
			fontSize: 19,
			lineHeight: 25,
			fontWeight: '700',
			color: C.texto,
			marginBottom: 2,
		},
		lista: { paddingVertical: 4 },
		dato: { paddingVertical: 12, gap: 2 },
		linea: { borderTopWidth: 1, borderColor: C.atmLinea },
		grupo: {
			fontFamily: F.editorial,
			fontSize: 15,
			fontWeight: '700',
			color: C.texto,
			marginTop: 8,
			marginBottom: 10,
		},
		opcion: { minHeight: 52 },
		temaBloque: { paddingVertical: 12, gap: 10 },
		temaFila: { flexDirection: 'row', gap: 8 },
		temaOpcion: {
			flex: 1,
			minHeight: 44,
			alignItems: 'center',
			justifyContent: 'center',
			borderRadius: 999,
			borderWidth: 1,
			borderColor: C.atmLinea,
		},
		temaActiva: { backgroundColor: C.boton, borderColor: C.boton },
		temaTexto: { fontFamily: F.editorial, fontSize: 14.5, fontWeight: '600', color: C.texto },
		temaTextoActivo: { color: C.sobreBoton },
		flecha: {
			width: 8,
			height: 8,
			borderTopWidth: 2,
			borderRightWidth: 2,
			borderColor: C.suave,
			transform: [{ rotate: '45deg' }],
			marginRight: 4,
		},
		accion: { fontFamily: F.editorial, fontSize: 15, fontWeight: '600', color: C.rojo },
		salir: { fontFamily: F.editorial, fontSize: 15, fontWeight: '600', color: C.rojo },
		modal: { flex: 1, backgroundColor: C.fondo },
		modalBarra: { paddingHorizontal: 20, paddingVertical: 14 },
		modalAcciones: { paddingHorizontal: 20, paddingBottom: 12, gap: 10 },
		botonSec: {
			flex: 1,
			alignItems: 'center',
			paddingVertical: 10,
			borderRadius: 10,
			borderWidth: 1,
			borderColor: C.atmLinea,
			backgroundColor: C.atmSuperficie,
		},
		logLista: { paddingHorizontal: 20, paddingBottom: 32 },
		logItem: { paddingVertical: 10, gap: 3 },
		logMeta: { fontFamily: F.mono, fontSize: 11.5, color: C.suave },
		logTexto: { fontFamily: F.mono, fontSize: 12.5, lineHeight: 18, color: C.texto },
		iconoFila: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		iconoMini: {
			width: 34,
			height: 34,
			borderRadius: 9,
			borderWidth: 1,
			borderColor: C.atmLinea,
		},
		iconosContenido: { paddingHorizontal: 20, paddingBottom: 32, gap: 16 },
		iconosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
		iconoTarjeta: {
			width: '48%',
			alignItems: 'center',
			paddingVertical: 18,
			paddingHorizontal: 12,
			borderRadius: 18,
			borderWidth: 1,
			borderColor: C.atmLinea,
			backgroundColor: C.atmSuperficie,
			gap: 6,
		},
		iconoTarjetaActiva: {
			borderWidth: 2,
			borderColor: C.rojo,
			backgroundColor: C.rojoSuave,
		},
		iconoDeshabilitado: { opacity: 0.6 },
		iconoPreview: {
			width: 84,
			height: 84,
			borderRadius: 20,
			marginBottom: 4,
			borderWidth: 1,
			borderColor: C.atmLinea,
		},
		iconoNombre: {
			fontFamily: F.editorial,
			fontSize: 15,
			fontWeight: '700',
			color: C.texto,
			textAlign: 'center',
		},
		iconoActivo: {
			fontFamily: F.editorial,
			fontSize: 12.5,
			fontWeight: '700',
			color: C.rojo,
		},
		iconoNota: {
			fontFamily: F.editorial,
			fontSize: 12.5,
			lineHeight: 18,
			color: C.suave,
			marginTop: 4,
		},
	})
);
