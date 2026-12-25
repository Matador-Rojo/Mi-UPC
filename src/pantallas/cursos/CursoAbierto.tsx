import { useContext, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { type CursoAula } from '../../aula/blackboard';
import { ConAnimaciones, rebote } from '../../diseno/animacion';
import { Cuenta } from '../../diseno/Cuenta';
import { Escena } from '../../diseno/Escena';
import { Blanco, Guiado } from '../../diseno/foco';
import { type NombreIcono } from '../../diseno/Icono';
import { iconoDeCurso } from '../../diseno/iconosCurso';
import { L } from '../../diseno/letras';
import { Subpantalla } from '../../diseno/Pantalla';
import { Barra, Boton, CheckDibujado, Redondo, Segmentos, SignoCurso } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import {
	estadoFinal,
	evaluadoDe,
	esIngles,
	NOTA_APROBATORIA,
	promedio,
	type Cierre,
	type CursoCiclo,
} from '../../upc/ciclo';
import { claveCurso, type Companero } from '../../upc/companeros';
import { companerosGuardados } from '../../upc/datosLocales';
import { type Alumno, type Clase } from '../../upc/miupc';
import { Asistencia } from './Asistencia';
import { AsistenciaIngles } from './AsistenciaIngles';
import { type ListaCompaneros } from './AulaDeCursos';
import { Companeros } from './Companeros';
import { Ficha } from './Ficha';
import { HorarioCurso } from './HorarioCurso';
import { NotasCurso } from './NotasCurso';

/** En qué altura de la pantalla estaba la tarjeta que se tocó y cuánto medía. */
export type Origen = { y: number; alto: number };

/** Cortados por abajo no se reconocen. */
const SIN_CORTAR: NombreIcono[] = ['sigma', 'lightbulb', 'magnifying-glass'];

type Parte = 'notas' | 'horario' | 'asistencia';
const PARTES: [Parte, string][] = [
	['notas', 'Notas'],
	['horario', 'Horario'],
	['asistencia', 'Asistencia'],
];

export type PropsCurso = {
	alumno: Alumno;
	leerCompaneros: (c: CursoCiclo) => Promise<Companero[]>;
	companerosPreparados?: ListaCompaneros;
	curso: CursoCiclo;
	/** Sin él, el curso se abrió desde otra pantalla. */
	origen: Origen | null;
	/** `null` si no se sabe cuándo toca. */
	clases: Clase[] | null;
	/** `null` si el curso sigue. */
	cierre: Cierre | null;
	/** Qué guardan los demás cursos cerrados: inglés muestra lo mismo que ellos. */
	queda: { notas: boolean; faltas: boolean };
	contenido?: CursoAula;
	leyendo: boolean;
	error: string | null;
	/** Por qué todavía no hay asistencia de inglés. */
	avisoAsistencia?: string | null;
	/** Las clases de inglés todavía se están leyendo del aula. */
	buscandoClases?: boolean;
	onVolver: () => void;
	onEntrar: () => void;
	onContenido: (c: CursoAula) => void;
};

/** Todo lo de un curso: cómo vas, su contenido, sus notas, cuándo toca y tus faltas. */
export function CursoAbierto({
	alumno,
	leerCompaneros,
	companerosPreparados,
	curso: c,
	origen,
	clases,
	cierre,
	queda,
	contenido,
	leyendo,
	error,
	avisoAsistencia,
	buscandoClases,
	onVolver,
	onEntrar,
	onContenido,
}: PropsCurso) {
	const [elegida, setParte] = useState<Parte>('notas');
	const guiado = useContext(Guiado);
	const parte = !guiado ? elegida : guiado === 'asistencia' ? guiado : 'notas';
	const [conCompaneros, setConCompaneros] = useState(false);
	const ingles = esIngles(c.nombre);
	const hayNotas = !!c.notas?.some((n) => n.nota !== null) && (!ingles || queda.notas);
	const hayFaltas = ingles ? queda.faltas : !!c.faltas;
	if (conCompaneros)
		return (
			<Companeros
				curso={c}
				leer={leerCompaneros}
				guardados={companerosGuardados(alumno.codUsuario, claveCurso(c))?.todos ?? []}
				preparados={companerosPreparados}
				onVolver={() => setConCompaneros(false)}
			/>
		);
	return (
		<Subpantalla
			titulo={c.nombre}
			sub={c.modalidad ?? undefined}
			derecha={
				<Redondo
					icono="users-three"
					etiqueta="Ver a mis compañeros"
					onPress={() => setConCompaneros(true)}
				/>
			}
			conHeroe={!!origen}
			onVolver={onVolver}
		>
			<Nota curso={c} cierre={cierre} origen={origen} />
			{contenido ? (
				<Boton
					icono="folder-open"
					texto="Abrir el contenido"
					onPress={() => onContenido(contenido)}
				/>
			) : (
				<View style={{ gap: 12 }}>
					<T c="suave">
						{leyendo
							? 'Buscando el contenido en el aula virtual…'
							: (error ?? 'Este curso todavía no aparece en el aula virtual.')}
					</T>
					{!leyendo && (
						<Boton icono="laptop" texto="Entrar al aula virtual" onPress={onEntrar} />
					)}
				</View>
			)}
			<Ficha curso={c} />
			<View style={{ gap: 14 }}>
				<Blanco n="partes">
					<Segmentos
						ancho
						etiqueta="Datos del curso"
						opciones={PARTES}
						valor={parte}
						onCambiar={setParte}
					/>
				</Blanco>
				{parte === 'notas' &&
					(cierre && !hayNotas ? (
						<Escena
							dibujo="examen"
							titulo="Notas cerradas"
							texto="Este curso ya terminó. Arriba está tu nota final."
						/>
					) : (
						<NotasCurso curso={c} cerrado={!!cierre} />
					))}
				{parte === 'horario' && (
					<HorarioCurso curso={c.nombre} clases={clases} buscando={buscandoClases} />
				)}
				{parte === 'asistencia' &&
					(cierre && !hayFaltas ? (
						<Escena
							dibujo="asistencia"
							titulo="Asistencia cerrada"
							texto="Este curso ya terminó. No quedan faltas por revisar."
						/>
					) : ingles ? (
						<AsistenciaIngles curso={c} aviso={avisoAsistencia} />
					) : (
						<Asistencia curso={c} cerrado={!!cierre} />
					))}
			</View>
		</Subpantalla>
	);
}

/** La nota de ahora en grande, sobre el color del curso. */
function Nota({
	curso: c,
	cierre,
	origen,
}: {
	curso: CursoCiclo;
	cierre: Cierre | null;
	origen: Origen | null;
}) {
	const { s } = useEstilos(estilos);
	const tono = useTonoCurso()(c.nombre);
	const notas = c.notas ?? [];
	const { va } = promedio(notas, NOTA_APROBATORIA);
	const evaluado = evaluadoDe(notas);
	const { caja, crece, aparece } = useCreceDesde(origen);
	const entero = SIN_CORTAR.includes(iconoDeCurso(c.nombre));
	return (
		<View ref={caja} style={s.nota}>
			<Animated.View style={[s.fondoNota, tono.tarjeta, crece]} />
			<Animated.View style={[s.dentroNota, { opacity: aparece }]}>
				<View style={[s.dibujo, entero && s.dibujoEntero]}>
					<SignoCurso curso={c.nombre} color={tono.cifra} tam={entero ? 176 : 224} />
				</View>
				<T l="detalle" color={tono.sobreSuave}>
					{cierre ? 'Nota final' : 'Tu nota ahora'}
				</T>
				{cierre ? (
					<Cuenta
						valor={cierre.nota}
						desdeCero
						espera={300}
						l="nota"
						color={tono.cifra}
						maxFontSizeMultiplier={1}
					/>
				) : va === null ? (
					<T style={s.sinNota} color={tono.cifra} maxFontSizeMultiplier={1}>
						Sin notas
					</T>
				) : (
					<Cuenta
						valor={va}
						desdeCero
						espera={300}
						l="nota"
						color={tono.cifra}
						maxFontSizeMultiplier={1}
					/>
				)}
				{cierre ? (
					<View style={s.estado}>
						{cierre.aprobado && <CheckDibujado color={tono.sobre} />}
						<T l="cuerpoFuerte" color={tono.sobre}>
							{estadoFinal(cierre)}
						</T>
					</View>
				) : (
					<View style={s.avance}>
						<Barra
							parte={evaluado}
							alto={8}
							desdeCero
							color={tono.cifra}
							via={tono.via}
							style={s.todo}
						/>
						<T l="detalleFuerte" color={tono.sobre}>
							{Math.round(evaluado * 100)} % evaluado
						</T>
					</View>
				)}
			</Animated.View>
		</View>
	);
}

/** El fondo de la nota nace en la tarjeta tocada y crece hasta su sitio; después aparece lo de dentro. */
function useCreceDesde(origen: Origen | null) {
	const anima = useContext(ConAnimaciones) && !!origen;
	const caja = useRef<ComponentRef<typeof View>>(null);
	const [avance] = useState(() => new Animated.Value(anima ? 0 : 1));
	const [aparece] = useState(() => new Animated.Value(anima ? 0 : 1));
	const [desde, setDesde] = useState<{ y: number; escala: number } | null>(null);
	useLayoutEffect(() => {
		if (!anima || !origen) return;
		caja.current?.measureInWindow((_x, y, _ancho, alto) => {
			setDesde({ y: origen.y - y, escala: origen.alto / alto });
			Animated.parallel([
				Animated.timing(avance, {
					toValue: 1,
					duration: 640,
					easing: rebote,
					useNativeDriver: true,
				}),
				Animated.timing(aparece, {
					toValue: 1,
					delay: 260,
					duration: 220,
					useNativeDriver: true,
				}),
			]).start();
		});
	}, [anima, origen, avance, aparece]);
	const { y, escala } = desde ?? { y: 0, escala: 1 };
	return {
		caja,
		aparece,
		crece: {
			opacity: anima && !desde ? 0 : 1,
			transform: [
				{ translateY: avance.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) },
				{ scaleY: avance.interpolate({ inputRange: [0, 1], outputRange: [escala, 1] }) },
			],
		},
	};
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		nota: { minHeight: 172 },
		fondoNota: { ...StyleSheet.absoluteFill, borderRadius: 32, transformOrigin: 'top' },
		dentroNota: {
			flex: 1,
			borderRadius: 32,
			paddingVertical: 18,
			paddingHorizontal: 22,
			overflow: 'hidden',
		},
		// Más alto que el cuadro: se asoma desde abajo.
		dibujo: { position: 'absolute', right: -16, top: -4, opacity: 0.2 },
		dibujoEntero: { right: -14, top: -14 },
		sinNota: { ...L.pantalla, marginVertical: 24 },
		avance: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 },
		estado: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	})
);
