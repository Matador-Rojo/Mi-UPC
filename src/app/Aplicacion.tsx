import { BlurTargetView } from 'expo-blur';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ConAnimaciones, Entrada, Sentido } from '../diseno/animacion';
import { AvisoBreve } from '../diseno/AvisoBreve';
import { Dialogos } from '../diseno/Dialogos';
import { Escena } from '../diseno/Escena';
import { Lienzo } from '../diseno/Lienzo';
import { Menu } from '../diseno/Menu';
import { OndaTema } from '../diseno/OndaTema';
import { AltoMensaje, Encabezado } from '../diseno/Pantalla';
import { barrasDe, Modo } from '../diseno/tema';
import { CursosConocidos } from '../diseno/tonos';
import { ConNavidad } from '../navidad/ajuste';
import { useAvisoNavidad } from '../navidad/useAvisoNavidad';
import { AnimacionEntrada, INICIO_ENTRADA } from '../pantallas/entrada/AnimacionEntrada';
import { Bienvenida } from '../pantallas/entrada/Bienvenida';
import { Cargando } from '../pantallas/inicio/Cargando';
import { Tiu } from '../pantallas/tiu/Tiu';
import { prepararIcono } from '../telefono/iconosNativo';
import { conExamenes, cursosConocidos } from '../upc/ciclo';
import { type Datos } from '../upc/datosLocales';
import { Abierto } from './Abierto';
import { AvisoNota } from './AvisoNota';
import { Franja, type Mensaje } from './Franja';
import { Secciones } from './Secciones';
import { useActualizaciones, type Actualizaciones } from './useActualizaciones';
import { useAjustes, type Ajustes } from './useAjustes';
import { useAvisoTocado } from './useAvisoTocado';
import { useFuentes } from './useFuentes';
import { useNavegacion } from './useNavegacion';
import { usePrimeraVez } from './usePrimeraVez';
import { useSesion, type Falla, type Sesion } from './useSesion';

/** Qué se ve en cada momento: la entrada, la portada, Microsoft o la app con los datos del alumno. */
export function Aplicacion() {
	const ajustes = useAjustes();
	const fuentes = useFuentes();
	const sesion = useSesion();
	const navegacion = useNavegacion();
	const preguntando = usePrimeraVez(fuentes, ajustes);
	const [entrando, setEntrando] = useState(true);
	const [reloj] = useState(() => new Animated.Value(INICIO_ENTRADA));
	const actualizaciones = useActualizaciones(entrando, navegacion.abrir);
	const { datos, falla } = sesion;
	useAvisoTocado(!!datos, navegacion, actualizaciones.ponerseAlDia);
	useAvisoNavidad(
		!!datos && !entrando && !sesion.entrando && !actualizaciones.conNovedades,
		ajustes.modo,
		{ activado: ajustes.navidad, onActivar: () => ajustes.onNavidad(true) }
	);
	const conSesion = !!datos && !sesion.entrando;
	useEffect(() => void prepararIcono(conSesion), [conSesion]);
	const enTiu = !!datos && !sesion.entrando && navegacion.encima === 'TIU';
	// El TIU se ve siempre como el oficial.
	const modo = enTiu ? 'claro' : ajustes.modo;

	let pantalla: ReactNode = null;
	if (sesion.entrando)
		pantalla = (
			<Lienzo>
				<Encabezado titulo="Iniciar sesión" onVolver={sesion.cancelar} />
				{sesion.panelAcceso}
			</Lienzo>
		);
	else if (datos)
		pantalla = (
			<ConDatos
				datos={datos}
				sesion={sesion}
				ajustes={ajustes}
				actualizaciones={actualizaciones}
				navegacion={navegacion}
			/>
		);
	else if (sesion.cargando)
		pantalla = (
			<Lienzo>
				<Cargando />
			</Lienzo>
		);
	else if (falla?.sinRed)
		pantalla = (
			<Lienzo>
				<View style={s.centro}>
					<Escena
						dibujo="sin-internet"
						titulo="Sin internet"
						texto="Conéctate para leer tu horario y tus notas por primera vez."
						boton="Reintentar"
						onBoton={sesion.refresco.onRefrescar}
					/>
				</View>
			</Lienzo>
		);
	else pantalla = <Bienvenida aviso={falla?.texto} cargando={false} onEntrar={sesion.entrar} />;

	return (
		<Modo.Provider value={modo}>
			<ConAnimaciones.Provider value={ajustes.seMueve}>
				<ConNavidad.Provider value={ajustes.navidad && !enTiu}>
					<Entrada.Provider value={entrando ? reloj : null}>
						<SafeAreaProvider>
							<StatusBar style={barrasDe(modo)} />
							{/* Sin esto los botones de Android siguen el modo del teléfono, no el de la app. */}
							<NavigationBar style={barrasDe(modo)} />
							{fuentes && pantalla}
							{sesion.buscadorFoto}
							{entrando && (
								<AnimacionEntrada
									reloj={reloj}
									// Las preguntas salen sobre el logo quieto y la entrada sigue desde ahí.
									listo={fuentes && !preguntando}
									aPortada={!datos && !sesion.entrando}
									conAnimaciones={ajustes.animaciones}
									onTerminar={() => setEntrando(false)}
								/>
							)}
							{ajustes.onda && (
								<OndaTema
									onda={ajustes.onda}
									onCubre={ajustes.onOndaCubre}
									onFin={ajustes.onOndaFin}
								/>
							)}
							<AvisoBreve />
							<Dialogos />
						</SafeAreaProvider>
					</Entrada.Provider>
				</ConNavidad.Provider>
			</ConAnimaciones.Provider>
		</Modo.Provider>
	);
}

/** La app con la sesión iniciada: una sección con su menú, o lo que se abrió encima. */
function ConDatos({
	datos,
	sesion,
	ajustes,
	actualizaciones,
	navegacion,
}: {
	datos: Datos;
	sesion: Sesion;
	ajustes: Ajustes;
	actualizaciones: Actualizaciones;
	navegacion: ReturnType<typeof useNavegacion>;
}) {
	const detras = useRef<ComponentRef<typeof BlurTargetView>>(null);
	const { alumno, ciclo, horario } = datos;
	const completos = { ...datos, horario: conExamenes(horario, ciclo?.examenes) };
	const { encima, seccion, curso, sentido, irA, abrir, volver } = navegacion;
	const enCurso = seccion === 'Cursos' && !!curso;
	const conMenu = encima ? encima === 'Horario' || encima === 'Semana' : !enCurso;
	// En Inicio, la falta de internet ya se avisa arriba.
	const falla = sesion.falla?.sinRed && seccion === 'Inicio' && !encima ? null : sesion.falla;
	const mensaje = conMenu ? mensajeDe(falla, sesion, actualizaciones) : null;

	if (encima === 'TIU')
		return (
			<SafeAreaView style={s.tiu}>
				<Tiu
					key={alumno.codUsuario}
					alumno={alumno}
					foto={sesion.foto.foto}
					comprobado={datos.comprobado}
					comprobacionTiu={datos.comprobacionTiu}
					falla={sesion.falla}
					actualizando={sesion.refresco.cargando}
					onEntrar={sesion.entrar}
					onActualizar={sesion.refresco.onRefrescar}
					onVolver={volver}
				/>
				<Oculto>{sesion.panelAcceso}</Oculto>
			</SafeAreaView>
		);
	return (
		<CursosConocidos.Provider value={cursosConocidos(ciclo?.cursos, horario?.clases)}>
			<BlurTargetView ref={detras} style={s.todo}>
				<Lienzo>
					<Sentido.Provider value={sentido}>
						<AltoMensaje.Provider value={mensaje ? 66 : 0}>
							{encima ? (
								<Abierto
									que={encima}
									datos={completos}
									sesion={sesion}
									ajustes={ajustes}
									actualizaciones={actualizaciones}
									navegacion={navegacion}
								/>
							) : (
								<Secciones
									datos={completos}
									sesion={sesion}
									navegacion={navegacion}
								/>
							)}
						</AltoMensaje.Provider>
					</Sentido.Provider>
				</Lienzo>
			</BlurTargetView>
			{mensaje && <Franja {...mensaje} />}
			<Menu
				seccion={seccion}
				detras={detras}
				oculto={!conMenu}
				onSeccion={irA}
				onTiu={() => {
					abrir('TIU');
					sesion.ponerAlDia();
				}}
			/>
			{/* Aparece con la primera lista, para no anunciar como nuevas las que ya estaban. */}
			{datos.notasNuevas && (
				<AvisoNota notas={datos.notasNuevas} onAbrir={(nombre) => irA('Cursos', nombre)} />
			)}
			<Oculto>{sesion.panelAcceso}</Oculto>
		</CursosConocidos.Provider>
	);
}

/** Primero lo que falló y después la versión nueva. */
function mensajeDe(
	falla: Falla | null,
	sesion: Sesion,
	{ nueva, omitida, progreso, omitir, instalar }: Actualizaciones
): Mensaje | null {
	if (falla)
		return {
			texto: falla.texto,
			acciones: [
				...(falla.entrar ? [{ texto: 'Entrar', onPress: sesion.entrar }] : []),
				{ texto: 'Cerrar', onPress: sesion.cerrarFalla },
			],
		};
	if (!nueva || omitida === nueva.etiqueta) return null;
	return progreso !== null
		? { texto: `Descargando Mi UPC ${nueva.version}… ${progreso}%`, acciones: [] }
		: {
				texto: `Ya salió la ${nueva.version}`,
				acciones: [
					{ texto: 'Ahora no', onPress: omitir },
					{ texto: 'Actualizar', onPress: instalar },
				],
			};
}

/** La página de Microsoft renueva la sesión sin verse. */
function Oculto({ children }: { children: ReactNode }) {
	return (
		<View style={s.oculto} pointerEvents="none">
			{children}
		</View>
	);
}

const s = StyleSheet.create({
	todo: { flex: 1 },
	centro: { flex: 1, justifyContent: 'center' },
	tiu: { flex: 1, backgroundColor: '#F9FAFF' },
	oculto: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
