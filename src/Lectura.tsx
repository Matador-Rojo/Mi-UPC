import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Aula } from './Aula';
import Storage from './almacen';
import { enModos, F, useEstilos } from './estilo';
import { cuando, type Alumno } from './miupc';

/** Lo guardado de Blackboard son nombres y direcciones, nunca los archivos. */
const raiz = (codUsuario: string) => `cursos:${codUsuario}`;
export function borrarCursos(codUsuario: string) {
	for (const clave of Storage.getAllKeysSync())
		if (clave.startsWith(raiz(codUsuario))) Storage.removeItemSync(clave);
}

type Guardado<T> = { leido: number; datos: T };
type Props<T> = {
	alumno: Alumno;
	/** Distingue lo guardado de cada curso. */
	de: string;
	guion: string;
	convertir: (datos: any) => T;
	children: (datos: T) => ReactNode;
};

/** Lo último guardado de Blackboard. Se actualiza al entrar si tiene más de 15 minutos. `lector` va dibujado en la pantalla. */
export function useLectura<T>({
	alumno,
	de,
	guion,
	convertir,
	enSilencio,
}: Pick<Props<T>, 'alumno' | 'de' | 'guion' | 'convertir'> & { enSilencio?: boolean }) {
	const clave = `${raiz(alumno.codUsuario)}:${de}`;
	const [guardado, setGuardado] = useState<Guardado<T> | null>(() => {
		try {
			return JSON.parse(Storage.getItemSync(clave) ?? 'null');
		} catch {
			return null;
		}
	});
	const [leyendo, setLeyendo] = useState(
		() => !guardado || Date.now() - guardado.leido > 15 * 60_000
	);
	const [error, setError] = useState<string | null>(null);
	const leer = () => {
		setError(null);
		setLeyendo(true);
	};
	const lector = leyendo && (
		<Aula
			alumno={alumno}
			guion={guion}
			enSilencio={enSilencio}
			onDatos={(x) => {
				try {
					const nuevo = { leido: Date.now(), datos: convertir(x) };
					Storage.setItemSync(clave, JSON.stringify(nuevo));
					setGuardado(nuevo);
				} catch {
					setError('No se pudo actualizar el contenido del aula virtual.');
				}
				setLeyendo(false);
			}}
			onError={(mensaje) => {
				setError(mensaje);
				setLeyendo(false);
			}}
		/>
	);
	return { guardado, leyendo, error, leer, lector };
}

export function Lectura<T>({ children, ...lectura }: Props<T>) {
	const { C, e, s } = useEstilos(estilos);
	const { guardado, leyendo, error, leer, lector } = useLectura(lectura);

	return (
		<View style={s.todo}>
			<ScrollView contentContainerStyle={[e.contenido, !guardado && s.lleno]}>
				{guardado ? (
					<>
						<View style={[e.fila, s.estado]}>
							<Text style={[e.suave, s.todo]}>
								{leyendo
									? 'Actualizando…'
									: (error ?? `Actualizado ${cuando(guardado.leido)}`)}
							</Text>
							{!leyendo && (
								<Pressable onPress={leer} hitSlop={12} accessibilityRole="button">
									<Text style={s.enlace}>Actualizar</Text>
								</Pressable>
							)}
						</View>
						{children(guardado.datos)}
					</>
				) : (
					<View style={s.espera}>
						{leyendo ? (
							<>
								<ActivityIndicator color={C.rojo} />
								<Text style={e.suave}>Conectando con el aula virtual…</Text>
							</>
						) : (
							<>
								<Text style={[e.texto, s.centro]}>{error}</Text>
								<Pressable
									onPress={leer}
									style={e.boton}
									accessibilityRole="button"
								>
									<Text style={e.botonTexto}>Reintentar</Text>
								</Pressable>
							</>
						)}
					</View>
				)}
			</ScrollView>
			{lector}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		lleno: { flexGrow: 1 },
		espera: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
		centro: { textAlign: 'center' },
		estado: { marginBottom: 16 },
		enlace: { fontFamily: F.editorial, color: C.rojo, fontSize: 15, fontWeight: '600' },
	})
);
