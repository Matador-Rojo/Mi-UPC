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
import { FondoAtmosferico, PaginaWeb } from './Bienvenida';
import { aContenido, enBlackboard, leerCurso, type CursoAula, type Elemento } from './blackboard';
import { enModos, F, useEstilos } from './estilo';
import { Lectura } from './Lectura';
import { cuando, type Alumno } from './miupc';
import { type Pagina } from './Perfil';
import { Barra } from './Tiu';
import { verEnElAula, type Archivo } from './visor';

type Vista = Elemento | Archivo | Pagina;
const NOMBRES: Record<Elemento['tipo'], string> = {
	carpeta: 'CARPETA',
	pagina: 'PÁGINA',
	archivo: 'ARCHIVO',
	enlace: 'ENLACE',
	evaluacion: 'EVALUACIÓN',
	herramienta: 'BLACKBOARD',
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
				? { titulo: 'ENLACE', url: x.url! }
				: x.tipo === 'herramienta'
					? { titulo: 'BLACKBOARD', url: enBlackboard(curso.id, x) }
					: x
		);

	return (
		<View style={s.todo}>
			<FondoAtmosferico />
			<View style={[s.todo, vistas.length > 0 && s.tapado]}>
				<Barra titulo="CURSO" onVolver={onVolver} />
				<Lectura
					alumno={alumno}
					de={curso.id}
					guion={leerCurso(curso.id)}
					convertir={aContenido}
					encabezado={
						<View style={s.encabezado}>
							<Text style={s.titulo} accessibilityRole="header">
								{curso.nombre}
							</Text>
							{!!curso.detalle && <Text style={e.suave}>{curso.detalle}</Text>}
						</View>
					}
				>
					{(todo) => {
						const evaluaciones = todo.filter((x) => x.tipo === 'evaluacion'),
							resto = todo.filter((x) => x.tipo !== 'evaluacion');
						return (
							<>
								{!todo.length && (
									<Text style={e.suave}>
										Este curso todavía no tiene contenido.
									</Text>
								)}
								{resto.length > 0 && (
									<Lista
										titulo="Contenido"
										elementos={resto}
										onAbrir={abrirElemento}
									/>
								)}
								{evaluaciones.length > 0 && (
									<Lista
										titulo="Evaluaciones"
										elementos={evaluaciones}
										onAbrir={abrirElemento}
									/>
								)}
							</>
						);
					}}
				</Lectura>
			</View>
			{vistas.map((v, i) => (
				// Las de abajo siguen puestas para que, al volver, estén donde las dejaste.
				<View key={i} style={[StyleSheet.absoluteFill, i < vistas.length - 1 && s.tapado]}>
					{'hijos' in v ? (
						<>
							<Barra titulo={NOMBRES.carpeta} onVolver={atras} />
							<ScrollView contentContainerStyle={e.contenido}>
								<View style={s.encabezado}>
									<Text style={s.titulo} accessibilityRole="header">
										{v.titulo}
									</Text>
									{!!v.texto && <Text style={e.texto}>{v.texto}</Text>}
								</View>
								{v.hijos!.length ? (
									<Lista elementos={v.hijos!} onAbrir={abrirElemento} />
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
								abrir(typeof x === 'string' ? { titulo: 'ENLACE', url: x } : x)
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

function Lista({
	titulo,
	elementos,
	onAbrir,
}: {
	titulo?: string;
	elementos: Elemento[];
	onAbrir: (x: Elemento) => void;
}) {
	const { e, s } = useEstilos(estilos);
	return (
		<View style={s.grupo}>
			{!!titulo && (
				<Text style={s.grupoTitulo} accessibilityRole="header">
					{titulo}
				</Text>
			)}
			<View style={[e.tarjeta, s.lista]}>
				{elementos.map((x, i) => {
					const detalle = x.tipo === 'evaluacion' ? plazo(x) : x.detalle;
					return (
						<Pressable
							key={x.id}
							onPress={() => onAbrir(x)}
							style={({ pressed }) => [
								e.fila,
								s.elemento,
								i > 0 && s.linea,
								pressed && s.presionado,
							]}
							accessibilityRole="button"
						>
							<View style={s.todo}>
								<Text style={e.titulo}>{x.titulo}</Text>
								{!!detalle && <Text style={e.suave}>{detalle}</Text>}
							</View>
							<View style={s.flecha} />
						</Pressable>
					);
				})}
			</View>
		</View>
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
			<Barra titulo={NOMBRES[esElemento ? que.tipo : 'archivo']} onVolver={onVolver} />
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
		encabezado: { gap: 4, marginBottom: 14 },
		titulo: {
			fontFamily: F.editorial,
			fontSize: 24,
			lineHeight: 31,
			fontWeight: '700',
			letterSpacing: -0.4,
			color: C.texto,
		},
		grupo: { marginBottom: 12 },
		grupoTitulo: {
			fontFamily: F.editorial,
			fontSize: 15,
			fontWeight: '700',
			color: C.texto,
			marginBottom: 10,
		},
		lista: { paddingVertical: 0 },
		elemento: { minHeight: 60, paddingVertical: 12 },
		linea: { borderTopWidth: 1, borderColor: C.atmLinea },
		presionado: { opacity: 0.6 },
		flecha: {
			width: 8,
			height: 8,
			borderTopWidth: 2,
			borderRightWidth: 2,
			borderColor: C.suave,
			transform: [{ rotate: '45deg' }],
			marginRight: 4,
		},
		visor: { flex: 1, backgroundColor: C.fondo },
		espera: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
		centro: { textAlign: 'center', paddingHorizontal: 24 },
	})
);
