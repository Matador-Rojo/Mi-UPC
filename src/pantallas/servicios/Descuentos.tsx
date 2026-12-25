import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { type NombreIcono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Fila, Grupo, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { type NombreTono } from '../../diseno/tonos';
import { diasHasta, fechaCuota } from '../../upc/ciclo';
import { DESCUENTOS } from '../../upc/descuentos';
import { useAhora } from '../../telefono/useAhora';
import { type Pagina } from '../../web/PaginaWeb';
import { useDescuentos } from './useDescuentos';

const SIGNOS: Record<string, [NombreIcono, NombreTono]> = {
	Comida: ['fork-knife', 'naranja'],
	Gimnasios: ['person-simple-run', 'verde'],
	Cursos: ['student', 'violeta'],
	Compras: ['shopping-bag', 'azul'],
	Regalos: ['gift', 'rosa'],
	Bienestar: ['heart', 'cereza'],
	Deporte: ['soccer-ball', 'verde'],
	Mascotas: ['paw-print', 'dorado'],
	Moda: ['t-shirt', 'indigo'],
	Servicios: ['briefcase', 'turquesa'],
};
const TODOS = 'Todos';
/** Las dos últimas semanas, la fecha va en ámbar. */
const PRONTO = 14;
/** Lo que da en un renglón o dos: el detalle completo está en su página. */
const enCorto = (v: string) =>
	v.length <= 64 ? v : `${v.slice(0, 64).replace(/[\s,;(.]+\S*$/, '')}…`;

/** Qué empresas hacen descuento a los alumnos, qué dan y hasta cuándo. */
export function Descuentos({
	onPagina,
	onVolver,
}: {
	onPagina: (p: Pagina) => void;
	onVolver: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	// El ámbar de las etiquetas es para fondo claro: sobre Carmesí no se lee.
	const pronto = modo === 'rojo' ? C.sol : C.ambar;
	const ahora = useAhora();
	const { descuentos, leyendo, error, reintentar } = useDescuentos();
	const [elegido, setElegido] = useState(TODOS);
	const de = (tema: string) => descuentos.filter((d) => d.tema === tema);
	// Primero donde hay más de dónde escoger.
	const temas = [...new Set(descuentos.map((d) => d.tema))].sort(
		(a, b) => de(b).length - de(a).length
	);
	const filtro = temas.includes(elegido) ? elegido : TODOS;
	return (
		<Subpantalla titulo="Descuentos con TIU" onVolver={onVolver}>
			<T c="suave">
				Muestra tu TIU para pedirlos. Toca una empresa para ver locales y condiciones.
			</T>
			{temas.length > 1 && (
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					style={s.filtros}
					contentContainerStyle={s.filtrosDentro}
				>
					{[TODOS, ...temas].map((t) => (
						<Pressable
							key={t}
							onPress={() => setElegido(t)}
							style={[s.filtro, t === filtro && s.filtroElegido]}
							accessibilityRole="radio"
							accessibilityState={{ checked: t === filtro }}
						>
							<T l="detalleFuerte" c={t === filtro ? 'sobreBoton' : 'texto'}>
								{t}
							</T>
						</Pressable>
					))}
				</ScrollView>
			)}
			{temas
				.filter((t) => filtro === TODOS || t === filtro)
				.map((t) => {
					const [icono, tono] = SIGNOS[t] ?? ['ticket', 'indigo'];
					return (
						<Grupo key={t} titulo={t}>
							<Lista>
								{de(t).map((d) => (
									<Fila
										key={d.url}
										icono={icono}
										tono={tono}
										titulo={d.nombre}
										sub={
											<>
												{d.beneficio && `${enCorto(d.beneficio)}\n`}
												{d.hasta && (
													<T
														l="detalle"
														color={
															diasHasta(d.hasta, ahora) <= PRONTO
																? pronto
																: C.suave
														}
													>
														Hasta el {fechaCuota(d.hasta)} de{' '}
														{d.hasta.slice(0, 4)}
													</T>
												)}
											</>
										}
										onPress={() => onPagina({ titulo: d.nombre, url: d.url })}
									/>
								))}
							</Lista>
						</Grupo>
					);
				})}
			{!temas.length && (
				<Vacio>
					{leyendo
						? 'Buscando los descuentos…'
						: error
							? 'No se pudieron leer los descuentos. Revisa tu conexión.'
							: 'Ahora no hay descuentos vigentes.'}
				</Vacio>
			)}
			{error && !leyendo && (
				<Boton icono="arrows-clockwise" texto="Reintentar" onPress={reintentar} />
			)}
			{!leyendo && (
				<Boton
					tipo="suave"
					texto="Ver en la página de la UPC"
					onPress={() => onPagina({ titulo: 'Descuentos con TIU', url: DESCUENTOS })}
				/>
			)}
		</Subpantalla>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		// De borde a borde: así se nota que hay más hacia el costado.
		filtros: { marginHorizontal: -20, flexGrow: 0 },
		filtrosDentro: { gap: 8, paddingHorizontal: 20 },
		filtro: {
			minHeight: 44,
			justifyContent: 'center',
			paddingHorizontal: 17,
			borderRadius: 22,
			backgroundColor: C.tarjeta,
		},
		filtroElegido: { backgroundColor: C.boton },
	})
);
