import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Buscador, CuadroIcono, Fila, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { coincide, type Servicio } from '../../upc/ciclo';
import { AULA_VIRTUAL, BUSES, COMPROBANTES, PAGOS, RESERVAS, TRAMITES } from '../../upc/enlaces';
import { type Pagina } from '../../web/PaginaWeb';
import { conIconos, masServicios } from './iconosServicio';
import { porTemas, type IdTema } from './temas';
import { descuentosGuardados } from './useDescuentos';

/** Los que tienen su sitio en Servicios: aquí solo salen al buscarlos. */
const CON_SITIO = [AULA_VIRTUAL, PAGOS, COMPROBANTES, TRAMITES, RESERVAS, BUSES].map((x) => ({
	nombre: x.titulo,
	url: x.url,
}));

/** Todo lo que la UPC ofrece a sus alumnos, por temas, y un buscador. */
export function Catalogo({
	servicios,
	onPagina,
	onTema,
	onDescuentos,
	onVolver,
}: {
	servicios?: Servicio[];
	onPagina: (p: Pagina) => void;
	onTema: (id: IdTema) => void;
	onDescuentos: () => void;
	onVolver: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const [busca, setBusca] = useState('');
	const temas = useMemo(() => porTemas(servicios), [servicios]);
	const todos = useMemo(
		() => [
			...temas.flatMap((t) =>
				t.servicios.map((x) => ({ ...x, tono: t.tono, tema: t.nombre }))
			),
			...masServicios(servicios).vistos.map((x) => ({ ...x, tema: 'Más servicios' })),
			...conIconos(CON_SITIO).map((x) => ({ ...x, tema: 'Servicios' })),
		],
		[temas, servicios]
	);
	const [empresas] = useState(() => descuentosGuardados().vigentes.length);
	const buscando = !!busca.trim();
	const hallados = buscando ? todos.filter((x) => coincide(`${x.nombre} ${x.tema}`, busca)) : [];
	const conDescuentos = !buscando || coincide('Descuentos con TIU beneficios empresas', busca);
	return (
		<Subpantalla titulo="Otros servicios" onVolver={onVolver}>
			<Buscador
				valor={busca}
				onCambio={setBusca}
				pista="Buscar un servicio"
				nombre="Buscar un servicio"
			/>
			{conDescuentos && (
				<Pressable
					onPress={onDescuentos}
					style={({ pressed }) => [s.descuentos, pressed && s.presionado]}
					accessibilityRole="button"
				>
					<View style={s.todo}>
						<T l="seccion" c="sobreDestacado">
							Descuentos con TIU
						</T>
						<T l="detalle" c="sobreDestacado">
							{empresas ? `${empresas} empresas: comida` : 'Comida'}, gimnasios,
							cursos y más
						</T>
					</View>
					<View style={s.boleto}>
						<Icono n="ticket" tam={76} color={C.acentoDestacado} />
					</View>
				</Pressable>
			)}
			{buscando ? (
				hallados.length > 0 ? (
					<Lista>
						{hallados.map((x) => (
							<Fila
								key={x.tema + x.nombre}
								icono={x.icono}
								tono={x.tono}
								titulo={x.nombre}
								sub={x.tema}
								onPress={() => onPagina({ titulo: x.nombre, url: x.url })}
							/>
						))}
					</Lista>
				) : (
					!conDescuentos && <Vacio>Ningún servicio coincide con esa búsqueda.</Vacio>
				)
			) : (
				<View style={s.temas}>
					{temas.map((t) => (
						<Pressable
							key={t.id}
							onPress={() => onTema(t.id)}
							style={({ pressed }) => [s.tema, pressed && s.presionado]}
							accessibilityRole="button"
						>
							<CuadroIcono icono={t.icono} tono={t.tono} tam={42} />
							<View>
								<T l="cuerpoFuerte">{t.nombre}</T>
								<T l="detalle" c="suave">
									{t.servicios.length} servicios
								</T>
							</View>
						</Pressable>
					))}
				</View>
			)}
		</Subpantalla>
	);
}

export function TemaDeServicios({
	id,
	servicios,
	onPagina,
	onVolver,
}: {
	id: IdTema;
	servicios?: Servicio[];
	onPagina: (p: Pagina) => void;
	onVolver: () => void;
}) {
	const tema = porTemas(servicios).find((t) => t.id === id);
	return (
		<Subpantalla titulo={tema?.nombre ?? ''} onVolver={onVolver}>
			<Lista>
				{tema?.servicios.map((x) => (
					<Fila
						key={x.nombre}
						icono={x.icono}
						tono={x.tono}
						titulo={x.nombre}
						onPress={() => onPagina({ titulo: x.nombre, url: x.url })}
					/>
				))}
			</Lista>
		</Subpantalla>
	);
}

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		todo: { flex: 1, gap: 4 },
		presionado: { opacity: 0.7 },
		descuentos: {
			// En Negro, el gris de las demás tarjetas, como Aula virtual.
			...(modo === 'negro' ? C.panel : C.destacado),
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			minHeight: 104,
			borderRadius: 28,
			paddingVertical: 16,
			paddingHorizontal: 20,
			overflow: 'hidden',
		},
		boleto: { marginVertical: -12, transform: [{ rotate: '-14deg' }] },
		temas: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
		tema: {
			flexBasis: '45%',
			flexGrow: 1,
			justifyContent: 'space-between',
			gap: 11,
			borderRadius: 26,
			padding: 15,
			backgroundColor: C.tarjeta,
			...(modo === 'negro' && { borderWidth: 1, borderColor: C.menu.borde }),
		},
	})
);
