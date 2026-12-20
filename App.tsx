import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold';
import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono/500Medium';
import { IBMPlexMono_600SemiBold } from '@expo-google-fonts/ibm-plex-mono/600SemiBold';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { PlusJakartaSans_300Light } from '@expo-google-fonts/plus-jakarta-sans/300Light';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { clearLastNotificationResponse, useLastNotificationResponse } from 'expo-notifications';
import { PublicSans_400Regular } from '@expo-google-fonts/public-sans/400Regular';
import { PublicSans_500Medium } from '@expo-google-fonts/public-sans/500Medium';
import { PublicSans_600SemiBold } from '@expo-google-fonts/public-sans/600SemiBold';
import { PublicSans_700Bold } from '@expo-google-fonts/public-sans/700Bold';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
	AppState,
	ActivityIndicator,
	BackHandler,
	Pressable,
	StyleSheet,
	Text,
	useColorScheme,
	View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AjustesAvisos } from './src/AjustesAvisos';
import { limpiarBandeja, programarAvisos } from './src/avisosTelefono';
import { Academico, AcademicoDetalle, type DetalleAcademico } from './src/Academico';
import { Acceso } from './src/Acceso';
import Storage, { prepararAlmacen } from './src/almacen';
import { avisar, Avisos } from './src/Avisos';
import { Bienvenida, PaginaWeb } from './src/Bienvenida';
import { type CursoAula } from './src/blackboard';
import { Curso } from './src/Curso';
import { conExamenes, leerCiclo, notasNuevas } from './src/ciclo';
import { Cursos } from './src/Cursos';
import { borrarDatos, guardarDatos, guardados, type Datos } from './src/datosLocales';
import { comunes, enModos, F, Modo, type ModoColor, type Tema } from './src/estilo';
import { fotoDelAlumno, guardarFotoOficial } from './src/fotoAlumno';
import { FotosUpc } from './src/FotosUpc';
import { Horario } from './src/Horario';
import { Inicio } from './src/Inicio';
import { aplicarIconoApp, sincronizarIconoActual, soportaCambioIcono } from './src/iconosNativo';
import { borrarCursos } from './src/Lectura';
import { ALTO_MENU, Menu, type Seccion } from './src/Menu';
import {
	aAlumno,
	ErrorSesion,
	leerHistorial,
	leerHorario,
	leerPerfil,
	type Acceso as Sesion,
} from './src/miupc';
import { Novedades } from './src/Novedades';
import { PantallaCarga } from './src/PantallaCarga';
import { Perfil, type Pagina } from './src/Perfil';
import { FondoAtmosferico, type Refresco } from './src/piezas';
import { registrar } from './src/registro';
import { comprobarRelojTiu } from './src/relojTiu';
import { Servicios, TodosLosServicios } from './src/Servicios';
import { Tiu } from './src/Tiu';
import { useActualizaciones } from './src/useActualizaciones';

type Encima =
	| 'TIU'
	| 'Perfil'
	| 'Horario'
	| 'Avisos'
	| 'AjustesAvisos'
	| 'Catálogo'
	| DetalleAcademico
	| Pagina
	| { curso: CursoAula };
type IntentoAcceso = { tipo: 'silencioso' | 'visible' };
const CLAVE_MODO = 'modo';
/** Código de la última cuenta que cerró sesión; existe solo hasta que vuelve a entrar. */
const CLAVE_CUENTA = 'cuenta';
/** Hora en que se abrió Microsoft; existe solo mientras no termina. */
const CLAVE_ENTRANDO = 'entrando';
const CLAVE_AVISO_ICONO_NAVIDAD = 'icono_navidad:preguntado:2026';
/** Con poca memoria, el teléfono cierra la app mientras buscas tu código en otra. Al volver se sigue en Microsoft. */
const seguirEntrando = () =>
	Date.now() - Number(Storage.getItemSync(CLAVE_ENTRANDO) ?? 0) < 15 * 60_000;

export default function App() {
	const [estado, setEstado] = useState<'abriendo' | 'listo' | 'fallo'>('abriendo');
	useEffect(() => {
		if (estado !== 'abriendo') return;
		let activo = true;
		void prepararAlmacen().then(
			() => activo && setEstado('listo'),
			() => activo && setEstado('fallo')
		);
		return () => {
			activo = false;
		};
	}, [estado]);
	if (estado === 'listo') return <Aplicacion />;

	const e = comunes.claro;
	const s = estilos.claro;
	return (
		<SafeAreaProvider>
			<StatusBar style="dark" />
			<SafeAreaView style={[s.pantalla, s.arranque]}>
				{estado === 'abriendo' ? (
					<ActivityIndicator />
				) : (
					<>
						<Text style={e.texto}>No se pudieron abrir tus datos guardados.</Text>
						<Pressable
							onPress={() => setEstado('abriendo')}
							style={e.boton}
							accessibilityRole="button"
						>
							<Text style={e.botonTexto}>Reintentar</Text>
						</Pressable>
					</>
				)}
			</SafeAreaView>
		</SafeAreaProvider>
	);
}

function Aplicacion() {
	const [datos, setDatos] = useState(guardados);
	const [intentoAcceso, setIntentoAcceso] = useState<IntentoAcceso | null>(() =>
		seguirEntrando() ? { tipo: 'visible' } : datos ? { tipo: 'silencioso' } : null
	);
	const accesoActual = useRef(intentoAcceso);
	const acceso = intentoAcceso?.tipo ?? null;
	const setAcceso = useCallback((tipo: IntentoAcceso['tipo'] | null) => {
		const intento = tipo ? { tipo } : null;
		accesoActual.current = intento;
		setIntentoAcceso(intento);
	}, []);
	const [seccion, setSeccion] = useState<Seccion>('Inicio');
	/** Lo que se abrió a pantalla completa, sin menú. Se ve lo último; al volver aparece lo anterior. */
	const [pila, setPila] = useState<Encima[]>([]);
	const encima = pila.at(-1) ?? null;
	const abrir = useCallback((x: Encima) => setPila((p) => [...p, x]), []);
	const volver = () => setPila((p) => p.slice(0, -1));
	/** Curso que se abre al entrar a Cursos desde otra pantalla. */
	const [cursoElegido, setCursoElegido] = useState<string | null>(null);
	const irA = (s: Seccion, curso: string | null = null) => {
		setPila([]);
		setCursoElegido(curso);
		setSeccion(s);
	};
	const [cargando, setCargando] = useState(false);
	const [aviso, setAviso] = useState<{ texto: string; entrar?: boolean } | null>(null);
	const [fuentes, errorFuentes] = useFonts([
		{
			fontFamily: F.texto,
			fontDefinitions: [
				{ path: PublicSans_400Regular, weight: 400, style: 'normal' },
				{ path: PublicSans_500Medium, weight: 500, style: 'normal' },
				{ path: PublicSans_600SemiBold, weight: 600, style: 'normal' },
				{ path: PublicSans_700Bold, weight: 700, style: 'normal' },
			],
		},
		{
			fontFamily: F.editorial,
			fontDefinitions: [
				{ path: PlusJakartaSans_300Light, weight: 300, style: 'normal' },
				{ path: PlusJakartaSans_400Regular, weight: 400, style: 'normal' },
				{ path: PlusJakartaSans_500Medium, weight: 500, style: 'normal' },
				{ path: PlusJakartaSans_600SemiBold, weight: 600, style: 'normal' },
				{ path: PlusJakartaSans_700Bold, weight: 700, style: 'normal' },
			],
		},
		{
			fontFamily: F.poster,
			fontDefinitions: [
				{ path: Outfit_400Regular, weight: 400, style: 'normal' },
				{ path: Outfit_500Medium, weight: 500, style: 'normal' },
				{ path: Outfit_600SemiBold, weight: 600, style: 'normal' },
				{ path: Outfit_700Bold, weight: 700, style: 'normal' },
			],
		},
		{
			fontFamily: F.nordico,
			fontDefinitions: [
				{ path: Figtree_400Regular, weight: 400, style: 'normal' },
				{ path: Figtree_500Medium, weight: 500, style: 'normal' },
				{ path: Figtree_600SemiBold, weight: 600, style: 'normal' },
				{ path: Figtree_700Bold, weight: 700, style: 'normal' },
				{ path: Figtree_800ExtraBold, weight: 800, style: 'normal' },
			],
		},
		{
			fontFamily: F.mono,
			fontDefinitions: [
				{ path: IBMPlexMono_500Medium, weight: 500, style: 'normal' },
				{ path: IBMPlexMono_600SemiBold, weight: 600, style: 'normal' },
			],
		},
		{
			fontFamily: F.iconos,
			fontDefinitions: [
				{ path: require('./assets/fonts/Phosphor.ttf'), weight: 400, style: 'normal' },
			],
		},
		{
			fontFamily: F.iconosRellenos,
			fontDefinitions: [
				{ path: require('./assets/fonts/Phosphor-Fill.ttf'), weight: 400, style: 'normal' },
			],
		},
		{
			fontFamily: F.titular,
			fontDefinitions: [
				{ path: require('./assets/fonts/Solano-Bold.otf'), weight: 400, style: 'normal' },
			],
		},
		{
			fontFamily: F.tituloTiu,
			fontDefinitions: [
				{
					path: require('./assets/fonts/Solano-Pro-Bold.otf'),
					weight: 400,
					style: 'normal',
				},
			],
		},
	]);
	const sesion = useRef<Sesion | null>(null);
	const avisoNavidadMostrado = useRef(false);
	const [introActiva, setIntroActiva] = useState(true);
	const {
		versionApp,
		nuevaVersion,
		buscandoAct,
		progresoAct,
		actOmitida,
		novedadesMostradas,
		buscarActualizacion,
		instalarActualizacion,
		omitirActualizacion,
	} = useActualizaciones(introActiva, abrir);
	const [pruebaFoto, setPruebaFoto] = useState<Sesion | null>(null);
	const [avisoFoto, setAvisoFoto] = useState<string | null>(null);
	const [tema, setTema] = useState<Tema>(() => {
		const guardado = Storage.getItemSync(CLAVE_MODO);
		return guardado === 'oscuro' || guardado === 'sistema' ? guardado : 'claro';
	});
	const modoSistema = useColorScheme();
	const modo: ModoColor =
		tema === 'sistema' ? (modoSistema === 'dark' ? 'oscuro' : 'claro') : tema;
	const modoVisible = encima === 'TIU' ? 'claro' : modo;
	const e = comunes[modoVisible],
		s = estilos[modoVisible];

	const cambiarTema = (nuevo: Tema) => {
		Storage.setItemSync(CLAVE_MODO, nuevo);
		setTema(nuevo);
	};

	const guardar = (d: Datos) => {
		guardarDatos(d);
		setDatos(d);
	};

	async function actualizar(s: Sesion, recienAbierta: boolean) {
		setCargando(true);
		setAviso(null);
		// Arranca Fotos UPC en paralelo con el perfil para tener la foto lista apenas entra.
		if (recienAbierta || !fotoDelAlumno(s.codigo)) {
			setAvisoFoto(null);
			setPruebaFoto(s);
		}
		try {
			const { perfil, horaServidor } = await leerPerfil(s);
			const comprobado = Date.now();
			const comprobacionTiu = await comprobarRelojTiu(horaServidor);
			if (sesion.current !== s) return; // Cerró sesión mientras cargaba.
			const alumno = aAlumno(perfil);
			const anterior = guardados();
			const previo = anterior?.alumno.codUsuario === alumno.codUsuario ? anterior : null;
			const base: Datos = { ...previo, alumno, comprobado, comprobacionTiu };
			guardar(base);
			// Cada sección es independiente: si una falla, se conserva lo último guardado de ella.
			const resto = leerCiclo(s, perfil);
			const [h, n] = await Promise.allSettled([
				leerHorario(s, perfil),
				leerHistorial(s, perfil),
			]);
			if (sesion.current !== s) return;
			const leido = Date.now();
			const conNotas: Datos = {
				...base,
				...(h.status === 'fulfilled' && { horario: h.value, horarioLeido: leido }),
				...(n.status === 'fulfilled' && { historial: n.value, historialLeido: leido }),
			};
			guardar(conNotas);
			const fallas = [
				h.status === 'rejected' && 'el horario',
				n.status === 'rejected' && 'las notas',
			].filter(Boolean);
			if (fallas.length) setAviso({ texto: `No se pudo actualizar ${fallas.join(' ni ')}.` });
			// Lo demás son muchas lecturas: el horario y las notas no las esperan.
			const { ciclo, fallas: pendientes } = await resto;
			if (sesion.current !== s) return;
			guardar({
				...conNotas,
				ciclo: { ...base.ciclo, ...ciclo },
				notasNuevas: [
					...notasNuevas(base.ciclo?.cursos, ciclo.cursos),
					...(base.notasNuevas ?? []),
				].slice(0, 5),
			});
			if (pendientes.length) registrar('MiUPC', `Sin actualizar: ${pendientes.join(', ')}`);
		} catch (x) {
			if (sesion.current !== s) return;
			registrar('MiUPC', `Error al actualizar: ${(x as Error).message}`);
			if (x instanceof ErrorSesion && !recienAbierta) {
				sesion.current = null;
				setAcceso('silencioso');
			} else setAviso({ texto: (x as Error).message, entrar: x instanceof ErrorSesion });
		} finally {
			if (!sesion.current || sesion.current === s) setCargando(false);
		}
	}

	function refrescar() {
		if (cargando || acceso) return;
		const s = sesion.current;
		if (s && s.vence > Date.now() + 60_000) actualizar(s, false);
		else setAcceso('silencioso');
	}

	// Al volver a la app o entrar al TIU, actualiza si los datos tienen más de 15 minutos.
	const alVolver = useRef(() => {});
	useEffect(() => {
		alVolver.current = () => {
			if (datos && Date.now() - datos.comprobado > 15 * 60_000) refrescar();
		};
	});
	useEffect(() => {
		const sub = AppState.addEventListener(
			'change',
			(estado) => estado === 'active' && alVolver.current()
		);
		return () => sub.remove();
	}, []);

	useEffect(() => {
		if (!datos || introActiva || acceso === 'visible' || avisoNavidadMostrado.current) return;
		// Un solo aviso a la vez: el de Navidad espera a la próxima apertura.
		if (novedadesMostradas.current) return;
		if (!soportaCambioIcono() || Storage.getItemSync(CLAVE_AVISO_ICONO_NAVIDAD)) return;
		avisoNavidadMostrado.current = true;
		let cancelado = false;
		void sincronizarIconoActual().then((actual) => {
			if (cancelado) return;
			if (actual === 'navidad_claro' || actual === 'navidad_oscuro') {
				Storage.setItemSync(CLAVE_AVISO_ICONO_NAVIDAD, 'ya-activo');
				return;
			}
			Storage.setItemSync(CLAVE_AVISO_ICONO_NAVIDAD, 'mostrado');
			avisar(
				'Ícono navideño disponible',
				'¿Quieres cambiar el ícono de Mi UPC a la versión navideña? Siempre podrás cambiarlo en Perfil → Ajustes.',
				[
					{
						text: 'No, mantener claro',
						style: 'cancel',
						onPress: () => {
							Storage.setItemSync(CLAVE_AVISO_ICONO_NAVIDAD, 'no');
						},
					},
					{
						text: 'Sí, cambiar',
						onPress: () => {
							Storage.setItemSync(CLAVE_AVISO_ICONO_NAVIDAD, 'si');
							void aplicarIconoApp('navidad_claro').catch(() => {});
						},
					},
				]
			);
		});
		return () => {
			cancelado = true;
		};
	}, [datos, acceso, introActiva, novedadesMostradas]);

	const entrar = () => {
		Storage.setItemSync(CLAVE_ENTRANDO, String(Date.now()));
		setAcceso('visible');
	};
	useEffect(() => {
		if (acceso !== 'visible') Storage.removeItemSync(CLAVE_ENTRANDO);
	}, [acceso]);

	// Si el usuario presiona atrás en Android mientras inicia sesión en Microsoft, vuelve a la bienvenida en vez de salir.
	useEffect(() => {
		if (acceso !== 'visible') return;
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			setAcceso(null);
			return true;
		});
		return () => atras.remove();
	}, [acceso, setAcceso]);

	// El botón atrás vuelve primero a Inicio. El TIU y las páginas tienen su propio botón atrás, que va antes que este.
	useEffect(() => {
		if (!datos || seccion === 'Inicio') return;
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			setSeccion('Inicio');
			return true;
		});
		return () => atras.remove();
	}, [datos, seccion]);

	// Los avisos del teléfono siguen a los datos: al cerrar sesión no queda ninguno.
	useEffect(() => void programarAvisos(datos), [datos]);
	// Tocar uno abre lo que anuncia, también si la app estaba cerrada.
	const tocado = useLastNotificationResponse();
	const abrirTocado = useRef((_: unknown) => {});
	useEffect(() => {
		abrirTocado.current = (tipo) => {
			if (!datos) return;
			irA(tipo === 'pagos' ? 'Servicios' : 'Inicio');
			if (tipo === 'clases') abrir('Horario');
		};
	});
	useEffect(() => {
		if (!tocado) return;
		abrirTocado.current(tocado.notification.request.content.data?.tipo);
		clearLastNotificationResponse();
	}, [tocado]);

	const abrirTiu = () => {
		abrir('TIU');
		alVolver.current();
	};

	const salir = () =>
		avisar(
			'¿Cerrar sesión?',
			'Se borrarán de este teléfono tus datos, notas y cursos. Tu correo y la foto de tu TIU quedarán guardados para cuando vuelvas.',
			[
				{ text: 'Cancelar', style: 'cancel' },
				{
					text: 'Cerrar sesión',
					style: 'destructive',
					onPress: () => {
						sesion.current = null;
						setCargando(false);
						setPruebaFoto(null);
						setAvisoFoto(null);
						borrarDatos();
						limpiarBandeja();
						if (datos) {
							// La foto del TIU se queda: va con el código del alumno, así que otra cuenta no la ve.
							borrarCursos(datos.alumno.codUsuario);
							Storage.setItemSync(CLAVE_CUENTA, datos.alumno.codUsuario);
						}
						setAcceso(null);
						setAviso(null);
						setSeccion('Inicio');
						setPila([]);
						setDatos(null);
					},
				},
			]
		);

	// Las cookies de Microsoft se conservan al cerrar sesión (guardan el "no volver a preguntar"); por eso se exige la contraseña.
	const cuenta = datos ? null : Storage.getItemSync(CLAVE_CUENTA);
	const panelAcceso = intentoAcceso && (
		<Acceso
			key={intentoAcceso.tipo}
			silencioso={intentoAcceso.tipo === 'silencioso'}
			pedirClave={!!cuenta}
			codigo={datos?.alumno.codUsuario ?? cuenta ?? undefined}
			onListo={(s) => {
				if (accesoActual.current !== intentoAcceso) return;
				registrar(
					'Acceso',
					acceso === 'silencioso'
						? 'Sesión renovada en silencio'
						: 'Inicio de sesión completado'
				);
				Storage.removeItemSync(CLAVE_CUENTA);
				sesion.current = s;
				setAcceso(null);
				actualizar(s, true);
			}}
			onError={(motivo, mensaje) => {
				if (accesoActual.current !== intentoAcceso) return;
				registrar('Acceso', `Error (${motivo}): ${mensaje}`);
				setAcceso(null);
				setAviso({ texto: mensaje, entrar: motivo === 'sesion' });
			}}
		/>
	);
	const refresco: Refresco = {
		cargando: cargando || !!acceso,
		comprobado: datos?.comprobado ?? 0,
		onRefrescar: refrescar,
	};

	const avisoDatos = aviso && (
		<View style={[e.fila, s.aviso]}>
			<Text style={[e.texto, s.todo]}>{aviso.texto}</Text>
			{aviso.entrar && (
				<Pressable onPress={entrar} hitSlop={12} accessibilityRole="button">
					<Text style={s.enlace}>Entrar</Text>
				</Pressable>
			)}
		</View>
	);
	const fuentesListas = !!(fuentes || errorFuentes);
	const vista = datos && {
		...datos,
		horario: conExamenes(datos.horario, datos.ciclo?.examenes),
	};
	return (
		<Modo.Provider value={modoVisible}>
			<SafeAreaProvider>
				<StatusBar style={modoVisible === 'claro' ? 'dark' : 'light'} />
				{/* Sin esto los botones de Android siguen el modo del teléfono, no el de la app. */}
				<NavigationBar style={modoVisible === 'claro' ? 'dark' : 'light'} />
				<SafeAreaView style={s.pantalla}>
					{!fuentesListas ? null : acceso === 'visible' ? (
						<View style={s.todo}>
							<Pressable
								onPress={() => setAcceso(null)}
								style={s.cancelar}
								accessibilityRole="button"
							>
								<Text style={s.enlace}>Cancelar</Text>
							</Pressable>
							{panelAcceso}
						</View>
					) : !datos || !vista ? (
						<Bienvenida
							aviso={aviso?.texto}
							cargando={cargando}
							onEntrar={() => {
								setAviso(null);
								entrar();
							}}
						/>
					) : (
						<View style={s.todo}>
							{!encima && <FondoAtmosferico />}
							{/* Aviso discreto cuando hay una versión nueva en GitHub Releases. */}
							{!encima && nuevaVersion && actOmitida !== nuevaVersion.etiqueta && (
								<View style={[e.fila, s.aviso]}>
									<Text style={[e.texto, s.todo]}>
										{progresoAct !== null
											? `Descargando Mi UPC ${nuevaVersion.version}… ${progresoAct}%`
											: `Nueva versión ${nuevaVersion.version} disponible`}
									</Text>
									{progresoAct === null && (
										<>
											<Pressable
												onPress={omitirActualizacion}
												hitSlop={10}
												accessibilityRole="button"
											>
												<Text style={e.suave}>Después</Text>
											</Pressable>
											<Pressable
												onPress={() => {
													void instalarActualizacion();
												}}
												hitSlop={10}
												accessibilityRole="button"
											>
												<Text style={s.enlace}>Actualizar</Text>
											</Pressable>
										</>
									)}
								</View>
							)}
							{!encima && avisoDatos}
							{encima === 'TIU' ? (
								<Tiu
									key={datos.alumno.codUsuario}
									alumno={datos.alumno}
									foto={fotoDelAlumno(datos.alumno.codUsuario)}
									comprobado={datos.comprobado}
									comprobacionTiu={datos.comprobacionTiu}
									aviso={avisoDatos}
									actualizando={cargando || !!acceso}
									onActualizar={refrescar}
									onVolver={volver}
								/>
							) : encima === 'Perfil' ? (
								<Perfil
									key={datos.alumno.codUsuario}
									alumno={datos.alumno}
									avisoFoto={
										pruebaFoto
											? 'Buscando la foto aprobada en Fotos UPC…'
											: avisoFoto
									}
									actualizacion={{
										versionActual: versionApp,
										disponible: nuevaVersion,
										buscando: buscandoAct,
										progreso: progresoAct,
										onBuscar: () => {
											void buscarActualizacion();
										},
										onInstalar: () => {
											void instalarActualizacion();
										},
									}}
									tema={tema}
									onTema={cambiarTema}
									onAvisos={() => abrir('AjustesAvisos')}
									onPagina={abrir}
									onSalir={salir}
									onVolver={volver}
								/>
							) : encima === 'Horario' ? (
								<Horario
									datos={vista.horario}
									cursos={datos.ciclo?.cursos}
									onCurso={(nombre) => irA('Cursos', nombre)}
									onVolver={volver}
								/>
							) : encima === 'Avisos' ? (
								<Novedades
									datos={vista}
									ahora={new Date()}
									onPagina={abrir}
									onCursos={() => irA('Cursos')}
									onServicios={() => irA('Servicios')}
									onVolver={volver}
								/>
							) : encima === 'AjustesAvisos' ? (
								<AjustesAvisos datos={datos} onVolver={volver} />
							) : encima === 'Catálogo' ? (
								<TodosLosServicios
									servicios={datos.ciclo?.servicios ?? []}
									onPagina={abrir}
									onVolver={volver}
								/>
							) : encima === 'Requisitos' ||
							  encima === 'Notas' ||
							  encima === 'Malla' ? (
								<AcademicoDetalle
									que={encima}
									datos={vista}
									onPagina={abrir}
									onVolver={volver}
								/>
							) : encima && 'curso' in encima ? (
								<Curso
									alumno={datos.alumno}
									curso={encima.curso}
									onVolver={volver}
								/>
							) : encima ? (
								<PaginaWeb {...encima} onVolver={volver} />
							) : (
								<>
									<View style={[s.todo, s.seccion]}>
										{seccion === 'Inicio' && (
											<Inicio
												datos={vista}
												foto={fotoDelAlumno(datos.alumno.codUsuario)}
												refresco={refresco}
												onPerfil={() => abrir('Perfil')}
												onAvisos={() => abrir('Avisos')}
												onHorario={() => abrir('Horario')}
												onCursos={() => irA('Cursos')}
												onServicios={() => irA('Servicios')}
												onCurso={(curso) => abrir({ curso })}
												onPagina={abrir}
											/>
										)}
										{seccion === 'Cursos' && (
											<Cursos
												datos={vista}
												refresco={refresco}
												elegido={cursoElegido}
												onCurso={(curso) => abrir({ curso })}
											/>
										)}
										{seccion === 'Académico' && (
											<Academico
												datos={vista}
												refresco={refresco}
												onDetalle={abrir}
											/>
										)}
										{seccion === 'Servicios' && (
											<Servicios
												datos={vista}
												refresco={refresco}
												onPagina={abrir}
												onTodos={() => abrir('Catálogo')}
											/>
										)}
									</View>
									<Menu seccion={seccion} onSeccion={irA} onTiu={abrirTiu} />
								</>
							)}
							<View style={s.oculto} pointerEvents="none">
								{panelAcceso}
							</View>
						</View>
					)}
					{pruebaFoto && (
						<FotosUpc
							key={pruebaFoto.vence}
							cuenta={pruebaFoto.codigo}
							onResultado={({ aviso: msg, foto }) => {
								setPruebaFoto((actual) => (actual === pruebaFoto ? null : actual));
								if (sesion.current !== pruebaFoto) return;
								try {
									if (foto) guardarFotoOficial(pruebaFoto.codigo, foto);
									setAvisoFoto(msg);
								} catch {
									setAvisoFoto(
										'La foto aprobada se encontró, pero no pudo guardarse en el teléfono.'
									);
								}
							}}
						/>
					)}
				</SafeAreaView>
				{introActiva && (
					<PantallaCarga listo={fuentesListas} onTerminar={() => setIntroActiva(false)} />
				)}
				<Avisos />
			</SafeAreaProvider>
		</Modo.Provider>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		pantalla: { flex: 1, backgroundColor: C.fondo },
		arranque: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
		todo: { flex: 1 },
		cancelar: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' },
		enlace: { fontFamily: F.editorial, color: C.rojo, fontSize: 15, fontWeight: '600' },
		aviso: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.aviso },
		seccion: { marginBottom: ALTO_MENU },
		oculto: { position: 'absolute', width: 1, height: 1, opacity: 0 },
	})
);
