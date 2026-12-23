import { useContext, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { type CursoAula } from '../../aula/blackboard';
import { ConAnimaciones, rebote } from '../../diseno/animacion';
import { Cuenta } from '../../diseno/Cuenta';
import { type NombreIcono } from '../../diseno/Icono';
import { iconoDeCurso } from '../../diseno/iconosCurso';
import { L } from '../../diseno/letras';
import { Subpantalla } from '../../diseno/Pantalla';
import {
	Barra,
	Boton,
	CuadroCurso,
	Fila,
	Lista,
	Redondo,
	Segmentos,
	SignoCurso,
} from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import { evaluadoDe, lugarDe, NOTA_APROBATORIA, promedio, type CursoCiclo } from '../../upc/ciclo';
import { type Companero } from '../../upc/companeros';
import { aIso, deIso, DIAS, sumarDias, type Clase } from '../../upc/miupc';
import { Asistencia } from './Asistencia';
import { Companeros } from './Companeros';
import { Ficha } from './Ficha';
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

/** Todo lo de un curso: cómo vas, su contenido, sus notas, cuándo toca y tus faltas. */
export function CursoAbierto({
	leerCompaneros,
	curso: c,
	origen,
	clases,
	contenido,
	leyendo,
	error,
	onVolver,
	onEntrar,
	onContenido,
}: {
	leerCompaneros: (c: CursoCiclo) => Promise<Companero[]>;
	curso: CursoCiclo;
	/** Sin él, el curso se abrió desde otra pantalla. */
	origen: Origen | null;
	clases: Clase[];
	contenido?: CursoAula;
	leyendo: boolean;
	error: string | null;
	onVolver: () => void;
	onEntrar: () => void;
	onContenido: (c: CursoAula) => void;
}) {
	const [parte, setParte] = useState<Parte>('notas');
	const [conCompaneros, setConCompaneros] = useState(false);
	if (conCompaneros)
		return (
			<Companeros curso={c} leer={leerCompaneros} onVolver={() => setConCompaneros(false)} />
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
			<Nota curso={c} origen={origen} />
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
				<Segmentos
					ancho
					etiqueta="Datos del curso"
					opciones={PARTES}
					valor={parte}
					onCambiar={setParte}
				/>
				{parte === 'notas' && <NotasCurso curso={c} />}
				{parte === 'horario' && <HorarioCurso curso={c} clases={clases} />}
				{parte === 'asistencia' && <Asistencia curso={c} />}
			</View>
		</Subpantalla>
	);
}

/** La nota de ahora en grande, sobre el color del curso. */
function Nota({ curso: c, origen }: { curso: CursoCiclo; origen: Origen | null }) {
	const { s } = useEstilos(estilos);
	const tono = useTonoCurso()(c.nombre);
	const notas = c.notas ?? [];
	const { va } = promedio(notas, NOTA_APROBATORIA);
	const evaluado = evaluadoDe(notas);
	const { caja, crece, aparece } = useCreceDesde(origen);
	const entero = SIN_CORTAR.includes(iconoDeCurso(c.nombre));
	return (
		<View ref={caja} style={s.nota}>
			<Animated.View style={[s.fondoNota, { backgroundColor: tono.solido }, crece]} />
			<Animated.View style={[s.dentroNota, { opacity: aparece }]}>
				<View style={[s.dibujo, entero && s.dibujoEntero]}>
					<SignoCurso curso={c.nombre} color={tono.cifra} tam={entero ? 176 : 224} />
				</View>
				<T l="detalle" color={tono.sobreSuave}>
					Tu nota ahora
				</T>
				{va === null ? (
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

/** Las clases de las próximas cuatro semanas, resumidas en el horario que se repite. */
function HorarioCurso({ curso, clases }: { curso: CursoCiclo; clases: Clase[] }) {
	const hoy = aIso(new Date()),
		limite = sumarDias(hoy, 28);
	const repetidas = new Map<string, { dia: number; clase: Clase }>();
	for (const clase of clases) {
		if (clase.examen || clase.fecha < hoy || clase.fecha > limite) continue;
		const dia = deIso(clase.fecha).getDay();
		const clave = `${dia}-${clase.inicio}-${clase.fin}-${clase.aula}`;
		if (!repetidas.has(clave)) repetidas.set(clave, { dia, clase });
	}
	const lista = [...repetidas.values()].sort(
		(a, b) =>
			((a.dia + 6) % 7) - ((b.dia + 6) % 7) || a.clase.inicio.localeCompare(b.clase.inicio)
	);
	return (
		<>
			{lista.length ? (
				<Lista>
					{lista.map(({ dia, clase }, i) => (
						<Fila
							key={i}
							izquierda={<CuadroCurso curso={curso.nombre} />}
							titulo={DIAS[dia]}
							sub={lugarDe(clase)}
							derecha={
								<T l="cuerpoFuerte">
									{clase.inicio} a {clase.fin}
								</T>
							}
						/>
					))}
				</Lista>
			) : (
				<T c="suave">No tiene clases con hora en las próximas semanas.</T>
			)}
		</>
	);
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
	})
);
