import * as Clipboard from 'expo-clipboard';
import Storage from 'expo-sqlite/kv-store';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { formatearTamano, type Actualizacion } from './actualizador';
import { CambiarFoto, SIN_FOTO } from './CambiarFoto';
import { enModos, F, useEstilos } from './estilo';
import { claveFotoElegida, fotoOficialGuardada } from './fotoAlumno';
import { type Alumno } from './miupc';
import { leerRegistro, limpiarRegistro, textoRegistro, type Evento } from './registro';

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
	onModo: () => void;
	onPagina: (p: Pagina) => void;
	onSalir: () => void;
};

export function Perfil({ alumno, avisoFoto, actualizacion, onModo, onPagina, onSalir }: Props) {
	const { modo, C, e, s } = useEstilos(estilos);
	const [editando, setEditando] = useState(false);
	const [viendoLog, setViendoLog] = useState(false);
	const [eventos, setEventos] = useState<Evento[]>([]);
	const [copiado, setCopiado] = useState(false);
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
				<View style={[e.fila, s.opcion, s.linea]}>
					<Text style={e.texto}>Modo oscuro</Text>
					<Switch
						value={modo === 'oscuro'}
						onValueChange={onModo}
						trackColor={{ false: C.linea, true: C.boton }}
						thumbColor="#FFFFFF"
						accessibilityLabel="Modo oscuro"
					/>
				</View>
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
			</View>
			{editando && (
				<CambiarFoto
					actual={elegida}
					onCambiar={guardarFoto}
					onCerrar={() => setEditando(false)}
				/>
			)}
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
	})
);
