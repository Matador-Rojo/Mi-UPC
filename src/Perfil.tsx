import * as Clipboard from 'expo-clipboard';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
	Image,
	type ImageSourcePropType,
	Linking,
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
import { resumenAvisos } from './AjustesAvisos';
import { avisar } from './Avisos';
import { WHATSAPP_UPC } from './Bienvenida';
import { CambiarFoto, SIN_FOTO } from './CambiarFoto';
import { enNombre } from './ciclo';
import { enModos, F, useEstilos, type Tema } from './estilo';
import { claveFotoElegida, fotoOficialGuardada } from './fotoAlumno';
import { Icono } from './Icono';
import { ICONOS, nombreIcono, type IdIcono } from './iconos';
import {
	aplicarIconoApp,
	leerIconoGuardado,
	sincronizarIconoActual,
	soportaCambioIcono,
} from './iconosNativo';
import { type Alumno } from './miupc';
import { Fila, Grupo, Lista, sedeEn, Segmentos, Subpantalla, T } from './piezas';
import { leerRegistro, limpiarRegistro, textoRegistro, type Evento } from './registro';

const VISTA_ICONO: Record<IdIcono, ImageSourcePropType> = {
	claro: require('../assets/iconos/claro.png'),
	oscuro: require('../assets/iconos/oscuro.png'),
	navidad_claro: require('../assets/iconos/navidad-claro.png'),
	navidad_oscuro: require('../assets/iconos/navidad-oscuro.png'),
};

export type Pagina = { titulo: string; url: string };
const CLAVE: Pagina = {
	titulo: 'Cambiar contraseña',
	url: 'https://passwordreset.microsoftonline.com/',
};
const LICENCIAS: Pagina = {
	titulo: 'Licencias',
	url: 'https://github.com/Matador-Rojo/Mi-UPC/blob/master/LICENCIAS.md',
};
/** WhatsApp y el teléfono son otras apps: si no están, se muestra el número. */
const abrirFuera = (url: string, numero: string) =>
	void Linking.openURL(url).catch(() =>
		avisar('No se pudo abrir', `Comunícate con la UPC al ${numero}.`)
	);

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
	onAvisos: () => void;
	onPagina: (p: Pagina) => void;
	onSalir: () => void;
	onVolver: () => void;
};

export function Perfil({
	alumno,
	avisoFoto,
	actualizacion,
	tema,
	onTema,
	onAvisos,
	onPagina,
	onSalir,
	onVolver,
}: Props) {
	const { modo, C, e, s } = useEstilos(estilos);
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
					: `Versión ${actualizacion.versionActual}. Toca para buscar`;
	return (
		<Subpantalla titulo="Perfil" onVolver={onVolver}>
			<View style={s.identidad}>
				<Image
					source={require('../assets/logo-upc.png')}
					style={s.marcaAgua}
					tintColor={C.rojo}
					importantForAccessibility="no"
				/>
				<View style={s.persona}>
					<Image
						source={foto ? { uri: foto } : SIN_FOTO[modo]}
						style={s.foto}
						accessibilityIgnoresInvertColors
					/>
					<View style={s.nombre}>
						<T l="seccion">{enNombre(alumno.nombre)}</T>
						<T c="suave">{alumno.carrera}</T>
						<T c="suave">Sede {sedeEn(alumno.campus)}</T>
					</View>
				</View>
				<View style={s.codigos}>
					<Dato etiqueta="Código" valor={alumno.codUsuario} />
					{!!alumno.idBanner && <Dato etiqueta="ID Banner" valor={alumno.idBanner} />}
					<Dato
						etiqueta="Correo"
						valor={`${alumno.codUsuario.toLowerCase()}@upc.edu.pe`}
					/>
				</View>
			</View>

			<Grupo titulo="Ajustes">
				<Lista>
					<View style={s.tema}>
						<T l="cuerpoFuerte">Tema</T>
						<Segmentos
							ancho
							etiqueta="Tema"
							opciones={TEMAS}
							valor={tema}
							onCambiar={onTema}
						/>
					</View>
					<Fila
						icono="palette"
						titulo="Ícono de la app"
						sub={nombreIcono(iconoApp)}
						onPress={() => setViendoIconos(true)}
					/>
					<Fila icono="bell" titulo="Avisos" sub={resumenAvisos()} onPress={onAvisos} />
					<View accessibilityLiveRegion="polite">
						<Fila
							icono="camera"
							titulo="Foto del TIU"
							sub={
								elegida
									? 'La que elegiste tú'
									: foto
										? 'La aprobada por la UPC'
										: (avisoFoto ?? 'Todavía sin foto')
							}
							onPress={() => setEditando(true)}
						/>
					</View>
					<Fila
						icono="arrows-clockwise"
						titulo="Actualizaciones"
						sub={subActualizacion}
						derecha={
							actualizacion.disponible && !ocupada ? (
								<T l="detalleFuerte" c="rojo">
									Instalar
								</T>
							) : undefined
						}
						onPress={
							ocupada
								? undefined
								: actualizacion.disponible
									? actualizacion.onInstalar
									: actualizacion.onBuscar
						}
					/>
				</Lista>
			</Grupo>

			<Grupo titulo="Ayuda">
				<Lista>
					<Fila
						primera
						icono="whatsapp-logo"
						titulo="Alma por WhatsApp"
						sub="Chat de la UPC"
						onPress={() => abrirFuera(WHATSAPP_UPC.enlace, WHATSAPP_UPC.numero)}
					/>
					<Fila
						icono="phone"
						titulo="Central telefónica"
						sub="Llamar a la UPC"
						onPress={() => abrirFuera('tel:016303333', '(01) 630 3333')}
					/>
					<Fila
						icono="lock-key"
						titulo="Cambiar contraseña"
						sub="Se abre dentro de la app"
						onPress={() => onPagina(CLAVE)}
					/>
					<Fila
						icono="file-text"
						titulo="Reportar un problema"
						sub="Con el registro de eventos"
						onPress={abrirLog}
					/>
				</Lista>
			</Grupo>

			<Lista>
				<Fila
					primera
					icono="info"
					titulo="Acerca de Mi UPC"
					sub="Versión y licencias"
					onPress={() =>
						avisar(
							`Mi UPC ${actualizacion.versionActual}`,
							'Proyecto hecho por alumnos. No es la app oficial de la UPC.',
							[
								{ text: 'Ver licencias', onPress: () => onPagina(LICENCIAS) },
								{ text: 'Cerrar', style: 'cancel' },
							]
						)
					}
				/>
			</Lista>

			<View>
				<Pressable
					onPress={onSalir}
					style={({ pressed }) => [s.salir, pressed && s.presionado]}
					accessibilityRole="button"
				>
					<Icono n="sign-out" color={C.rojo} />
					<T l="cuerpoFuerte" c="rojo">
						Cerrar sesión
					</T>
				</Pressable>
				{Platform.OS === 'android' && privacidad && (
					<Pressable
						onPress={confirmarBorradoLocal}
						style={({ pressed }) => [s.borrar, pressed && s.presionado]}
						accessibilityRole="button"
					>
						<T l="detalleFuerte" c="suave">
							Borrar datos de este teléfono
						</T>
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
		</Subpantalla>
	);
}

/** Dato del alumno con su botón para copiarlo. */
function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
	const { C, s } = useEstilos(estilos);
	const [copiado, setCopiado] = useState(false);
	return (
		<View style={s.dato}>
			<View style={s.datoTexto}>
				<T l="detalle" c="suave" accessibilityLiveRegion="polite">
					{copiado ? `${etiqueta}: copiado` : etiqueta}
				</T>
				<T l="cuerpoFuerte" selectable>
					{valor}
				</T>
			</View>
			<Pressable
				onPress={() => void Clipboard.setStringAsync(valor).then(() => setCopiado(true))}
				style={({ pressed }) => [s.copiar, pressed && s.presionado]}
				accessibilityRole="button"
				accessibilityLabel={`Copiar ${etiqueta.toLowerCase()}`}
			>
				<Icono n={copiado ? 'check-circle' : 'copy'} color={C.rojo} />
			</Pressable>
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		identidad: {
			padding: 16,
			gap: 16,
			borderRadius: 20,
			overflow: 'hidden',
			backgroundColor: C.lila,
		},
		marcaAgua: {
			position: 'absolute',
			right: -36,
			top: -24,
			width: 180,
			height: 180,
			opacity: 0.07,
		},
		persona: { flexDirection: 'row', alignItems: 'center', gap: 14 },
		foto: {
			width: 72,
			height: 72,
			borderRadius: 36,
			backgroundColor: C.tarjeta,
			resizeMode: 'cover',
		},
		nombre: { flex: 1, gap: 2 },
		codigos: {
			paddingTop: 6,
			paddingRight: 4,
			paddingBottom: 6,
			paddingLeft: 14,
			borderRadius: 14,
			backgroundColor: C.tarjeta,
		},
		dato: { flexDirection: 'row', alignItems: 'center', gap: 8 },
		datoTexto: { flex: 1, gap: 2 },
		copiar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
		salir: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: 8,
			minHeight: 52,
			borderRadius: 14,
			backgroundColor: C.rojoSuave,
		},
		borrar: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
		linea: { borderTopWidth: 1, borderColor: C.atmLinea },
		tema: { gap: 10, paddingVertical: 14 },
		presionado: { opacity: 0.7 },
		accion: { fontFamily: F.editorial, fontSize: 15, fontWeight: '600', color: C.rojo },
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
