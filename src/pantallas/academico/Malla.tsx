import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Subpantalla } from '../../diseno/Pantalla';
import { Etiqueta, Fila, Grupo, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { resumenNiveles, type CursoMalla, type Nivel, type Situacion } from '../../upc/ciclo';
import { MALLA } from '../../upc/enlaces';
import { nota } from '../../upc/miupc';
import { type Pagina } from '../../web/PaginaWeb';

/** Los cursos de la carrera, nivel por nivel. */
export function Malla({
	situacion,
	onPagina,
	onVolver,
}: {
	situacion?: Situacion;
	onPagina: (p: Pagina) => void;
	onVolver: () => void;
}) {
	const { s } = useEstilos(estilos);
	const niveles = situacion?.niveles ?? [];
	const [elegido, setElegido] = useState<string | null>(null);
	const nivel = elegido ?? (niveles.find((n) => n.estado === 'en curso') ?? niveles[0])?.nivel;
	return (
		<Subpantalla titulo="Malla" onVolver={onVolver}>
			{!situacion || !nivel ? (
				<Vacio>Todavía no se pudo leer tu malla.</Vacio>
			) : (
				<>
					<View style={s.arriba}>
						<Niveles niveles={niveles} elegido={nivel} onElegir={setElegido} />
						<T l="detalle" c="suave">
							{resumenNiveles(niveles)}
						</T>
					</View>
					<Grupo
						titulo={nivel === 'Inicial' ? 'Nivel inicial' : `Nivel ${nivel}`}
						accion="Ver en el portal"
						onAccion={() => onPagina(MALLA)}
					>
						<Lista>
							{situacion.malla
								.filter((c) => c.nivel === nivel)
								.map((c, i) => (
									<Fila
										key={i}
										titulo={c.nombre}
										sub={c.creditos === null ? null : `${c.creditos} créditos`}
										derecha={
											c.nota ? (
												<T l="principal">{nota(c.nota)}</T>
											) : (
												<Estado curso={c} />
											)
										}
									/>
								))}
						</Lista>
					</Grupo>
				</>
			)}
		</Subpantalla>
	);
}

function Estado({ curso: { estado } }: { curso: CursoMalla }) {
	if (/^cumplid/i.test(estado ?? '')) return <Etiqueta texto="Aprobado" tono="bien" />;
	if (/^matriculad/i.test(estado ?? '')) return <Etiqueta texto="En curso" tono="ambar" />;
	return <Etiqueta texto="Pendiente" />;
}

/** Un botón por nivel: lleno si está aprobado y en rojo si está en curso. */
function Niveles({
	niveles,
	elegido,
	onElegir,
}: {
	niveles: Nivel[];
	elegido: string;
	onElegir: (nivel: string) => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const colores: Record<Nivel['estado'], [string, string]> = {
		aprobado: [C.destacado, C.sobreDestacado],
		'en curso': modo === 'rojo' ? ['#7A0A20', '#FFFFFF'] : ['#E50A17', '#FFFFFF'],
		pendiente: [C.tarjeta, C.suave],
	};
	return (
		<View style={s.niveles}>
			{niveles.map(({ nivel, estado }) => {
				const [fondo, letra] = colores[estado];
				return (
					<Pressable
						key={nivel}
						onPress={() => onElegir(nivel)}
						hitSlop={{ top: 4, bottom: 4 }}
						style={[
							s.nivel,
							{ backgroundColor: fondo },
							nivel === elegido && s.nivelElegido,
						]}
						accessibilityRole="button"
						accessibilityState={{ selected: nivel === elegido }}
						accessibilityLabel={`Nivel ${nivel}, ${estado}`}
					>
						<T l="detalleFuerte" color={letra} maxFontSizeMultiplier={1.1}>
							{nivel === 'Inicial' ? '0' : nivel}
						</T>
					</Pressable>
				);
			})}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		arriba: { gap: 12 },
		niveles: { flexDirection: 'row', gap: 5 },
		nivel: {
			flex: 1,
			height: 42,
			borderRadius: 12,
			borderWidth: 2.5,
			borderColor: 'transparent',
			alignItems: 'center',
			justifyContent: 'center',
		},
		nivelElegido: { borderColor: C.texto },
	})
);
