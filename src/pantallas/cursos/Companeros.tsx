import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { type CursoAula } from '../../aula/blackboard';
import { aCompaneros, leerCompaneros, type Companero } from '../../aula/companeros';
import { useLectura } from '../../aula/useLectura';
import { Icono, type NombreIcono } from '../../diseno/Icono';
import { L } from '../../diseno/letras';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useCopiar } from '../../telefono/useCopiar';
import { llave } from '../../upc/ciclo';
import { type Alumno } from '../../upc/miupc';

/** Quiénes llevan el curso contigo, para escribirles. */
export function Companeros({
	alumno,
	curso,
	onVolver,
}: {
	alumno: Alumno;
	curso: CursoAula;
	onVolver: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const [busca, setBusca] = useState('');
	const { copiado, copiar } = useCopiar();
	const { guardado, leyendo, error, leer, lector } = useLectura({
		alumno,
		de: `companeros:${curso.id}`,
		guion: leerCompaneros(curso.id),
		convertir: (x) => aCompaneros(x, alumno.codUsuario),
		sinGuardar: true,
	});
	const todos = guardado?.datos ?? [];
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
				sub={todos.length ? `${curso.nombre}, ${todos.length}` : curso.nombre}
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
									: 'El aula virtual no muestra a los alumnos de este curso.'))}
					</Vacio>
				)}
				{!!error && !leyendo && (
					<Boton icono="arrows-clockwise" texto="Reintentar" onPress={leer} />
				)}
			</Subpantalla>
			{lector}
		</View>
	);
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
				color={copiado === valor && modo !== 'rojo' ? C.bien : C.texto}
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
