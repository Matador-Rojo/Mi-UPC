import { useContext, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { aCursos, LEER_CURSOS, type CursoAula } from '../../aula/blackboard';
import { useLectura } from '../../aula/useLectura';
import { ConAnimaciones } from '../../diseno/animacion';
import { Cuenta } from '../../diseno/Cuenta';
import { Pantalla, type Refresco } from '../../diseno/Pantalla';
import { Barra, CuadroCurso, Fila, Lista, SignoCurso, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import { useAhora } from '../../telefono/useAhora';
import {
	cicloDe,
	enOrden,
	evaluadoDe,
	lugarDe,
	mismoCurso,
	NOTA_APROBATORIA,
	promedio,
	proximaClase,
	type CursoCiclo,
} from '../../upc/ciclo';
import { type Companero } from '../../upc/companeros';
import { type Datos } from '../../upc/datosLocales';
import { aIso, deIso, sumarDias, type Clase } from '../../upc/miupc';
import { CursoAbierto, type Origen } from './CursoAbierto';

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
	// Primero en silencio; si el alumno pide el contenido y falta entrar, se le muestra la página de Microsoft.
	const [enSilencio, setEnSilencio] = useState(true);
	const { guardado, leyendo, error, leer, lector } = useLectura({
		alumno: datos.alumno,
		de: 'lista',
		guion: LEER_CURSOS,
		convertir: (x) => aCursos(x as Parameters<typeof aCursos>[0]),
		enSilencio,
	});
	/** Dónde estaba la tarjeta que se tocó, para que crezca desde ahí. */
	const [origen, setOrigen] = useState<Origen | null>(null);
	const ahora = useAhora();
	const malla = datos.ciclo?.situacion?.malla;
	const aula = enOrden(guardado?.datos.filter((c) => c.grupo === 'Este ciclo') ?? [], malla);
	const cursos = enOrden(datos.ciclo?.cursos ?? [], malla);
	const sueltos = aula.filter((a) => !cursos.some((c) => mismoCurso(c.nombre, a.nombre)));
	const periodo = cursos.find((c) => c.periodo)?.periodo;
	const abierto = cursos.find((c) => elegido && mismoCurso(c.nombre, elegido));
	const clasesDe = (c: CursoCiclo) =>
		datos.horario?.clases.filter((x) => mismoCurso(x.curso, c.nombre)) ?? [];

	return (
		<View style={{ flex: 1 }}>
			{abierto ? (
				<CursoAbierto
					key={abierto.codigo}
					leerCompaneros={leerCompaneros}
					curso={abierto}
					origen={origen}
					clases={clasesDe(abierto)}
					contenido={aula.find((a) => mismoCurso(a.nombre, abierto.nombre))}
					leyendo={leyendo}
					error={error}
					onVolver={() => {
						setOrigen(null);
						onElegir(null);
					}}
					onEntrar={() => {
						setEnSilencio(false);
						leer();
					}}
					onContenido={onContenido}
				/>
			) : (
				<Pantalla
					titulo="Tus cursos"
					derecha={!!periodo && <T c="suave">Ciclo {cicloDe(periodo)}</T>}
					refresco={refresco}
				>
					{cursos.length > 0 && (
						<View style={{ gap: 12 }}>
							{cursos.map((c) => (
								<TarjetaCurso
									key={c.codigo}
									curso={c}
									cuando={cuandoToca(clasesDe(c), ahora)}
									onAbrir={(desde) => {
										setOrigen(desde);
										onElegir(c.nombre);
									}}
								/>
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
					{!cursos.length && !sueltos.length && (
						<Vacio>
							{refresco.cargando || leyendo
								? 'Buscando tus cursos…'
								: 'Todavía no se pudieron leer tus cursos.'}
						</Vacio>
					)}
				</Pantalla>
			)}
			{lector}
		</View>
	);
}

const CORTOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
/** "Hoy 10:00, A-304" o "Lunes 09:00, C-201". */
function cuandoToca(clases: Clase[], ahora: Date) {
	const p = proximaClase(clases, ahora);
	if (!p) return 'Sin clases con hora';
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
	cuando,
	onAbrir,
}: {
	curso: CursoCiclo;
	cuando: string;
	onAbrir: (desde: Origen) => void;
}) {
	const { s } = useEstilos(estilos);
	const tono = useTonoCurso()(c.nombre);
	const notas = c.notas ?? [];
	const { va } = promedio(notas, NOTA_APROBATORIA);
	const tarjeta = useRef<ComponentRef<typeof View>>(null);
	const levanta = useSeLevanta(va);
	return (
		<Animated.View style={{ transform: [{ scale: levanta }] }}>
			<Pressable
				ref={tarjeta}
				onPress={() =>
					tarjeta.current?.measureInWindow((_x, y, _ancho, alto) => onAbrir({ y, alto }))
				}
				style={({ pressed }) => [
					s.curso,
					{ backgroundColor: tono.solido },
					pressed && s.presionado,
				]}
				accessibilityRole="button"
				accessibilityLabel={`${c.nombre}. ${cuando}. ${va === null ? 'Sin notas todavía' : `Va en ${va.toFixed(1)}`}`}
			>
				<View style={[s.circulo, { backgroundColor: tono.circulo }]}>
					<SignoCurso curso={c.nombre} color="#FFFFFF" tam={29} />
				</View>
				<View style={s.todo}>
					<T l="tarjeta" color={tono.sobre} numberOfLines={2}>
						{c.nombre}
					</T>
					<T l="detalle" color={tono.sobreSuave}>
						{cuando}
					</T>
					<Barra
						parte={evaluadoDe(notas)}
						color={tono.cifra}
						via={tono.via}
						style={s.barra}
					/>
				</View>
				{va === null ? (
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
		circulo: {
			width: 54,
			height: 54,
			borderRadius: 27,
			alignItems: 'center',
			justifyContent: 'center',
		},
		barra: { marginTop: 11, maxWidth: 170 },
	})
);
