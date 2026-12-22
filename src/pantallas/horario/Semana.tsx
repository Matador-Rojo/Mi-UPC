import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CuadroCurso, Redondo, SignoCurso, Tarjeta, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import {
	diaEscrito,
	enFrase,
	fechaCuota,
	lugarDe,
	minutosDe,
	mismoCurso,
	proximaClase,
	tituloDe,
} from '../../upc/ciclo';
import { aIso, deIso, fechaLarga, lunesDe, sumarDias, type Clase } from '../../upc/miupc';
import { DIAS_CORTOS } from './Dia';
import { type PropsDia } from './Horario';
import { LineaAhora } from './LineaAhora';

const ALTO_HORA = 46;
const ANCHO_HORAS = 40;
const ARRIBA = 66;
const clave = (c: Clase) => `${c.fecha} ${c.inicio} ${c.curso}`;

/** La semana en cuadrícula; al tocar una clase se ve su detalle debajo. */
export function Semana({ datos, cursos, ahora, dia, onDia, onCurso }: PropsDia) {
	const { modo, C, s } = useEstilos(estilos);
	const tonoDe = useTonoCurso();
	const [elegida, setElegida] = useState<string | null>(null);
	const hoy = aIso(ahora),
		lunes = lunesDe(dia);
	const semana = DIAS_CORTOS.map((_, i) => sumarDias(lunes, i));
	const clases = datos.clases.filter((c) => c.fecha >= lunes && c.fecha <= semana[6]);
	const dias = semana.filter((d, i) => i < 6 || clases.some((c) => c.fecha === d));
	const horas = (h: string) => minutosDe(h) / 60;
	const desde = clases.length ? Math.floor(Math.min(...clases.map((c) => horas(c.inicio)))) : 7,
		hasta = clases.length ? Math.ceil(Math.max(...clases.map((c) => horas(c.fin)))) : 18;
	const y = (h: number) => ARRIBA + (h - desde) * ALTO_HORA;
	const ahoraH = ahora.getHours() + ahora.getMinutes() / 60;
	const actual =
		clases.find((c) => clave(c) === elegida) ??
		proximaClase(clases, ahora)?.clase ??
		clases[0] ??
		null;
	const a = deIso(lunes),
		b = deIso(semana[6]);
	const rango = `${a.getMonth() === b.getMonth() ? a.getDate() : fechaCuota(lunes)} al ${fechaCuota(semana[6])}`;
	const borde = modo === 'claro' ? C.texto : '#FFFFFF';
	return (
		<>
			<View style={s.rango}>
				<Redondo
					icono="caret-left"
					etiqueta="Semana anterior"
					onPress={() => onDia(sumarDias(dia, -7))}
				/>
				<Pressable
					onPress={() => onDia(hoy)}
					disabled={lunes === lunesDe(hoy)}
					style={s.todo}
					accessibilityRole="button"
					accessibilityHint="Vuelve a esta semana"
				>
					<T l="cuerpoFuerte" style={s.centro}>
						{rango}
					</T>
				</Pressable>
				<Redondo
					icono="caret-right"
					etiqueta="Semana siguiente"
					onPress={() => onDia(sumarDias(dia, 7))}
				/>
			</View>
			<View style={{ height: y(hasta) + 10 }}>
				{Array.from({ length: hasta - desde + 1 }, (_, i) => (
					<View key={i} style={[s.marca, { top: y(desde + i) - 9 }]}>
						<T l="chico" c="suave" style={s.hora} maxFontSizeMultiplier={1.1}>
							{desde + i}:00
						</T>
						<View style={s.linea} />
					</View>
				))}
				<View style={s.columnas}>
					{dias.map((d) => (
						<View key={d} style={[s.columna, d === hoy && s.columnaHoy]}>
							<T l="chico" c="suave" style={s.centro} maxFontSizeMultiplier={1.1}>
								{DIAS_CORTOS[semana.indexOf(d)]}
							</T>
							<T l="seccion" style={s.centro} maxFontSizeMultiplier={1.1}>
								{deIso(d).getDate()}
							</T>
							{clases
								.filter((c) => c.fecha === d)
								.map((c) => {
									const tono = tonoDe(c.curso);
									const alto = Math.max(
										26,
										(horas(c.fin) - horas(c.inicio)) * ALTO_HORA - 5
									);
									return (
										<Pressable
											key={clave(c)}
											onPress={() => setElegida(clave(c))}
											style={[
												s.clase,
												{
													top: y(horas(c.inicio)) + 2,
													height: alto,
													backgroundColor: tono.solido,
													borderColor:
														c === actual ? borde : 'transparent',
												},
											]}
											accessibilityRole="button"
											accessibilityState={{ selected: c === actual }}
											accessibilityLabel={`${fechaLarga(deIso(d))}, ${c.inicio} a ${c.fin}, ${tituloDe(c)}`}
										>
											{alto > 50 && (
												<SignoCurso
													curso={c.curso}
													color={tono.cifra}
													tam={22}
													conNivel
												/>
											)}
											<T
												l="chicoFuerte"
												color={
													c.examen &&
													modo !== 'claro' &&
													modo !== 'oscuro'
														? '#E50A17'
														: tono.sobre
												}
												style={s.aula}
												numberOfLines={1}
												maxFontSizeMultiplier={1}
											>
												{c.examen ? 'Examen' : (c.aula ?? 'Virtual')}
											</T>
										</Pressable>
									);
								})}
							{d === hoy && ahoraH >= desde && ahoraH <= hasta && (
								<LineaAhora arriba={y(ahoraH)} />
							)}
						</View>
					))}
				</View>
			</View>
			{actual ? (
				<Detalle
					clase={actual}
					curso={cursos?.find((c) => mismoCurso(c.nombre, actual.curso))}
					onCurso={() => onCurso(actual.curso)}
				/>
			) : (
				<Vacio>No tienes clases esta semana.</Vacio>
			)}
		</>
	);
}

function Detalle({
	clase,
	curso,
	onCurso,
}: {
	clase: Clase;
	curso?: { profesor: string | null; seccion: string };
	onCurso: () => void;
}) {
	const { s } = useEstilos(estilos);
	const dato = (nombre: string, valor: string | null | undefined) => (
		<View style={s.dato}>
			<T l="detalle" c="suave">
				{nombre}
			</T>
			<T l="cuerpoFuerte">{valor || 'Sin dato'}</T>
		</View>
	);
	return (
		<Tarjeta>
			<View style={s.detalle}>
				<CuadroCurso curso={clase.curso} />
				<View style={s.todo}>
					<T l="tarjeta">{tituloDe(clase)}</T>
					<T l="detalle" c="suave">
						{diaEscrito(deIso(clase.fecha))}, {clase.inicio} a {clase.fin}
					</T>
				</View>
				<Pressable onPress={onCurso} hitSlop={15} accessibilityRole="button">
					<T l="detalleFuerte" c="enlace">
						Ver curso
					</T>
				</Pressable>
			</View>
			<View style={s.datos}>
				{dato('Aula', clase.aula ? lugarDe(clase) : 'Sin aula')}
				{dato('Modalidad', clase.modalidad && enFrase(clase.modalidad))}
				{dato('Profesor', curso?.profesor)}
				{dato('NRC', curso?.seccion)}
			</View>
		</Tarjeta>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		centro: { textAlign: 'center' },
		rango: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: -8 },
		marca: {
			position: 'absolute',
			left: 0,
			right: 0,
			height: 18,
			flexDirection: 'row',
			alignItems: 'center',
		},
		hora: { width: ANCHO_HORAS },
		linea: { flex: 1, height: 1, opacity: 0.6, backgroundColor: C.linea },
		columnas: { flex: 1, flexDirection: 'row', gap: 4, marginLeft: ANCHO_HORAS },
		columna: { flex: 1, paddingTop: 7, borderRadius: 20 },
		columnaHoy: { backgroundColor: C.tarjeta },
		clase: {
			position: 'absolute',
			left: 0,
			right: 0,
			borderRadius: 15,
			borderWidth: 2.5,
			alignItems: 'center',
			justifyContent: 'center',
			gap: 4,
			overflow: 'hidden',
		},
		aula: { fontSize: 11.5, lineHeight: 15 },
		detalle: { flexDirection: 'row', alignItems: 'center', gap: 13 },
		datos: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, marginTop: 14 },
		dato: { width: '50%', paddingRight: 8 },
	})
);
