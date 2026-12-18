import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { enModos, F, useEstilos } from './estilo';
import { nota, type Programa } from './miupc';

export function Notas({ programas }: { programas?: Programa[] }) {
	const { e, s } = useEstilos(estilos);
	const [abierto, setAbierto] = useState<string | null>(
		programas?.[0]?.periodos[0] ? `0-${programas[0].periodos[0].periodo}` : null
	);
	if (!programas)
		return <Text style={[e.suave, s.vacio]}>Todavía no se pudo leer tu historial.</Text>;
	return (
		<ScrollView contentContainerStyle={e.contenido}>
			{programas.map((g, i) => (
				<View key={i}>
					<View style={e.tarjeta}>
						<Text style={e.suave}>{g.nombre}</Text>
						<Text style={s.promedio}>{g.promedio ?? '—'}</Text>
						<Text style={e.suave}>Promedio acumulado publicado por UPC</Text>
					</View>
					{g.periodos.map((p) => {
						const clave = `${i}-${p.periodo}`,
							visible = abierto === clave;
						return (
							<View key={clave} style={e.tarjeta}>
								<Pressable
									onPress={() => setAbierto(visible ? null : clave)}
									style={[e.fila, s.periodo]}
									accessibilityRole="button"
									accessibilityState={{ expanded: visible }}
								>
									<View style={s.todo}>
										<Text style={e.titulo}>
											{p.periodo.slice(0, 4)}-{p.periodo.slice(4)}
										</Text>
										<Text style={e.suave}>
											{[
												p.promedio ? `Promedio ${p.promedio}` : null,
												p.merito && `Mérito ${p.merito}`,
												p.tercio,
											]
												.filter(Boolean)
												.join(' · ') || `${p.cursos.length} cursos`}
										</Text>
									</View>
									<Text style={s.signo}>{visible ? '−' : '+'}</Text>
								</Pressable>
								{visible &&
									p.cursos.map((c, j) => (
										<View key={j} style={[e.fila, s.curso]}>
											<View style={s.todo}>
												<Text style={e.texto}>{c.nombre}</Text>
												<Text style={e.suave}>
													{[
														c.creditos !== null &&
															`${c.creditos} créditos`,
														c.estado,
													]
														.filter(Boolean)
														.join(' · ')}
												</Text>
											</View>
											<Text style={c.nota === null ? e.suave : e.titulo}>
												{nota(c.nota)}
											</Text>
										</View>
									))}
							</View>
						);
					})}
				</View>
			))}
		</ScrollView>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		vacio: { padding: 24, textAlign: 'center' },
		promedio: { fontFamily: F.editorial, fontSize: 40, fontWeight: '700', color: C.texto },
		periodo: { minHeight: 44 },
		signo: { fontFamily: F.editorial, fontSize: 24, color: C.suave },
		curso: { borderTopWidth: 1, borderColor: C.atmLinea, paddingTop: 10, marginTop: 10 },
	})
);
