import { useContext, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { type CursoAula } from '../../aula/blackboard';
import { ConAnimaciones } from '../../diseno/animacion';
import { Cuenta } from '../../diseno/Cuenta';
import { Escena } from '../../diseno/Escena';
import { Blanco } from '../../diseno/foco';
import { Pantalla, type Refresco } from '../../diseno/Pantalla';
import {
	Barra,
	CheckDibujado,
	CuadroCurso,
	Fila,
	Lista,
	SignoCurso,
	Vacio,
} from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ColoresPara, useTonoCurso } from '../../diseno/tonos';
import { useAhora } from '../../telefono/useAhora';
import {
	cicloDe,
	cierreDe,
	clasesDe,
	cursosDeAhora,
	enOrden,
	enPuntos,
	esIngles,
	evaluadoDe,
	lugarDe,
	mismoCurso,
	NOTA_APROBATORIA,
	promedio,
	proximaClase,
	quedaDetalle,
	estadoFinal,
	inglesSeVe,
	type Cierre,
	type CursoCiclo,
} from '../../upc/ciclo';
import { type Companero } from '../../upc/companeros';
import { type Datos } from '../../upc/datosLocales';
import { inglesDeAhora } from '../../upc/ingles';
import { aIso, deIso, sumarDias, type Clase } from '../../upc/miupc';
import { useCursosDelAula } from './AulaDeCursos';
import { type Origen } from './CursoAbierto';
import { InglesAbierto } from './InglesAbierto';
import { CursoAbierto } from './CursoAbierto';

/** Cursos de este ciclo. Los datos vienen de Mi UPC y el contenido, del aula virtual. */
export function Cursos({
	datos,
	refresco,
	elegido,
	leerCompaneros,
	onElegir,
	onContenido,
}: {
	datos: Datos;
	refresco: Refresco;
	/** Nombre del curso abierto; sin él se ve la lista. */
	elegido: string | null;
	leerCompaneros: (c: CursoCiclo) => Promise<Companero[]>;
	onElegir: (nombre: string | null) => void;
	onContenido: (c: CursoAula) => void;
}) {
	const { aula: delAula, leyendo, error, entrar, contactos } = useCursosDelAula();
	/** Dónde estaba la tarjeta que se tocó, para que crezca desde ahí. */
	const [origen, setOrigen] = useState<Origen | null>(null);
	const ahora = useAhora();
	const malla = datos.ciclo?.situacion?.malla;
	const aula = enOrden(delAula, malla);
	const ingles = inglesDeAhora(datos.ingles, aula);
	/** Las clases de inglés llegan del aula virtual, después que las demás. */
	const buscandoClases = leyendo || !!contactos?.companeros.leyendo;
	const { horario, historial } = datos;
	const cierre = (c: CursoCiclo) => cierreDe(c, clasesDe(c, horario), ahora, historial);
	const { cursos: inscritos, terminado } = cursosDeAhora(datos, ahora);
	const conIngles =
		ingles && inglesSeVe(clasesDe(ingles, horario), cierre(ingles), inscritos, horario, ahora);
	const cursos = enOrden([...inscritos, ...(conIngles ? [ingles] : [])], malla);
	/** También los que ya pasaron: siguen en el aula virtual, pero no son cursos sueltos. */
	const deMiUpc = datos.ciclo?.cursos ?? [];
	const sueltos = terminado
		? []
		: aula.filter(
				(a) => !esIngles(a.nombre) && !deMiUpc.some((c) => mismoCurso(c.nombre, a.nombre))
			);
	const periodo = cursos.find((c) => c.periodo && !esIngles(c.nombre))?.periodo;
	const abierto = cursos.find((c) => elegido && mismoCurso(c.nombre, elegido));
	const contenido = abierto && aula.find((a) => mismoCurso(a.nombre, abierto.nombre));
	const comunes = {
		alumno: datos.alumno,
		leerCompaneros,
		buscandoClases: !!abierto && esIngles(abierto.nombre) && buscandoClases,
		origen,
		clases: abierto ? clasesDe(abierto, horario) : null,
		cierre: abierto ? cierre(abierto) : null,
		queda: quedaDetalle(inscritos.filter(cierre)),
		leyendo,
		error,
		onVolver: () => {
			setOrigen(null);
			onElegir(null);
		},
		onEntrar: entrar,
		onContenido,
	};

	return (
		<View style={{ flex: 1 }}>
			<ColoresPara cursos={cursos.map((c) => c.nombre)}>
				{abierto ? (
					// Con el aula virtual, inglés suma docente, asistencia y compañeros.
					esIngles(abierto.nombre) && contenido ? (
						<InglesAbierto
							{...comunes}
							key={contenido.id}
							curso={abierto}
							contenido={contenido}
							contactos={contactos?.id === contenido.id ? contactos : undefined}
						/>
					) : (
						<CursoAbierto
							{...comunes}
							key={abierto.codigo}
							curso={abierto}
							contenido={contenido}
						/>
					)
				) : (
					<Pantalla
						titulo="Tus cursos"
						derecha={!!periodo && <T c="suave">Ciclo {cicloDe(periodo)}</T>}
						refresco={refresco}
					>
						{cursos.length > 0 && (
							<View style={{ gap: 12 }}>
								{cursos.map((c) => (
									<Blanco key={c.codigo} n={`curso:${c.nombre}`}>
										<TarjetaCurso
											curso={c}
											cierre={cierre(c)}
											cuando={
												cuandoToca(clasesDe(c, horario), ahora) ??
												(esIngles(c.nombre) && buscandoClases
													? 'Buscando tus clases…'
													: null)
											}
											onAbrir={(desde) => {
												setOrigen(desde);
												onElegir(c.nombre);
											}}
										/>
									</Blanco>
								))}
							</View>
						)}
						{sueltos.length > 0 && (
							<Lista>
								{sueltos.map((a) => (
									<Fila
										key={a.id}
										izquierda={<CuadroCurso curso={a.nombre} />}
										titulo={a.nombre}
										sub={
											a.detalle ||
											(cursos.length
												? 'Solo en el aula virtual'
												: 'Contenido del curso')
										}
										onPress={() => onContenido(a)}
									/>
								))}
							</Lista>
						)}
						{terminado && !cursos.length && (
							<Escena
								dibujo="libros"
								titulo="Ciclo terminado"
								texto="Cuando empiece el próximo, tus cursos aparecerán aquí. Tus notas finales están en Académico."
							/>
						)}
						{!terminado && !cursos.length && !sueltos.length && (
							<Vacio>
								{refresco.cargando || leyendo
									? 'Buscando tus cursos…'
									: 'Todavía no se pudieron leer tus cursos.'}
							</Vacio>
						)}
					</Pantalla>
				)}
			</ColoresPara>
		</View>
	);
}

const CORTOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const TERMINADAS = 'Clases terminadas';
/** "Hoy 10:00, A-304", "Lunes 09:00, C-201" o que ya no quedan. */
function cuandoToca(clases: Clase[] | null, ahora: Date) {
	if (!clases) return null;
	const p = proximaClase(clases, ahora);
	if (!p) return clases.length ? TERMINADAS : 'Sin horario fijo';
	const { fecha, inicio, examen } = p.clase;
	const hoy = aIso(ahora);
	const dia =
		fecha === hoy
			? 'Hoy'
			: fecha === sumarDias(hoy, 1)
				? 'Mañana'
				: CORTOS[deIso(fecha).getDay()];
	return `${examen ? 'Examen: ' : ''}${dia} ${inicio}, ${p.clase.aula ?? lugarDe(p.clase)}`;
}

/** La tarjeta del color del curso: cuándo toca, cuánto se evaluó y cómo va. */
function TarjetaCurso({
	curso: c,
	cierre,
	cuando,
	onAbrir,
}: {
	curso: CursoCiclo;
	/** Ya terminó: manda su nota final. */
	cierre: Cierre | null;
	/** `null` si no se sabe. */
	cuando: string | null;
	onAbrir: (desde: Origen) => void;
}) {
	const { s } = useEstilos(estilos);
	const tono = useTonoCurso()(c.nombre);
	const notas = c.notas ?? [];
	const { va } = promedio(notas, NOTA_APROBATORIA);
	const parte = evaluadoDe(notas);
	const evaluado = `${Math.round(parte * 100)} % evaluado`;
	const tarjeta = useRef<ComponentRef<typeof View>>(null);
	const levanta = useSeLevanta(cierre?.nota ?? va);
	return (
		<Animated.View style={{ transform: [{ scale: levanta }] }}>
			<Pressable
				ref={tarjeta}
				onPress={() =>
					tarjeta.current?.measureInWindow((_x, y, _ancho, alto) => onAbrir({ y, alto }))
				}
				style={({ pressed }) => [
					s.curso,
					!!cierre && s.cerrado,
					tono.tarjeta,
					pressed && s.presionado,
				]}
				accessibilityRole="button"
				accessibilityLabel={
					cierre
						? `${c.nombre}. ${estadoFinal(cierre)}, nota final ${enPuntos(cierre.nota)}`
						: `${c.nombre}. ${cuando ? `${cuando}. ` : ''}${va === null ? 'Sin notas todavía' : `Va en ${enPuntos(va)}, ${evaluado}`}`
				}
			>
				<View style={[s.circulo, { backgroundColor: tono.circulo }]}>
					<SignoCurso curso={c.nombre} color={tono.sobreFuerte} tam={29} />
				</View>
				<View style={s.todo}>
					<T l="tarjeta" color={tono.sobre} numberOfLines={2}>
						{c.nombre}
					</T>
					{cierre ? (
						<View style={s.cuando}>
							{cierre.aprobado && <CheckDibujado color={tono.sobreSuave} />}
							<T l="detalle" color={tono.sobreSuave}>
								{estadoFinal(cierre)}
							</T>
						</View>
					) : (
						<>
							{!!cuando && (
								<View style={s.cuando}>
									{cuando === TERMINADAS && (
										<CheckDibujado color={tono.sobreSuave} />
									)}
									<T l="detalle" color={tono.sobreSuave}>
										{cuando}
									</T>
								</View>
							)}
							<View style={s.evaluado}>
								<Barra
									parte={parte}
									desdeCero
									color={tono.cifra}
									via={tono.via}
									style={s.barra}
								/>
								<T l="chico" color={tono.sobreSuave}>
									{evaluado}
								</T>
							</View>
						</>
					)}
				</View>
				{cierre ? (
					<View style={s.final}>
						<T l="chico" color={tono.sobreSuave} maxFontSizeMultiplier={1}>
							Nota final
						</T>
						<T l="pantalla" color={tono.cifra} maxFontSizeMultiplier={1.2}>
							{enPuntos(cierre.nota)}
						</T>
					</View>
				) : va === null ? (
					<T l="detalle" color={tono.sobreSuave}>
						Sin notas
					</T>
				) : (
					<Cuenta
						valor={va}
						l="pantalla"
						color={tono.cifra}
						maxFontSizeMultiplier={1.2}
					/>
				)}
			</Pressable>
		</Animated.View>
	);
}

/** La tarjeta da un salto si su nota cambia mientras la ves. */
function useSeLevanta(nota: number | null) {
	const anima = useContext(ConAnimaciones);
	const [salto] = useState(() => new Animated.Value(0));
	const anterior = useRef(nota);
	useEffect(() => {
		if (anterior.current === nota) return;
		anterior.current = nota;
		if (!anima) return;
		salto.setValue(0);
		Animated.timing(salto, { toValue: 1, duration: 1500, useNativeDriver: true }).start();
	}, [nota, anima, salto]);
	return salto.interpolate({
		inputRange: [0, 0.2, 0.75, 1],
		outputRange: [1, 1.045, 1.045, 1],
	});
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		presionado: { opacity: 0.75 },
		curso: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 14,
			minHeight: 114,
			paddingVertical: 16,
			paddingLeft: 18,
			paddingRight: 20,
			borderRadius: 28,
		},
		cerrado: { minHeight: 96, paddingVertical: 12 },
		final: { alignItems: 'flex-end' },
		circulo: {
			width: 54,
			height: 54,
			borderRadius: 27,
			alignItems: 'center',
			justifyContent: 'center',
		},
		cuando: { flexDirection: 'row', alignItems: 'center', gap: 6 },
		evaluado: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
		// Con letra grande se encoge la barra, no el texto.
		barra: { flex: 1, maxWidth: 76 },
	})
);
