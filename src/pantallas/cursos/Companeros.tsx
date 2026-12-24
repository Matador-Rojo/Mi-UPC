import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Icono, type NombreIcono } from '../../diseno/Icono';
import { L } from '../../diseno/letras';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos, verdeCopiado } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useCopiar } from '../../telefono/useCopiar';
import { llave, type CursoCiclo } from '../../upc/ciclo';
import { type Companero } from '../../upc/companeros';
import { type ListaCompaneros } from './AulaDeCursos';

/** Quiénes llevan el curso contigo, para escribirles. */
export function Companeros({
	curso,
	leer,
	guardados,
	preparados,
	onVolver,
}: {
	curso: CursoCiclo;
	leer: (c: CursoCiclo) => Promise<Companero[]>;
	/** Los de la última vez: salen al instante y sin internet. */
	guardados: Companero[];
	preparados?: ListaCompaneros;
	onVolver: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const [busca, setBusca] = useState('');
	const { copiado, copiar } = useCopiar();
	const lectura = useCompaneros(curso, leer, guardados, !preparados);
	const { todos, leyendo, error, reintentar } = preparados ?? lectura;
	const correos = todos
		.map((c) => c.correo)
		.filter(Boolean)
		.join('; ');
	// Cada palabra por separado: «rojas ana» y «ana rojas» encuentran a la misma persona.
	const palabras = llave(busca).split(' ').filter(Boolean);
	const vistos = todos.filter((c) => {
		const texto = llave(`${c.nombre} ${c.codigo ?? ''}`);
		return palabras.every((p) => texto.includes(p));
	});
	return (
		<View style={s.todo}>
			<Subpantalla
				titulo="Compañeros"
				sub={todos.length ? `${todos.length} en ${curso.nombre}` : curso.nombre}
				onVolver={onVolver}
			>
				{todos.length > 0 && (
					<View style={s.buscador}>
						<Icono n="magnifying-glass" tam={22} color={C.suave} />
						<TextInput
							style={s.entrada}
							value={busca}
							onChangeText={setBusca}
							placeholder="Buscar por nombre o código"
							placeholderTextColor={C.suave}
							autoCorrect={false}
							accessibilityLabel="Buscar un compañero"
						/>
						{!!busca && (
							<Pressable
								onPress={() => setBusca('')}
								hitSlop={12}
								accessibilityRole="button"
								accessibilityLabel="Borrar la búsqueda"
							>
								<Icono n="x" tam={20} color={C.suave} />
							</Pressable>
						)}
					</View>
				)}
				{!!correos && !busca && (
					<Boton
						tipo="suave"
						icono={copiado === correos ? 'check-circle' : 'copy'}
						texto={
							copiado === correos ? 'Correos copiados' : 'Copiar todos los correos'
						}
						onPress={() => void copiar(correos)}
					/>
				)}
				{vistos.length > 0 && (
					<Lista>
						{vistos.map((c, i) => (
							<Uno key={i} companero={c} copiado={copiado} onCopiar={copiar} />
						))}
					</Lista>
				)}
				{!vistos.length && (
					<Vacio>
						{leyendo
							? 'Buscando a tus compañeros…'
							: (error ??
								(todos.length
									? 'Nadie coincide con esa búsqueda.'
									: 'Mi UPC no publica la lista de este curso.'))}
					</Vacio>
				)}
				{!!error && !leyendo && (
					<Boton icono="arrows-clockwise" texto="Reintentar" onPress={reintentar} />
				)}
			</Subpantalla>
		</View>
	);
}

/** Muestra los guardados y los pone al día por detrás. Si eso falla, quedan los guardados. */
function useCompaneros(
	curso: CursoCiclo,
	leer: (c: CursoCiclo) => Promise<Companero[]>,
	guardados: Companero[],
	activo: boolean
) {
	const [estado, setEstado] = useState<{ todos: Companero[]; error: string | null } | null>(() =>
		guardados.length ? { todos: guardados, error: null } : null
	);
	const [intento, setIntento] = useState(0);
	useEffect(() => {
		if (!activo) return;
		let vigente = true;
		leer(curso)
			.then(
				(todos) =>
					vigente && setEstado((e) => (todos.length || !e ? { todos, error: null } : e))
			)
			.catch((x: Error) => vigente && setEstado((e) => e ?? { todos: [], error: x.message }));
		return () => void (vigente = false);
		// Se lee al entrar y al reintentar, no cada vez que se actualizan los datos del curso.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [activo, intento]);
	return {
		todos: estado?.todos ?? [],
		error: estado?.error ?? null,
		leyendo: !estado,
		reintentar: () => {
			setEstado(null);
			setIntento((n) => n + 1);
		},
	};
}

function Uno({
	companero: { nombre, codigo, correo },
	copiado,
	onCopiar,
}: {
	companero: Companero;
	copiado: string | null;
	onCopiar: (texto: string) => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const boton = (icono: NombreIcono, que: string, valor: string) => (
		<Pressable
			onPress={() => onCopiar(valor)}
			style={({ pressed }) => [s.boton, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityLabel={`Copiar ${que} de ${nombre}`}
		>
			<Icono
				n={copiado === valor ? 'check-circle' : icono}
				tam={22}
				color={copiado === valor ? verdeCopiado(C, modo) : C.texto}
			/>
		</Pressable>
	);
	const aviso =
		copiado && (copiado === correo ? 'Correo copiado' : copiado === codigo && 'Código copiado');
	return (
		<View style={s.uno}>
			<View style={s.todo}>
				<T l="cuerpoFuerte">{nombre}</T>
				<T l="detalle" c="suave" numberOfLines={1} accessibilityLiveRegion="polite">
					{aviso || correo || 'Sin correo publicado'}
				</T>
			</View>
			{!!correo && boton('envelope-simple', 'el correo', correo)}
			{!!codigo && boton('identification-card', 'el código', codigo)}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		presionado: { opacity: 0.6 },
		buscador: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 10,
			minHeight: 54,
			paddingHorizontal: 18,
			borderRadius: 27,
			backgroundColor: C.tarjeta,
		},
		entrada: { ...L.cuerpo, flex: 1, paddingVertical: 10, color: C.texto },
		uno: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 8,
			minHeight: 66,
			paddingVertical: 8,
		},
		boton: {
			width: 44,
			height: 44,
			borderRadius: 22,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.linea,
		},
	})
);
