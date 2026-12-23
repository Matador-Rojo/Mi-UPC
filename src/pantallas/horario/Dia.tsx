import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Escena } from '../../diseno/Escena';
import { Etiqueta, Pastilla, SignoCurso } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import { enTiempo, lugarDe, minutosDe, mismoCurso, tituloDe } from '../../upc/ciclo';
import { aIso, deIso, fechaLarga, lunesDe, sumarDias, type Clase } from '../../upc/miupc';
import { momentoDe } from './FilaClase';
import { type PropsDia } from './Horario';
import { LineaAhora } from './LineaAhora';

export const DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const SEMANAS_ATRAS = 1;
const SEMANAS_ADELANTE = 8;
const AIRE = 7;

/** Las semanas en una tira y, debajo, el día elegido hora por hora. */
export function Dia(props: PropsDia) {
	const { datos, dia } = props;
	const clases = datos.clases.filter((c) => c.fecha === dia);
	const feriado = datos.feriados[dia];
	return (
		<>
			<Tira {...props} />
			{!!feriado && clases.length > 0 && <T l="cuerpoFuerte">Feriado: {feriado}</T>}
			{clases.length ? (
				<Horas {...props} clases={clases} />
			) : (
				<Escena
					dibujo="dia-libre"
					titulo="Día libre"
					texto={
						feriado
							? `Feriado: ${feriado}.`
							: 'No tienes clases este día. Toca otro día para ver el suyo.'
					}
				/>
			)}
		</>
	);
}

function Tira({ datos, ahora, dia, onDia }: PropsDia) {
	const { modo, C, s } = useEstilos(estilos);
	const tonoDe = useTonoCurso();
	const { width } = useWindowDimensions();
	const inicio = sumarDias(lunesDe(aIso(ahora)), -7 * SEMANAS_ATRAS);
	// El domingo solo ocupa sitio si hay clases.
	const dias = Array.from({ length: 7 * (SEMANAS_ATRAS + SEMANAS_ADELANTE) }, (_, i) =>
		sumarDias(inicio, i)
	).filter((d, i) => i % 7 < 6 || d === dia || datos.clases.some((c) => c.fecha === d));
	const ancho = Math.min(72, (width - 40 - 5 * AIRE) / 6);
	const [corrido] = useState(() => {
		const lugar = dias.findIndex((d) => d >= lunesDe(dia));
		return Math.max(0, lugar) * (ancho + AIRE);
	});
	return (
		<ScrollView
			horizontal
			showsHorizontalScrollIndicator={false}
			contentOffset={{ x: corrido, y: 0 }}
			style={s.tira}
			contentContainerStyle={s.dias}
		>
			{dias.map((d) => {
				const activo = d === dia,
					clases = datos.clases.filter((c) => c.fecha === d);
				return (
					<Pressable
						key={d}
						onPress={() => onDia(d)}
						style={[
							s.dia,
							{ width: ancho, backgroundColor: activo ? C.boton : C.tarjeta },
						]}
						accessibilityRole="button"
						accessibilityState={{ selected: activo }}
						accessibilityLabel={`${fechaLarga(deIso(d))}, ${clases.length} ${clases.length === 1 ? 'clase' : 'clases'}`}
					>
						<T
							l="chico"
							c={activo ? 'sobreBoton' : 'suave'}
							maxFontSizeMultiplier={1.1}
						>
							{DIAS_CORTOS[(deIso(d).getDay() + 6) % 7]}
						</T>
						<T
							l="principal"
							c={activo ? 'sobreBoton' : 'texto'}
							maxFontSizeMultiplier={1.1}
						>
							{deIso(d).getDate()}
						</T>
						{/* Un punto por clase, del color de su curso: se ve qué día viene cargado. */}
						<View style={s.puntos}>
							{clases.slice(0, 5).map((c, i) => (
								<View
									key={i}
									style={[
										s.punto,
										{
											backgroundColor: activo
												? C.sobreBoton
												: modo === 'rojo'
													? '#FFFFFF'
													: tonoDe(c.curso).icono,
										},
									]}
								/>
							))}
						</View>
					</Pressable>
				);
			})}
		</ScrollView>
	);
}

/** Cada clase mide lo que dura; entre ellas se ve el tiempo libre. */
function Horas({ cursos, ahora, dia, clases, onCurso }: PropsDia & { clases: Clase[] }) {
	const { s } = useEstilos(estilos);
	const { fontScale } = useWindowDimensions();
	const alto = 86 * Math.min(1.4, Math.max(1, fontScale));
	const horas = (h: string) => minutosDe(h) / 60;
	const desde = Math.floor(Math.min(...clases.map((c) => horas(c.inicio)))),
		hasta = Math.ceil(Math.max(...clases.map((c) => horas(c.fin))));
	const y = (h: number) => (h - desde) * alto;
	const ahoraH = ahora.getHours() + ahora.getMinutes() / 60;
	return (
		<View style={{ height: y(hasta) + 10 }}>
			{Array.from({ length: hasta - desde + 1 }, (_, i) => (
				<T
					key={i}
					l="chico"
					c="suave"
					style={[s.hora, { top: i * alto - 8 }]}
					maxFontSizeMultiplier={1.15}
				>
					{desde + i}:00
				</T>
			))}
			{/* Detrás de las clases: encima tacharía el nombre de la que está en curso. */}
			{dia === aIso(ahora) && ahoraH >= desde && ahoraH <= hasta && (
				<LineaAhora arriba={y(ahoraH)} izquierda={38} />
			)}
			{clases.map((c, i) => {
				const libre = i ? minutosDe(c.inicio) - minutosDe(clases[i - 1].fin) : 0;
				return (
					<View key={i} style={s.sobrepuesto} pointerEvents="box-none">
						{libre >= 30 && (
							<View
								style={[
									s.libre,
									{
										top: y(horas(clases[i - 1].fin)),
										height: (libre / 60) * alto,
									},
								]}
							>
								<T l="detalle" c="suave">
									{libre % 60
										? `${enTiempo(libre)} libres`
										: `${libre / 60} ${libre === 60 ? 'hora libre' : 'horas libres'}`}
								</T>
							</View>
						)}
						<Bloque
							clase={c}
							arriba={y(horas(c.inicio)) + 3}
							alto={(horas(c.fin) - horas(c.inicio)) * alto - 6}
							detalle={cursos?.find((x) => mismoCurso(x.nombre, c.curso))}
							escala={alto / 86}
							ahora={ahora}
							onPress={() => onCurso(c.curso)}
						/>
					</View>
				);
			})}
		</View>
	);
}

function Bloque({
	clase: c,
	arriba,
	alto,
	escala,
	detalle,
	ahora,
	onPress,
}: {
	clase: Clase;
	arriba: number;
	alto: number;
	/** Cuánto creció todo por el tamaño de letra del teléfono. */
	escala: number;
	detalle?: { profesor: string | null; seccion: string };
	ahora: Date;
	onPress: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const tono = useTonoCurso()(c.curso);
	const momento = momentoDe(c, ahora);
	const pasada = momento === 'pasada';
	const [fondo, texto, suave] = pasada
		? [{ backgroundColor: C.tarjeta }, C.texto, C.suave]
		: [tono.tarjeta, tono.sobre, tono.sobreSuave];
	const faltan =
		c.fecha === aIso(ahora)
			? minutosDe(c.inicio) - ahora.getHours() * 60 - ahora.getMinutes()
			: null;
	const cuando =
		momento === 'ahora'
			? 'Ahora'
			: faltan !== null && faltan <= 60
				? `En ${enTiempo(faltan)}`
				: null;
	const dato = (nombre: string, valor?: string | null) => (
		<View style={s.todo}>
			<T l="chico" color={suave}>
				{nombre}
			</T>
			<T l="cuerpoFuerte" color={texto} numberOfLines={1}>
				{valor || 'Sin dato'}
			</T>
		</View>
	);
	return (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [
				s.bloque,
				{ top: arriba, height: alto },
				fondo,
				alto < 90 * escala && s.bloqueBajo,
				pressed && s.presionado,
			]}
			accessibilityRole="button"
		>
			<View style={s.bloqueFila}>
				<View style={s.todo}>
					<T l="principal" color={texto} numberOfLines={alto < 90 * escala ? 1 : 2}>
						{tituloDe(c)}
					</T>
					<T l="detalle" color={suave} numberOfLines={1}>
						{alto < 90 * escala ? `${lugarDe(c)}, hasta las ${c.fin}` : lugarDe(c)}
					</T>
				</View>
				{pasada ? (
					<Etiqueta texto="Terminó" tono="bien" visto />
				) : c.examen ? (
					<Etiqueta texto="Examen" tono="rojo" />
				) : cuando ? (
					<Pastilla
						texto={cuando}
						fondo={modo === 'rojo' ? '#FFFFFF' : 'rgba(255, 255, 255, 0.24)'}
						letra={tono.sobre}
					/>
				) : (
					<SignoCurso curso={c.curso} color={tono.cifra} tam={30} />
				)}
			</View>
			{alto >= 150 * escala && (
				<>
					<View style={[s.linea, { backgroundColor: texto }]} />
					<View style={s.datos}>
						{dato('Profesor', detalle?.profesor)}
						{dato('NRC', detalle?.seccion)}
					</View>
				</>
			)}
		</Pressable>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		presionado: { opacity: 0.65 },
		tira: { marginHorizontal: -20, flexGrow: 0 },
		dias: { paddingHorizontal: 20, gap: AIRE },
		dia: {
			minHeight: 84,
			borderRadius: 30,
			gap: 2,
			alignItems: 'center',
			justifyContent: 'center',
		},
		puntos: { flexDirection: 'row', gap: 3, height: 6 },
		punto: { width: 6, height: 6, borderRadius: 3 },
		hora: { position: 'absolute', left: 0 },
		sobrepuesto: { ...StyleSheet.absoluteFill },
		libre: {
			position: 'absolute',
			left: 48,
			right: 0,
			alignItems: 'center',
			justifyContent: 'center',
		},
		bloque: {
			position: 'absolute',
			left: 48,
			right: 0,
			borderRadius: 26,
			padding: 18,
			overflow: 'hidden',
		},
		bloqueBajo: { paddingVertical: 12, justifyContent: 'center' },
		bloqueFila: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
		linea: { height: 1, opacity: 0.18, marginTop: 14, marginBottom: 12 },
		datos: { flexDirection: 'row', gap: 12 },
	})
);
