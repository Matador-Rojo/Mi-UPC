import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Aula } from '../../aula/Aula';
import {
	aContenido,
	enBlackboard,
	leerCurso,
	type CursoAula,
	type Elemento,
} from '../../aula/blackboard';
import { useLectura } from '../../aula/useLectura';
import { verEnElAula, type Archivo } from '../../aula/visor';
import { type NombreIcono } from '../../diseno/Icono';
import { Encabezado, Subpantalla } from '../../diseno/Pantalla';
import { Boton, Fila, Grupo, Lista, Vacio } from '../../diseno/piezas';
import { coloresDeLectura, esOscuro, useColores } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ColoresPara, useTonoCurso } from '../../diseno/tonos';
import { cuando, type Alumno } from '../../upc/miupc';
import { PaginaWeb, type Pagina } from '../../web/PaginaWeb';

type Vista = Elemento | Archivo | Pagina;
const TIPOS: Record<Elemento['tipo'], { nombre: string; icono: NombreIcono }> = {
	carpeta: { nombre: 'Carpeta', icono: 'folder-open' },
	pagina: { nombre: 'Página', icono: 'file-text' },
	archivo: { nombre: 'Archivo', icono: 'file-text' },
	enlace: { nombre: 'Enlace', icono: 'globe' },
	evaluacion: { nombre: 'Evaluación', icono: 'exam' },
	herramienta: { nombre: 'Aula virtual', icono: 'laptop' },
};

const plazo = ({ vence, puntos }: Elemento) =>
	[
		vence &&
			`${Date.parse(vence) < Date.now() ? 'Venció' : 'Vence'}: ${cuando(Date.parse(vence))}`,
		puntos && `${puntos} puntos`,
	]
		.filter(Boolean)
		.join(', ');

/** Todo el contenido de un curso dentro de la app. Cada cosa que se abre queda encima de la anterior, y atrás vuelve a ella. */
export function Contenido({
	alumno,
	curso,
	onVolver,
}: {
	alumno: Alumno;
	curso: CursoAula;
	onVolver: () => void;
}) {
	const [vistas, setVistas] = useState<Vista[]>([]);
	const abrir = (v: Vista) => setVistas((x) => [...x, v]);
	const atras = () => setVistas((x) => x.slice(0, -1));
	const abrirElemento = (x: Elemento) =>
		abrir(
			x.tipo === 'enlace'
				? { titulo: 'Enlace', url: x.url! }
				: x.tipo === 'herramienta'
					? { titulo: 'Aula virtual', url: enBlackboard(curso.id, x) }
					: x
		);
	const lista = (elementos: Elemento[]) => (
		<ColoresPara cursos={[curso.nombre]}>
			<Elementos curso={curso.nombre} elementos={elementos} onAbrir={abrirElemento} />
		</ColoresPara>
	);

	return (
		<View style={s.todo}>
			<View style={[s.todo, vistas.length > 0 && s.tapado]}>
				<Indice alumno={alumno} curso={curso} onVolver={onVolver}>
					{lista}
				</Indice>
			</View>
			{vistas.map((v, i) => (
				// Las de abajo siguen puestas para que, al volver, estén donde las dejaste.
				<View key={i} style={[StyleSheet.absoluteFill, i < vistas.length - 1 && s.tapado]}>
					{'hijos' in v ? (
						<Subpantalla titulo={v.titulo} sub={TIPOS.carpeta.nombre} onVolver={atras}>
							{!!v.texto && <T>{v.texto}</T>}
							{v.hijos!.length ? (
								lista(v.hijos!)
							) : (
								<Vacio>Esta carpeta está vacía.</Vacio>
							)}
						</Subpantalla>
					) : 'tipo' in v || 'nombre' in v ? (
						<Visor
							alumno={alumno}
							curso={curso.id}
							que={v}
							onVolver={atras}
							onAbrir={(x) =>
								abrir(typeof x === 'string' ? { titulo: 'Enlace', url: x } : x)
							}
						/>
					) : (
						<PaginaWeb {...v} onVolver={atras} />
					)}
				</View>
			))}
		</View>
	);
}

/** Lo primero que se ve del curso: sus carpetas y archivos, y aparte sus evaluaciones. */
function Indice({
	alumno,
	curso,
	onVolver,
	children: lista,
}: {
	alumno: Alumno;
	curso: CursoAula;
	onVolver: () => void;
	children: (elementos: Elemento[]) => React.ReactNode;
}) {
	const { C } = useColores();
	const { guardado, leyendo, error, leer, lector } = useLectura({
		alumno,
		de: curso.id,
		guion: leerCurso(curso.id),
		convertir: aContenido,
	});
	const todo = guardado?.datos ?? [];
	const evaluaciones = todo.filter((x) => x.tipo === 'evaluacion'),
		resto = todo.filter((x) => x.tipo !== 'evaluacion');
	return (
		<>
			<Subpantalla
				titulo={curso.nombre}
				sub={curso.detalle || 'Contenido del curso'}
				onVolver={onVolver}
			>
				{guardado ? (
					<>
						{!todo.length && <Vacio>Este curso todavía no tiene contenido.</Vacio>}
						{resto.length > 0 && <Grupo titulo="Contenido">{lista(resto)}</Grupo>}
						{evaluaciones.length > 0 && (
							<Grupo titulo="Evaluaciones">{lista(evaluaciones)}</Grupo>
						)}
						<Pressable
							onPress={leer}
							disabled={leyendo}
							style={s.actualizar}
							accessibilityRole="button"
						>
							<T l="detalle" c="suave" style={s.centro}>
								{leyendo
									? 'Actualizando…'
									: `${error ?? `Actualizado ${cuando(guardado.leido)}`}. Toca para actualizar`}
							</T>
						</Pressable>
					</>
				) : (
					<View style={s.espera}>
						{leyendo ? (
							<>
								<ActivityIndicator color={C.texto} />
								<T c="suave">Conectando con el aula virtual…</T>
							</>
						) : (
							<>
								<T style={s.centro}>{error}</T>
								<Boton texto="Reintentar" onPress={leer} />
							</>
						)}
					</View>
				)}
			</Subpantalla>
			{lector}
		</>
	);
}

function Elementos({
	curso,
	elementos,
	onAbrir,
}: {
	curso: string;
	elementos: Elemento[];
	onAbrir: (x: Elemento) => void;
}) {
	const tono = useTonoCurso()(curso);
	return (
		<Lista>
			{elementos.map((x) => (
				<Fila
					key={x.id}
					icono={TIPOS[x.tipo].icono}
					tono={tono}
					titulo={x.titulo}
					sub={x.tipo === 'evaluacion' ? plazo(x) : x.detalle}
					onPress={() => onAbrir(x)}
				/>
			))}
		</Lista>
	);
}

/** Una página, un archivo o una evaluación, dibujados con los colores de la app. */
function Visor({
	alumno,
	curso,
	que,
	onVolver,
	onAbrir,
}: {
	alumno: Alumno;
	curso: string;
	que: Elemento | Archivo;
	onVolver: () => void;
	onAbrir: (x: Archivo | string) => void;
}) {
	const { modo, C } = useColores();
	const { bottom } = useSafeAreaInsets();
	const [error, setError] = useState<string | null>(null);
	const esElemento = 'tipo' in que;
	return (
		<View style={[s.todo, { paddingBottom: bottom }]}>
			<Encabezado
				titulo={esElemento ? que.titulo : que.nombre}
				sub={TIPOS[esElemento ? que.tipo : 'archivo'].nombre}
				onVolver={onVolver}
			/>
			<View style={[s.todo, s.espera]}>
				{error ? (
					<>
						<T style={s.centro}>{error}</T>
						<Boton texto="Reintentar" onPress={() => setError(null)} />
					</>
				) : (
					<>
						<ActivityIndicator color={C.texto} />
						<Aula
							alumno={alumno}
							guion={verEnElAula(
								curso,
								que,
								esElemento ? plazo(que) : '',
								coloresDeLectura(modo),
								esOscuro(modo),
								Platform.OS === 'android'
							)}
							onDatos={() => {}}
							onError={setError}
							onAbrir={onAbrir}
						/>
					</>
				)}
			</View>
		</View>
	);
}

const s = StyleSheet.create({
	todo: { flex: 1 },
	tapado: { display: 'none' },
	centro: { textAlign: 'center' },
	actualizar: { minHeight: 48, justifyContent: 'center' },
	espera: {
		minHeight: 240,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 16,
	},
});
