import { Pressable, StyleSheet, Text, View } from 'react-native';
import { aCursos, LEER_CURSOS, type CursoAula } from './blackboard';
import { enModos, F, useEstilos } from './estilo';
import { Lectura } from './Lectura';
import { type Alumno } from './miupc';

/** Cursos de Blackboard, agrupados por ciclo. */
export function Cursos({ alumno, onCurso }: { alumno: Alumno; onCurso: (c: CursoAula) => void }) {
	const { e, s } = useEstilos(estilos);
	return (
		<Lectura
			alumno={alumno}
			de="lista"
			guion={LEER_CURSOS}
			convertir={(datos) => aCursos(datos)}
		>
			{(todos) => (
				<>
					{!todos.length && (
						<Text style={e.suave}>Blackboard no muestra cursos en tu cuenta.</Text>
					)}
					{(['Este ciclo', 'Anteriores', 'Otros'] as const).map((grupo) => {
						const cursos = todos.filter((c) => c.grupo === grupo);
						if (!cursos.length) return null;
						return (
							<View key={grupo} style={s.grupo}>
								<Text style={s.grupoTitulo} accessibilityRole="header">
									{grupo}
								</Text>
								{cursos.map((c) => (
									<Pressable
										key={c.id}
										onPress={() => onCurso(c)}
										style={({ pressed }) => [
											e.tarjeta,
											e.fila,
											pressed && s.presionado,
										]}
										accessibilityRole="button"
									>
										<View style={s.todo}>
											<Text style={e.titulo}>{c.nombre}</Text>
											{!!c.detalle && (
												<Text style={e.suave}>{c.detalle}</Text>
											)}
										</View>
										<View style={s.flecha} />
									</Pressable>
								))}
							</View>
						);
					})}
				</>
			)}
		</Lectura>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		grupo: { marginBottom: 12 },
		grupoTitulo: {
			fontFamily: F.editorial,
			fontSize: 15,
			fontWeight: '700',
			color: C.texto,
			marginBottom: 10,
		},
		presionado: { opacity: 0.7 },
		flecha: {
			width: 8,
			height: 8,
			borderTopWidth: 2,
			borderRightWidth: 2,
			borderColor: C.suave,
			transform: [{ rotate: '45deg' }],
			marginRight: 4,
		},
	})
);
