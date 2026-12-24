import { BlurTargetView } from 'expo-blur';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ConAnimaciones, Entrada, Sentido } from '../diseno/animacion';
import { AvisoBreve } from '../diseno/AvisoBreve';
import { Dialogos } from '../diseno/Dialogos';
import { Escena } from '../diseno/Escena';
import { Guiado } from '../diseno/foco';
import { Lienzo } from '../diseno/Lienzo';
import { Menu, Niebla, SECCIONES } from '../diseno/Menu';
import { OndaTema } from '../diseno/OndaTema';
import { AltoMensaje, Encabezado } from '../diseno/Pantalla';
import { barrasDe, Modo } from '../diseno/tema';
import { CursosConocidos } from '../diseno/tonos';
import { avisarToque } from '../diseno/toques';
import { Guia } from '../guias/Guia';
import { conEjemplo, guiaDe } from '../guias/guias';
import { useGuia } from '../guias/useGuia';
import { ConNavidad } from '../navidad/ajuste';
import { useAvisoNavidad } from '../navidad/useAvisoNavidad';
import { AulaDeCursos, AulaDeEjemplo } from '../pantallas/cursos/AulaDeCursos';
import { AnimacionEntrada, INICIO_ENTRADA } from '../pantallas/entrada/AnimacionEntrada';
import { Bienvenida } from '../pantallas/entrada/Bienvenida';
import { Cargando } from '../pantallas/inicio/Cargando';
import { Estrenada } from '../pantallas/perfil/Estrenada';
import { Tiu } from '../pantallas/tiu/Tiu';
import { prepararIcono } from '../telefono/iconosNativo';
import { contar, leerNotas } from '../telefono/actualizador';
import { cursosConocidos } from '../upc/ciclo';
import { horarioCompleto, type Datos } from '../upc/datosLocales';
import { Abierto } from './Abierto';
import { AvisoNota } from './AvisoNota';
import { Crece } from './Crece';
import { Franja, useAbajoFranja, type Mensaje } from './Franja';
import { MiniLogo } from './MiniLogo';
import { Secciones } from './Secciones';
import { useActualizaciones, type Actualizaciones } from './useActualizaciones';
import { useAjustes, type Ajustes } from './useAjustes';
import { useAvisoTocado } from './useAvisoTocado';
import { useFuentes } from './useFuentes';
import { useNavegacion, type Encima } from './useNavegacion';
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
	useAvisoTocado(!!datos, navegacion, (descargar) => {
		if (datos) navegacion.abrir('Versiones');
		// Sin sesión no hay pantalla que lo cuente: se descarga y pregunta al final.
		if (descargar || !datos) actualizaciones.ponerseAlDia();
		else actualizaciones.buscar();
	});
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
			<AulaDeCursos
				key={datos.alumno.codUsuario}
				datos={datos}
				enCursos={navegacion.seccion === 'Cursos' && !navegacion.encima}
				onClasesIngles={sesion.guardarClasesIngles}
			>
				<ConDatos
					datos={datos}
					sesion={sesion}
					ajustes={ajustes}
					actualizaciones={actualizaciones}
					navegacion={navegacion}
				/>
			</AulaDeCursos>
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
						<SafeAreaProvider onTouchStart={avisarToque}>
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
	const { alumno } = datos;
	const { encima, seccion, curso, sentido, irA, abrir, volver } = navegacion;
	const anima = useContext(ConAnimaciones);
	/** La animación de entrada va sola: el aviso espera a que termine. */
	const entrando = !!useContext(Entrada);
	const abajo = useAbajoFranja();
	const [creciendo, setCreciendo] = useState(false);
	const { estreno, cerrarEstreno } = actualizaciones;
	const tutorial = useGuia(datos, navegacion, !entrando && !estreno);
	const { guia } = tutorial;
	const suyos = { ...datos, horario: horarioCompleto(datos) };
	const completos = guia?.ejemplo ? conEjemplo(suyos, new Date()) : suyos;
	const enCurso = seccion === 'Cursos' && !!curso;
	const conMenu = estreno
		? false
		: encima
			? encima === 'Horario' || encima === 'Semana'
			: !enCurso;
	// En Inicio, la falta de internet ya se avisa arriba.
	const falla = sesion.falla?.sinRed && seccion === 'Inicio' && !encima ? null : sesion.falla;
	const mensaje =
		conMenu && !entrando && !guia
			? mensajeDe(falla, sesion, actualizaciones, () => {
					if (anima) setCreciendo(true);
					abrir('Versiones');
				})
			: null;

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
		<CursosConocidos.Provider
			value={cursosConocidos(completos.ciclo?.cursos, completos.horario?.clases)}
		>
			<BlurTargetView ref={detras} style={s.todo}>
				{/* En un tutorial las pantallas aparecen ya en su sitio: solo se mueve el borde. */}
				<ConAnimaciones.Provider value={anima && !guia}>
					<Guiado.Provider
						value={guia ? (guiaDe(guia.id).pasos[guia.paso]?.en.curso ?? null) : null}
					>
						<AulaDeEjemplo activa={!!guia?.ejemplo}>
							<Lienzo>
								<Sentido.Provider value={sentido}>
									<AltoMensaje.Provider value={mensaje ? 80 : 0}>
										{estreno ? (
											<Estrenada
												estreno={estreno}
												onCerrar={cerrarEstreno}
												onIr={(destino) => {
													cerrarEstreno();
													const s = SECCIONES.find((x) => x === destino);
													if (s) irA(s);
													else abrir(destino as Encima);
												}}
											/>
										) : encima ? (
											<Abierto
												que={encima}
												datos={completos}
												sesion={sesion}
												ajustes={ajustes}
												actualizaciones={actualizaciones}
												navegacion={navegacion}
												onTutorial={tutorial.empezar}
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
						</AulaDeEjemplo>
					</Guiado.Provider>
				</ConAnimaciones.Provider>
			</BlurTargetView>
			{conMenu && !entrando && <Niebla />}
			{mensaje && <Franja key={mensaje.dibujo ? 'version' : 'falla'} {...mensaje} />}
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
			{creciendo && <Crece abajo={abajo} onFin={() => setCreciendo(false)} />}
			{/* Aparece con la primera lista, para no anunciar como nuevas las que ya estaban. */}
			{datos.notasNuevas && !guia && (
				<AvisoNota notas={datos.notasNuevas} onAbrir={(nombre) => irA('Cursos', nombre)} />
			)}
			<Oculto>{sesion.panelAcceso}</Oculto>
			{guia && (
				<Guia
					en={guia}
					sigue={tutorial.sigue}
					onSiguiente={tutorial.siguiente}
					onAtras={tutorial.atras}
					onSalir={tutorial.salir}
					onSeguir={({ id }) => tutorial.empezar(id, guia.desdeLista)}
				/>
			)}
		</CursosConocidos.Provider>
	);
}

/** Primero lo que falló y después la versión nueva. */
function mensajeDe(
	falla: Falla | null,
	sesion: Sesion,
	{ nueva, omitida, progreso, falta, cortada, lista, omitir }: Actualizaciones,
	onVersiones: () => void
): Mensaje | null {
	if (falla)
		return {
			texto: falla.texto,
			acciones: [
				...(falla.entrar ? [{ texto: 'Entrar', onPress: sesion.entrar }] : []),
				{ texto: 'Cerrar', onPress: sesion.cerrarFalla },
			],
		};
	if (!nueva) return null;
	const ver = { texto: 'Ver', onPress: onVersiones };
	if (progreso !== null)
		return {
			texto: `Descargando la ${nueva.version}`,
			detalle: [`${progreso} %`, falta].filter(Boolean).join(', '),
			dibujo: <MiniLogo parte={progreso / 100} />,
			acciones: [ver],
		};
	// Dejarla para después también vale si ya se descargó.
	if (omitida === nueva.etiqueta) return null;
	if (lista)
		return {
			texto: `La ${nueva.version} está lista`,
			detalle: 'Tarda unos segundos',
			dibujo: <MiniLogo parte={1} listo />,
			acciones: [{ texto: 'Instalar', onPress: onVersiones }],
			onCerrar: omitir,
		};
	if (cortada !== null)
		return {
			texto: 'Se cortó la descarga',
			detalle: `Iba en ${cortada} %`,
			dibujo: <MiniLogo parte={cortada / 100} />,
			acciones: [ver],
			onCerrar: omitir,
		};
	return {
		texto: `Ya salió la ${nueva.version}`,
		detalle: contar([leerNotas(nueva.notas)]) || 'Mira qué trae',
		dibujo: <MiniLogo parte={0} />,
		acciones: [ver],
		onCerrar: omitir,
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
