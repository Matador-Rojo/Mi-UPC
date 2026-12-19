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
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PublicSans_400Regular } from '@expo-google-fonts/public-sans/400Regular';
import { PublicSans_500Medium } from '@expo-google-fonts/public-sans/500Medium';
import { PublicSans_600SemiBold } from '@expo-google-fonts/public-sans/600SemiBold';
import { PublicSans_700Bold } from '@expo-google-fonts/public-sans/700Bold';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import Storage from 'expo-sqlite/kv-store';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
	AppState,
	BackHandler,
	Pressable,
	StyleSheet,
	Text,
	useColorScheme,
	View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import appJson from './app.json';
import { Acceso } from './src/Acceso';
import {
	consultarActualizacion,
	consultarNotas,
	HORAS_ENTRE_REVISIONES,
	leerNovedades,
	URL_RELEASES_WEB,
	type Actualizacion,
} from './src/actualizador';
import { avisar, Avisos } from './src/Avisos';
import { Bienvenida, FondoAtmosferico, PaginaWeb } from './src/Bienvenida';
import { type CursoAula } from './src/blackboard';
import { Curso } from './src/Curso';
import { Cursos } from './src/Cursos';
import { comunes, enModos, F, Modo, type ModoColor, type Tema } from './src/estilo';
import { fotoDelAlumno, guardarFotoOficial } from './src/fotoAlumno';
import { FotosUpc } from './src/FotosUpc';
import { Horario } from './src/Horario';
import { aplicarIconoApp, sincronizarIconoActual, soportaCambioIcono } from './src/iconosNativo';
import {
	abrirPermisoInstalar,
	descargarEInstalarApk,
	limpiarCacheApk,
	puedeInstalarApk,
	soportaInstalacionApk,
	versionActual,
} from './src/instalador';
import { borrarCursos } from './src/Lectura';
import { ALTO_MENU, Menu, type Seccion } from './src/Menu';
import {
	aAlumno,
	cuando,
	ErrorSesion,
	leerHistorial,
	leerHorario,
	leerPerfil,
	type Acceso as Sesion,
	type Alumno,
	type ComprobacionTiu,
	type Horario as DatosHorario,
	type Programa,
} from './src/miupc';
import { Notas } from './src/Notas';
import { PantallaCarga } from './src/PantallaCarga';
import { Perfil, type Pagina } from './src/Perfil';
import { registrar } from './src/registro';
import { comprobarRelojTiu } from './src/relojTiu';
import { Tiu } from './src/Tiu';

type Datos = {
	alumno: Alumno;
	comprobado: number;
	comprobacionTiu?: ComprobacionTiu;
	horario?: DatosHorario;
	historial?: Programa[];
};
const CLAVE = 'datos-v1';
const CLAVE_MODO = 'modo';
/** Código de la última cuenta que cerró sesión; existe solo hasta que vuelve a entrar. */
const CLAVE_CUENTA = 'cuenta';
/** Hora en que se abrió Microsoft; existe solo mientras no termina. */
const CLAVE_ENTRANDO = 'entrando';
const CLAVE_ACT_REVISADO = 'actualizacion:revisado';
const CLAVE_ACT_OMITIDA = 'actualizacion:omitida';
// Notas de la versión que se está instalando: se muestran una vez al abrirla.
const CLAVE_NOVEDADES = 'actualizacion:novedades';
// Última versión que ya mostró sus novedades (o que se instaló de cero).
const CLAVE_VERSION_VISTA = 'actualizacion:vista';
const CLAVE_AVISO_ICONO_NAVIDAD = 'icono_navidad:preguntado:2026';
/** Con poca memoria, el teléfono cierra la app mientras buscas tu código en otra. Al volver se sigue en Microsoft. */
const seguirEntrando = () =>
	Date.now() - Number(Storage.getItemSync(CLAVE_ENTRANDO) ?? 0) < 15 * 60_000;
const revisionPendiente = () =>
	Date.now() - Number(Storage.getItemSync(CLAVE_ACT_REVISADO) ?? 0) >=
	HORAS_ENTRE_REVISIONES * 3_600_000;

const primerNombre = (nombre: string) => {
	const n = nombre.split(' ')[0];
	return n[0] + n.slice(1).toLowerCase();
};

function guardados(): Datos | null {
	try {
		return JSON.parse(Storage.getItemSync(CLAVE) ?? 'null');
	} catch {
		return null;
	}
}

export default function App() {
	const [datos, setDatos] = useState(guardados);
	const [acceso, setAcceso] = useState<'silencioso' | 'visible' | null>(() =>
		seguirEntrando() ? 'visible' : datos ? 'silencioso' : null
	);
	const [seccion, setSeccion] = useState<Seccion>('Inicio');
	/** Lo que se abre a pantalla completa, sin encabezado ni menú. */
	const [encima, setEncima] = useState<'TIU' | Pagina | { curso: CursoAula } | null>(null);
	const [cargando, setCargando] = useState(false);
	const [aviso, setAviso] = useState<{ texto: string; entrar?: boolean } | null>(null);
	const [versionApp, setVersionApp] = useState(appJson.expo.version);
	const [nuevaVersion, setNuevaVersion] = useState<Actualizacion | null>(null);
	const [buscandoAct, setBuscandoAct] = useState(revisionPendiente);
	const [progresoAct, setProgresoAct] = useState<number | null>(null);
	const [actOmitida, setActOmitida] = useState(() => Storage.getItemSync(CLAVE_ACT_OMITIDA));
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
	const novedadesMostradas = useRef(false);
	const [introActiva, setIntroActiva] = useState(true);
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
		Storage.setItemSync(CLAVE, JSON.stringify(d));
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
			const [h, n] = await Promise.allSettled([
				leerHorario(s, perfil),
				leerHistorial(s, perfil),
			]);
			if (sesion.current !== s) return;
			guardar({
				...base,
				...(h.status === 'fulfilled' && { horario: h.value }),
				...(n.status === 'fulfilled' && { historial: n.value }),
			});
			const fallas = [
				h.status === 'rejected' && 'el horario',
				n.status === 'rejected' && 'las notas',
			].filter(Boolean);
			if (fallas.length) setAviso({ texto: `No se pudo actualizar ${fallas.join(' ni ')}.` });
		} catch (x) {
			registrar('MiUPC', `Error al actualizar: ${(x as Error).message}`);
			if (x instanceof ErrorSesion && !recienAbierta) {
				sesion.current = null;
				setAcceso('silencioso');
			} else setAviso({ texto: (x as Error).message, entrar: x instanceof ErrorSesion });
		} finally {
			setCargando(false);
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

	const comprobar = async () => {
		const actual = await versionActual();
		return { actual, encontrada: await consultarActualizacion(actual) };
	};

	const aplicarResultado = (actual: { version: string }, encontrada: Actualizacion | null) => {
		setVersionApp(actual.version);
		Storage.setItemSync(CLAVE_ACT_REVISADO, String(Date.now()));
		setNuevaVersion(encontrada);
	};

	const buscarActualizacion = async () => {
		if (buscandoAct || progresoAct !== null) return;
		setBuscandoAct(true);
		try {
			const { actual, encontrada } = await comprobar();
			aplicarResultado(actual, encontrada);
			if (encontrada) {
				Storage.removeItemSync(CLAVE_ACT_OMITIDA);
				setActOmitida(null);
			} else {
				avisar(
					'Mi UPC está al día',
					`Ya tienes la versión más reciente (${actual.version}).`,
					[{ text: 'Aceptar' }]
				);
			}
		} catch (err) {
			avisar(
				'No se pudo revisar',
				(err as Error).message || 'Revisa tu conexión a internet e inténtalo de nuevo.',
				[{ text: 'Aceptar' }]
			);
		} finally {
			setBuscandoAct(false);
		}
	};

	useEffect(() => {
		if (introActiva) return;
		let guardadas: { version?: string; notas?: string } = {};
		try {
			guardadas = JSON.parse(Storage.getItemSync(CLAVE_NOVEDADES) ?? '{}');
		} catch {}
		const vista = Storage.getItemSync(CLAVE_VERSION_VISTA);
		const marcarVista = () => {
			Storage.removeItemSync(CLAVE_NOVEDADES);
			Storage.setItemSync(CLAVE_VERSION_VISTA, versionApp);
		};
		const mostrar = (notas: string) => {
			const { resumen, puntos } = leerNovedades(notas);
			avisar(
				`Mi UPC ${versionApp}`,
				resumen || `Ya tienes la versión ${versionApp}.`,
				[{ text: 'Aceptar', onPress: marcarVista }],
				{ fijo: true, puntos }
			);
		};
		// Si la instalación se canceló, la versión no coincide y se espera a la próxima.
		if (guardadas.version === versionApp) {
			novedadesMostradas.current = true;
			mostrar(guardadas.notas ?? '');
			return;
		}
		if (vista === versionApp) return;
		// Instalación nueva (sin versión anterior ni sesión) o Nightly: sin aviso.
		if ((!vista && !guardados()) || appJson.expo.name !== 'Mi UPC') {
			marcarVista();
			return;
		}
		// Actualizada sin notas guardadas: desde una versión que no las guardaba o con el APK a mano.
		novedadesMostradas.current = true;
		let cancelado = false;
		void consultarNotas(versionApp).then((notas) => {
			if (cancelado || notas === null) return; // Sin internet: se intenta en la próxima apertura.
			if (notas) mostrar(notas);
			else marcarVista();
		});
		return () => {
			cancelado = true;
		};
	}, [introActiva, versionApp]);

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
	}, [datos, acceso, introActiva]);

	useEffect(() => {
		void limpiarCacheApk();
		if (!revisionPendiente()) {
			void versionActual().then((v) => setVersionApp(v.version));
			return;
		}
		comprobar()
			.then(({ actual, encontrada }) => aplicarResultado(actual, encontrada))
			.catch(() => {})
			.finally(() => setBuscandoAct(false));
	}, []);

	const instalarActualizacion = async () => {
		if (!nuevaVersion || progresoAct !== null) return;
		if (!soportaInstalacionApk()) {
			avisar(
				`Versión ${nuevaVersion.version} disponible`,
				'La instalación directa funciona en el APK propio de Android. Puedes ver el lanzamiento en GitHub.',
				[
					{ text: 'Cerrar', style: 'cancel' },
					{
						text: 'Ver release',
						onPress: () =>
							setEncima({ titulo: 'ACTUALIZACIÓN', url: URL_RELEASES_WEB }),
					},
				]
			);
			return;
		}
		const permitido = await puedeInstalarApk();
		if (!permitido) {
			avisar(
				'Permiso necesario',
				'Para actualizar Mi UPC, activa "Permitir desde esta fuente" en los ajustes de Android y vuelve aquí.',
				[
					{ text: 'Cancelar', style: 'cancel' },
					{
						text: 'Abrir ajustes',
						onPress: () => {
							void abrirPermisoInstalar();
						},
					},
				]
			);
			return;
		}
		setProgresoAct(0);
		Storage.setItemSync(
			CLAVE_NOVEDADES,
			JSON.stringify({ version: nuevaVersion.version, notas: nuevaVersion.notas })
		);
		try {
			await descargarEInstalarApk(nuevaVersion.urlApk, nuevaVersion.sha256, setProgresoAct);
		} catch (err) {
			avisar(
				'No se pudo actualizar',
				(err as Error).message || 'Inténtalo de nuevo más tarde.',
				[{ text: 'Aceptar' }]
			);
		} finally {
			setProgresoAct(null);
		}
	};

	const omitirActualizacion = () => {
		if (!nuevaVersion) return;
		Storage.setItemSync(CLAVE_ACT_OMITIDA, nuevaVersion.etiqueta);
		setActOmitida(nuevaVersion.etiqueta);
	};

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
	}, [acceso]);

	// El botón atrás vuelve primero a Inicio. El TIU y las páginas tienen su propio botón atrás, que va antes que este.
	useEffect(() => {
		if (!datos || seccion === 'Inicio') return;
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			setSeccion('Inicio');
			return true;
		});
		return () => atras.remove();
	}, [datos, seccion]);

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
						setPruebaFoto(null);
						setAvisoFoto(null);
						Storage.removeItemSync(CLAVE);
						if (datos) {
							// La foto del TIU se queda: va con el código del alumno, así que otra cuenta no la ve.
							borrarCursos(datos.alumno.codUsuario);
							Storage.setItemSync(CLAVE_CUENTA, datos.alumno.codUsuario);
						}
						setAcceso(null);
						setAviso(null);
						setSeccion('Inicio');
						setDatos(null);
					},
				},
			]
		);

	// Las cookies de Microsoft se conservan al cerrar sesión (guardan el "no volver a preguntar"); por eso se exige la contraseña.
	const cuenta = datos ? null : Storage.getItemSync(CLAVE_CUENTA);
	const panelAcceso = acceso && (
		<Acceso
			key={acceso}
			silencioso={acceso === 'silencioso'}
			pedirClave={!!cuenta}
			codigo={datos?.alumno.codUsuario ?? cuenta ?? undefined}
			onListo={(s) => {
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
				registrar('Acceso', `Error (${motivo}): ${mensaje}`);
				setAcceso(null);
				setAviso({ texto: mensaje, entrar: motivo === 'sesion' });
			}}
		/>
	);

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
					) : !datos ? (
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
							{!encima && (
								<View style={[e.fila, s.barra]}>
									<View style={s.todo}>
										<Text
											style={s.titulo}
											numberOfLines={1}
											accessibilityRole="header"
										>
											{seccion === 'Inicio'
												? `Hola, ${primerNombre(datos.alumno.nombre)}`
												: seccion}
										</Text>
										<Text style={e.suave}>
											{seccion === 'Cursos'
												? 'Tu aula virtual de Blackboard'
												: cargando || acceso
													? 'Actualizando…'
													: `Actualizado ${cuando(datos.comprobado)}`}
										</Text>
									</View>
									{/* Cursos tiene su propia hora y su propio botón: viene de otro servidor. */}
									{seccion !== 'Cursos' && (
										<Pressable
											onPress={refrescar}
											hitSlop={12}
											accessibilityRole="button"
										>
											<Text style={s.enlace}>Actualizar</Text>
										</Pressable>
									)}
								</View>
							)}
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
							{encima !== 'TIU' && avisoDatos}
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
									onVolver={() => setEncima(null)}
								/>
							) : encima && 'curso' in encima ? (
								<Curso
									alumno={datos.alumno}
									curso={encima.curso}
									onVolver={() => setEncima(null)}
								/>
							) : encima ? (
								<PaginaWeb {...encima} onVolver={() => setEncima(null)} />
							) : (
								<>
									<View style={[s.todo, s.seccion]}>
										{seccion === 'Inicio' && <Horario datos={datos.horario} />}
										{seccion === 'Cursos' && (
											<Cursos
												alumno={datos.alumno}
												onCurso={(curso) => setEncima({ curso })}
											/>
										)}
										{seccion === 'Académico' && (
											<Notas
												key={datos.historial ? 1 : 0}
												programas={datos.historial}
											/>
										)}
										{seccion === 'Perfil' && (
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
												onPagina={setEncima}
												onSalir={salir}
											/>
										)}
									</View>
									<Menu
										seccion={seccion}
										onSeccion={setSeccion}
										onTiu={() => {
											setEncima('TIU');
											alVolver.current();
										}}
									/>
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
		todo: { flex: 1 },
		cancelar: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' },
		enlace: { fontFamily: F.editorial, color: C.rojo, fontSize: 15, fontWeight: '600' },
		barra: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, gap: 20 },
		titulo: {
			fontFamily: F.editorial,
			fontSize: 24,
			lineHeight: 31,
			fontWeight: '700',
			letterSpacing: -0.4,
			color: C.texto,
		},
		aviso: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.aviso },
		seccion: { marginBottom: ALTO_MENU },
		oculto: { position: 'absolute', width: 1, height: 1, opacity: 0 },
	})
);
