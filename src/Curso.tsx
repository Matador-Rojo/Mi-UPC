import { useState } from 'react';
import {
	ActivityIndicator,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';
import { Aula } from './Aula';
import { PaginaWeb } from './Bienvenida';
import { aContenido, enBlackboard, leerCurso, type CursoAula, type Elemento } from './blackboard';
import { enModos, useEstilos } from './estilo';
import { type NombreIcono } from './Icono';
import { Lectura } from './Lectura';
import { cuando, type Alumno } from './miupc';
import { type Pagina } from './Perfil';
import { Encabezado, Fila, FondoAtmosferico, Grupo, Lista } from './piezas';
import { verEnElAula, type Archivo } from './visor';

type Vista = Elemento | Archivo | Pagina;
const NOMBRES: Record<Elemento['tipo'], string> = {
	carpeta: 'Carpeta',
	pagina: 'Página',
	archivo: 'Archivo',
	enlace: 'Enlace',
	evaluacion: 'Evaluación',
	herramienta: 'Aula virtual',
};

const plazo = ({ vence, puntos }: Elemento) =>
	[
		vence &&
			`${Date.parse(vence) < Date.now() ? 'Venció' : 'Vence'}: ${cuando(Date.parse(vence))}`,
		puntos && `${puntos} puntos`,
	]
		.filter(Boolean)
		.join(' · ');

/** Todo el contenido de un curso dentro de la app. Cada cosa que se abre queda encima de la anterior, y atrás vuelve a ella. */
export function Curso({
	alumno,
	curso,
	onVolver,
}: {
	alumno: Alumno;
	curso: CursoAula;
	onVolver: () => void;
}) {
	const { e, s } = useEstilos(estilos);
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

	return (
		<View style={s.todo}>
			<FondoAtmosferico />
			<View style={[s.todo, vistas.length > 0 && s.tapado]}>
				<Encabezado chico titulo={curso.nombre} sub={curso.detalle} onVolver={onVolver} />
				<Lectura
					alumno={alumno}
					de={curso.id}
					guion={leerCurso(curso.id)}
					convertir={aContenido}
				>
					{(todo) => {
						const evaluaciones = todo.filter((x) => x.tipo === 'evaluacion'),
							resto = todo.filter((x) => x.tipo !== 'evaluacion');
						return (
							<View style={s.grupos}>
								{!todo.length && (
									<Text style={e.suave}>
										Este curso todavía no tiene contenido.
									</Text>
								)}
								{resto.length > 0 && (
									<Grupo titulo="Contenido">
										<Elementos elementos={resto} onAbrir={abrirElemento} />
									</Grupo>
								)}
								{evaluaciones.length > 0 && (
									<Grupo titulo="Evaluaciones">
										<Elementos
											elementos={evaluaciones}
											onAbrir={abrirElemento}
										/>
									</Grupo>
								)}
							</View>
						);
					}}
				</Lectura>
			</View>
			{vistas.map((v, i) => (
				// Las de abajo siguen puestas para que, al volver, estén donde las dejaste.
				<View key={i} style={[StyleSheet.absoluteFill, i < vistas.length - 1 && s.tapado]}>
					{'hijos' in v ? (
						<>
							<Encabezado
								chico
								titulo={v.titulo}
								sub={NOMBRES.carpeta}
								onVolver={atras}
							/>
							<ScrollView contentContainerStyle={e.contenido}>
								{!!v.texto && <Text style={[e.texto, s.texto]}>{v.texto}</Text>}
								{v.hijos!.length ? (
									<Elementos elementos={v.hijos!} onAbrir={abrirElemento} />
								) : (
									<Text style={e.suave}>Esta carpeta está vacía.</Text>
								)}
							</ScrollView>
						</>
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

const ICONOS: Record<Elemento['tipo'], NombreIcono> = {
	carpeta: 'folder-open',
	pagina: 'file-text',
	archivo: 'file-text',
	enlace: 'globe',
	evaluacion: 'exam',
	herramienta: 'laptop',
};
function Elementos({
	elementos,
	onAbrir,
}: {
	elementos: Elemento[];
	onAbrir: (x: Elemento) => void;
}) {
	return (
		<Lista>
			{elementos.map((x, i) => (
				<Fila
					key={x.id}
					primera={!i}
					icono={ICONOS[x.tipo]}
					titulo={x.titulo}
					sub={x.tipo === 'evaluacion' ? plazo(x) : x.detalle}
					onPress={() => onAbrir(x)}
				/>
			))}
		</Lista>
	);
}

type PropsVisor = {
	alumno: Alumno;
	curso: string;
	que: Elemento | Archivo;
	onVolver: () => void;
	onAbrir: (x: Archivo | string) => void;
};

function Visor({ alumno, curso, que, onVolver, onAbrir }: PropsVisor) {
	const { modo, C, e, s } = useEstilos(estilos);
	const [error, setError] = useState<string | null>(null);
	const esElemento = 'tipo' in que;
	return (
		<View style={s.visor}>
			<Encabezado
				chico
				titulo={esElemento ? que.titulo : que.nombre}
				sub={NOMBRES[esElemento ? que.tipo : 'archivo']}
				onVolver={onVolver}
			/>
			<View style={s.espera}>
				{error ? (
					<>
						<Text style={[e.texto, s.centro]}>{error}</Text>
						<Pressable
							onPress={() => setError(null)}
							style={e.boton}
							accessibilityRole="button"
						>
							<Text style={e.botonTexto}>Reintentar</Text>
						</Pressable>
					</>
				) : (
					<>
						<ActivityIndicator color={C.rojo} />
						<Aula
							alumno={alumno}
							guion={verEnElAula(
								curso,
								que,
								esElemento ? plazo(que) : '',
								C,
								modo === 'oscuro',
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

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		tapado: { display: 'none' },
		texto: { marginBottom: 14 },
		grupos: { gap: 24 },
		visor: { flex: 1, backgroundColor: C.fondo },
		espera: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
		centro: { textAlign: 'center', paddingHorizontal: 24 },
	})
);
