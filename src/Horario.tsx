import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { enModos, F, useEstilos } from './estilo';
import { aIso, deIso, fechaLarga, lunesDe, sumarDias, type Horario as Datos } from './miupc';

export function Horario({ datos }: { datos?: Datos }) {
	const { C, e, s } = useEstilos(estilos);
	const hoy = aIso(new Date());
	const [dia, setDia] = useState(hoy);
	if (!datos) return <Text style={[e.suave, s.vacio]}>Todavía no se pudo leer tu horario.</Text>;

	const lunes = lunesDe(dia);
	const clases = datos.clases.filter((c) => c.fecha === dia);
	return (
		<View style={s.todo}>
			<View style={s.semana}>
				<Flecha
					texto="‹"
					etiqueta="Semana anterior"
					onPress={() => setDia(sumarDias(dia, -7))}
				/>
				{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((letra, i) => {
					const f = sumarDias(lunes, i),
						activo = f === dia;
					const conClases = datos.clases.some((c) => c.fecha === f);
					return (
						<Pressable
							key={f}
							onPress={() => setDia(f)}
							style={[s.dia, activo && s.diaActivo]}
							accessibilityRole="button"
							accessibilityState={{ selected: activo }}
							accessibilityLabel={`${fechaLarga(deIso(f))}${conClases ? ', con clases' : ''}`}
						>
							<Text style={[e.suave, activo && s.blanco]}>{letra}</Text>
							<Text style={[e.titulo, f === hoy && s.hoy, activo && s.blanco]}>
								{deIso(f).getDate()}
							</Text>
							<View
								style={[
									s.punto,
									conClases && { backgroundColor: activo ? '#FFFFFF' : C.rojo },
								]}
							/>
						</Pressable>
					);
				})}
				<Flecha
					texto="›"
					etiqueta="Semana siguiente"
					onPress={() => setDia(sumarDias(dia, 7))}
				/>
			</View>
			<ScrollView contentContainerStyle={e.contenido}>
				<View style={[e.fila, s.cabecera]}>
					<Text style={e.titulo}>{fechaLarga(deIso(dia))}</Text>
					{dia !== hoy && (
						<Pressable
							onPress={() => setDia(hoy)}
							hitSlop={14}
							accessibilityRole="button"
						>
							<Text style={s.enlace}>Ir a hoy</Text>
						</Pressable>
					)}
				</View>
				{datos.feriados[dia] && (
					<Text style={[e.texto, s.cabecera]}>Feriado: {datos.feriados[dia]}</Text>
				)}
				{clases.length === 0 && <Text style={e.suave}>No tienes clases este día.</Text>}
				{clases.map((c, i) => (
					<View key={i} style={[e.tarjeta, s.clase]}>
						<View style={s.hora}>
							<Text style={e.titulo}>{c.inicio}</Text>
							<Text style={e.suave}>{c.fin}</Text>
						</View>
						<View style={s.todo}>
							<Text style={e.titulo}>{c.curso}</Text>
							<Text style={e.texto}>
								{c.aula ? `Aula ${c.aula}` : 'Sin aula asignada'}
							</Text>
							<Text style={e.suave}>
								{[c.modalidad, c.edificio, c.campus].filter(Boolean).join(' · ')}
							</Text>
						</View>
					</View>
				))}
			</ScrollView>
		</View>
	);
}

function Flecha({
	texto,
	etiqueta,
	onPress,
}: {
	texto: string;
	etiqueta: string;
	onPress: () => void;
}) {
	const { s } = useEstilos(estilos);
	return (
		<Pressable
			onPress={onPress}
			style={s.flecha}
			accessibilityRole="button"
			accessibilityLabel={etiqueta}
		>
			<Text style={s.flechaTexto}>{texto}</Text>
		</Pressable>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		vacio: { padding: 24, textAlign: 'center' },
		semana: {
			flexDirection: 'row',
			alignItems: 'center',
			borderBottomWidth: 1,
			borderColor: C.atmLinea,
			paddingVertical: 8,
		},
		dia: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 12 },
		diaActivo: { backgroundColor: C.boton },
		blanco: { color: '#FFFFFF' },
		hoy: { color: C.rojo },
		punto: { width: 5, height: 5, borderRadius: 3, marginTop: 3 },
		flecha: { width: 34, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
		flechaTexto: { fontFamily: F.editorial, fontSize: 28, color: C.suave },
		cabecera: { marginBottom: 12 },
		enlace: { fontFamily: F.editorial, color: C.rojo, fontSize: 15, fontWeight: '600' },
		clase: { flexDirection: 'row', gap: 12 },
		hora: { minWidth: 52 },
	})
);
