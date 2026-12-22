import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Grupo, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { cicloDe } from '../../upc/ciclo';
import { nota, type Programa } from '../../upc/miupc';

/** Cada ciclo con su promedio; al tocarlo se ven sus cursos. */
export function Historial({
	programas,
	onVolver,
}: {
	programas?: Programa[];
	onVolver: () => void;
}) {
	return (
		<Subpantalla titulo="Historial de notas" onVolver={onVolver}>
			{!programas?.length && <Vacio>Todavía no se pudo leer tu historial.</Vacio>}
			{programas?.map((p, i) =>
				programas.length === 1 ? (
					<Ciclos key={i} programa={p} />
				) : (
					<Grupo key={i} titulo={p.nombre}>
						<Ciclos programa={p} />
					</Grupo>
				)
			)}
		</Subpantalla>
	);
}

function Ciclos({ programa: { periodos } }: { programa: Programa }) {
	const { C, s } = useEstilos(estilos);
	const [abierto, setAbierto] = useState<string | null>(periodos[0]?.periodo ?? null);
	return (
		<Lista>
			{periodos.map((p) => {
				const visible = abierto === p.periodo;
				return (
					<View key={p.periodo}>
						<Pressable
							onPress={() => setAbierto(visible ? null : p.periodo)}
							style={s.ciclo}
							accessibilityRole="button"
							accessibilityState={{ expanded: visible }}
						>
							<View style={s.todo}>
								<T l="cuerpoFuerte">{cicloDe(p.periodo)}</T>
								<T l="detalle" c="suave">
									{[p.merito && `Mérito ${p.merito}`, p.tercio]
										.filter(Boolean)
										.join('. ') ||
										`${p.cursos.length} ${p.cursos.length === 1 ? 'curso' : 'cursos'}`}
								</T>
							</View>
							{!!p.promedio && <T l="seccion">{p.promedio.toFixed(2)}</T>}
							<Icono
								n={visible ? 'caret-up' : 'caret-down'}
								tam={20}
								color={C.suave}
							/>
						</Pressable>
						{visible && (
							<View style={s.cursos}>
								{p.cursos.map((c, i) => {
									const valor = nota(c.nota);
									const numerica = /^\d/.test(valor);
									return (
										<View key={i} style={s.curso} accessible>
											<View style={s.todo}>
												<T>{c.nombre}</T>
												<T l="detalle" c="suave">
													{[
														c.creditos !== null &&
															`${c.creditos} créditos`,
														c.estado,
													]
														.filter(Boolean)
														.join('. ')}
												</T>
											</View>
											<T
												l={numerica ? 'cuerpoFuerte' : 'detalle'}
												c={numerica ? 'texto' : 'suave'}
											>
												{valor}
											</T>
										</View>
									);
								})}
							</View>
						)}
					</View>
				);
			})}
		</Lista>
	);
}

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		todo: { flex: 1 },
		ciclo: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			minHeight: 68,
			paddingVertical: 9,
		},
		// La raya junta los cursos con su ciclo.
		cursos: {
			marginLeft: 2,
			marginBottom: 14,
			paddingLeft: 14,
			gap: 14,
			borderLeftWidth: 3,
			borderLeftColor: {
				claro: '#4B4FE2',
				rojo: C.texto,
				oscuro: '#A5A8F2',
				negro: '#A5A8F2',
			}[modo],
		},
		curso: { flexDirection: 'row', alignItems: 'center', gap: 12 },
	})
);
