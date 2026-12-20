import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
	abreviar,
	diaEscrito,
	enFrase,
	enTiempo,
	minutosDe,
	mismoCurso,
	proximaClase,
	tituloDe,
	type CursoCiclo,
} from './ciclo';
import { enModos, useEstilos } from './estilo';
import { Icono } from './Icono';
import {
	aIso,
	deIso,
	fechaLarga,
	lunesDe,
	MESES,
	sumarDias,
	type Clase,
	type Horario as Datos,
} from './miupc';
import {
	Etiqueta,
	FilaHora,
	Grupo,
	Linea,
	Lista,
	lugarDe,
	Segmentos,
	Subpantalla,
	T,
	Tarjeta,
	Vacio,
} from './piezas';
import { useAhora } from './useAhora';

type Vista = 'dia' | 'semana' | 'lista';
const NOMBRES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const DIAS_LISTA = 14;
const SEMANAS_ATRAS = 1;
const SEMANAS_ADELANTE = 8;
const clave = (c: Clase) => `${c.fecha} ${c.inicio} ${c.curso}`;

type Comun = { datos: Datos; cursos?: CursoCiclo[]; ahora: Date };

/** El horario completo, en tres vistas: un día, la semana en cuadrícula o las próximas dos semanas en lista. */
export function Horario({
	datos,
	cursos,
	onCurso,
	onVolver,
}: {
	datos?: Datos;
	cursos?: CursoCiclo[];
	/** Abre el curso en Cursos. */
	onCurso: (nombre: string) => void;
	onVolver: () => void;
}) {
	const ahora = useAhora();
	const [vista, setVista] = useState<Vista>('dia');
	const [dia, setDia] = useState(() => aIso(new Date()));
	const comun = datos && { datos, cursos, ahora };
	return (
		<Subpantalla titulo="Horario" onVolver={onVolver}>
			<Segmentos
				ancho
				etiqueta="Vista del horario"
				opciones={[
					['dia', 'Día'],
					['semana', 'Semana'],
					['lista', 'Lista'],
				]}
				valor={vista}
				onCambiar={setVista}
			/>
			{!comun ? (
				<Vacio>Todavía no se pudo leer tu horario.</Vacio>
			) : vista === 'dia' ? (
				<Dia {...comun} dia={dia} onDia={setDia} />
			) : vista === 'semana' ? (
				<Semana {...comun} dia={dia} onDia={setDia} onCurso={onCurso} />
			) : (
				<DosSemanas
					{...comun}
					onDia={(d) => {
						setDia(d);
						setVista('dia');
					}}
				/>
			)}
		</Subpantalla>
	);
}

type PropsDia = Comun & { dia: string; onDia: (d: string) => void };

function Dia({ datos, cursos, ahora, dia, onDia }: PropsDia) {
	const { s } = useEstilos(estilos);
	const { width } = useWindowDimensions();
	const hoy = aIso(ahora);
	const [elegida, setElegida] = useState<string | null>(null);
	const inicio = sumarDias(lunesDe(hoy), -7 * SEMANAS_ATRAS);
	// El domingo solo ocupa sitio si hay clases.
	const dias = Array.from({ length: 7 * (SEMANAS_ATRAS + SEMANAS_ADELANTE) }, (_, i) =>
		sumarDias(inicio, i)
	).filter((d, i) => i % 7 < 6 || d === dia || datos.clases.some((c) => c.fecha === d));
	const ancho = (width - 32 - 5 * 6) / 6;
	const [corrido] = useState(
		() =>
			Math.max(
				0,
				dias.findIndex((d) => d >= lunesDe(dia))
			) *
			(ancho + 6)
	);
	const clases = datos.clases.filter((c) => c.fecha === dia);
	const feriado = datos.feriados[dia];
	const minuto = ahora.getHours() * 60 + ahora.getMinutes();
	const terminada = (c: Clase) =>
		c.fecha < hoy || (c.fecha === hoy && minutosDe(c.fin) <= minuto);
	// Se abre sola la que sigue; si el alumno toca otra, esa.
	const abierta = clases.some((c) => clave(c) === elegida)
		? elegida
		: clases.find((c) => !terminada(c)) && clave(clases.find((c) => !terminada(c))!);

	const bloques: ReactNode[] = [];
	clases.forEach((c, i) => {
		const libre = i ? minutosDe(c.inicio) - minutosDe(clases[i - 1].fin) : 0;
		if (libre >= 30)
			bloques.push(
				<T key={`libre ${i}`} l="detalle" c="suave" style={s.libre}>
					Libre{' '}
					{libre % 60
						? enTiempo(libre)
						: `${libre / 60} ${libre === 60 ? 'hora' : 'horas'}`}
				</T>
			);
		const fin = terminada(c),
			faltan = c.fecha === hoy ? minutosDe(c.inicio) - minuto : null;
		const visible = clave(c) === abierta;
		bloques.push(
			<Pressable
				key={clave(c)}
				onPress={() => setElegida(visible ? 'ninguna' : clave(c))}
				style={({ pressed }) => [
					s.bloque,
					visible && (c.examen ? s.examenAbierto : s.bloqueAbierto),
					pressed && s.presionado,
				]}
				accessibilityRole="button"
				accessibilityState={{ expanded: visible }}
			>
				<View style={s.bloqueFila}>
					<View style={[s.todo, s.g2]}>
						<T l="tarjeta" c={fin ? 'suave' : c.examen ? 'rojo' : 'texto'}>
							{tituloDe(c)}
						</T>
						<T l="detalle" c="suave">
							{fin
								? `${lugarDe(c)}. Terminó`
								: faltan !== null && faltan <= 0
									? 'En curso'
									: faltan !== null && faltan <= 60
										? `Empieza en ${enTiempo(faltan)}`
										: lugarDe(c)}
						</T>
					</View>
					<T l="hora" c={fin ? 'suave' : 'texto'}>
						{c.inicio} a {c.fin}
					</T>
				</View>
				{visible && (
					<>
						<Linea />
						<Detalle clase={c} cursos={cursos} />
					</>
				)}
			</Pressable>
		);
	});

	return (
		<>
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				contentOffset={{ x: corrido, y: 0 }}
				style={s.tira}
				contentContainerStyle={s.dias}
			>
				{dias.map((d) => {
					const activo = d === dia,
						suyas = datos.clases.filter((c) => c.fecha === d),
						examenes = suyas.filter((c) => c.examen).length,
						cuantas = suyas.length;
					// "1 exa." cuando ese día solo hay exámenes.
					const que =
						cuantas && examenes === cuantas
							? 'exa.'
							: cuantas === 1
								? 'clase'
								: 'clases';
					const c = activo ? 'tarjeta' : 'suave';
					return (
						<Pressable
							key={d}
							onPress={() => onDia(d)}
							style={[s.dia, { width: ancho }, activo && s.diaActivo]}
							accessibilityRole="button"
							accessibilityState={{ selected: activo }}
							accessibilityLabel={`${fechaLarga(deIso(d))}, ${cuantas} ${que}`}
						>
							<T l="menu" c={c} maxFontSizeMultiplier={1.1}>
								{NOMBRES[(deIso(d).getDay() + 6) % 7]}
							</T>
							<T
								l="tarjeta"
								c={activo ? 'tarjeta' : d === hoy ? 'rojo' : 'texto'}
								maxFontSizeMultiplier={1.1}
							>
								{deIso(d).getDate()}
							</T>
							<T l="menu" c={c} numberOfLines={1} maxFontSizeMultiplier={1}>
								{cuantas
									? `${cuantas} ${que}`
									: datos.feriados[d]
										? 'Feriado'
										: 'Libre'}
							</T>
						</Pressable>
					);
				})}
			</ScrollView>
			<View style={s.g8}>
				{!!feriado && (
					<T l="cuerpoFuerte" c="ambar" style={s.libre}>
						Feriado: {feriado}
					</T>
				)}
				{bloques.length ? bloques : <Vacio>No tienes clases este día.</Vacio>}
			</View>
		</>
	);
}

/** Aula, modalidad, profesor y NRC de una clase. */
function Detalle({ clase, cursos }: { clase: Clase; cursos?: CursoCiclo[] }) {
	const { s } = useEstilos(estilos);
	const curso = cursos?.find((c) => mismoCurso(c.nombre, clase.curso));
	const dato = (nombre: string, valor: string | null | undefined) => (
		<View style={[s.todo, s.g2]}>
			<T l="detalle" c="suave">
				{nombre}
			</T>
			<T l="cuerpoFuerte">{valor || 'Sin dato'}</T>
		</View>
	);
	return (
		<>
			<View style={s.datos}>
				{dato('Aula', clase.aula ? lugarDe(clase) : 'Sin aula')}
				{dato('Modalidad', clase.modalidad && enFrase(clase.modalidad))}
			</View>
			<View style={s.datos}>
				{dato('Profesor', curso?.profesor)}
				{dato('NRC', curso?.seccion)}
			</View>
		</>
	);
}

const ALTO_HORA = 32;
const ANCHO_HORAS = 28;
const ARRIBA = 52;
function Semana({
	datos,
	cursos,
	ahora,
	dia,
	onDia,
	onCurso,
}: PropsDia & { onCurso: (nombre: string) => void }) {
	const { C, s } = useEstilos(estilos);
	const [elegida, setElegida] = useState<string | null>(null);
	const hoy = aIso(ahora),
		lunes = lunesDe(dia);
	const semana = NOMBRES.map((_, i) => sumarDias(lunes, i));
	const clases = datos.clases.filter((c) => c.fecha >= lunes && c.fecha <= semana[6]);
	const dias = semana.filter((d, i) => i < 6 || clases.some((c) => c.fecha === d));
	const horas = (h: string) => minutosDe(h) / 60;
	const desde = clases.length ? Math.floor(Math.min(...clases.map((c) => horas(c.inicio)))) : 7,
		hasta = clases.length ? Math.ceil(Math.max(...clases.map((c) => horas(c.fin)))) : 18;
	const alto = (h: number) => ARRIBA + (h - desde) * ALTO_HORA;
	const ahoraH = ahora.getHours() + ahora.getMinutes() / 60;
	const actual =
		clases.find((c) => clave(c) === elegida) ??
		proximaClase(clases, ahora)?.clase ??
		clases[0] ??
		null;
	const mes = (d: Date) => MESES[d.getMonth()].toLowerCase();
	const a = deIso(lunes),
		b = deIso(semana[6]);
	const rango = `${a.getDate()}${a.getMonth() === b.getMonth() ? '' : ` ${mes(a)}`} al ${b.getDate()} ${mes(b)}`;
	const flecha = (n: 1 | -1) => (
		<Pressable
			onPress={() => onDia(sumarDias(dia, 7 * n))}
			style={({ pressed }) => [s.flecha, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityLabel={n < 0 ? 'Semana anterior' : 'Semana siguiente'}
		>
			<Icono n={n < 0 ? 'caret-left' : 'caret-right'} tam={20} color={C.suave} />
		</Pressable>
	);
	return (
		<>
			<Tarjeta style={s.semana}>
				<View style={s.rango}>
					{flecha(-1)}
					<Pressable
						onPress={() => onDia(hoy)}
						disabled={lunes === lunesDe(hoy)}
						accessibilityRole="button"
						accessibilityHint="Vuelve a esta semana"
					>
						<T l="detalleFuerte">{rango}</T>
					</Pressable>
					{flecha(1)}
				</View>
				<View style={{ height: alto(hasta) + 6 }}>
					{Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).map((h, i) => (
						<View key={h} style={[s.marca, { top: alto(h) - 8 }]}>
							<T l="menu" c="suave" style={s.marcaHora} maxFontSizeMultiplier={1.15}>
								{i % 2 ? '' : h}
							</T>
							<View style={s.marcaLinea} />
						</View>
					))}
					<View style={s.columnas}>
						{dias.map((d) => (
							<View key={d} style={s.todo}>
								<View style={s.columnaTitulo}>
									<T l="menu" c="suave" maxFontSizeMultiplier={1.1}>
										{NOMBRES[semana.indexOf(d)]}
									</T>
									<View style={[s.numero, d === hoy && s.numeroHoy]}>
										<T
											l="cuerpoFuerte"
											c={d === hoy ? 'tarjeta' : 'texto'}
											maxFontSizeMultiplier={1.1}
										>
											{deIso(d).getDate()}
										</T>
									</View>
								</View>
								{clases
									.filter((c) => c.fecha === d)
									.map((c) => {
										const activa = c === actual;
										return (
											<Pressable
												key={clave(c)}
												onPress={() => setElegida(clave(c))}
												style={[
													s.clase,
													{
														top: alto(horas(c.inicio)) + 1,
														height: Math.max(
															24,
															(horas(c.fin) - horas(c.inicio)) *
																ALTO_HORA -
																2
														),
													},
													c.examen && s.claseExamen,
													activa && !c.examen && s.claseActiva,
												]}
												accessibilityRole="button"
												accessibilityState={{ selected: activa }}
												accessibilityLabel={`${fechaLarga(deIso(d))}, ${c.inicio} a ${c.fin}, ${c.curso}`}
											>
												<T
													l="menu"
													c={activa || c.examen ? 'sobreBoton' : 'clase'}
													maxFontSizeMultiplier={1}
												>
													{abreviar(c.curso)}
												</T>
											</Pressable>
										);
									})}
								{d === hoy && ahoraH >= desde && ahoraH <= hasta && (
									<View style={[s.ahora, { top: alto(ahoraH) - 4 }]}>
										<View style={s.ahoraPunto} />
										<View style={s.ahoraLinea} />
									</View>
								)}
							</View>
						))}
					</View>
				</View>
				<View style={s.leyenda}>
					{['Clase', 'Examen'].map((n, i) => (
						<View key={n} style={s.leyendaParte}>
							<View style={[s.leyendaPunto, i > 0 && s.claseExamen]} />
							<T l="detalle" c="suave">
								{n}
							</T>
						</View>
					))}
				</View>
			</Tarjeta>
			{actual ? (
				<Tarjeta style={s.g14}>
					<View style={s.bloqueFila}>
						<View style={[s.todo, s.g2]}>
							<T l="seccion">{tituloDe(actual)}</T>
							<T l="detalle" c="suave">
								{diaEscrito(deIso(actual.fecha))}, {actual.inicio} a {actual.fin}
							</T>
						</View>
						<Pressable
							onPress={() => onCurso(actual.curso)}
							hitSlop={15}
							accessibilityRole="button"
						>
							<T l="detalleFuerte" c="rojo">
								Abrir curso
							</T>
						</Pressable>
					</View>
					<Linea />
					<Detalle clase={actual} cursos={cursos} />
				</Tarjeta>
			) : (
				<Vacio>No tienes clases esta semana.</Vacio>
			)}
		</>
	);
}

function DosSemanas({ datos, ahora, onDia }: Comun & { onDia: (d: string) => void }) {
	const hoy = aIso(ahora);
	const dias = Array.from({ length: DIAS_LISTA }, (_, i) => sumarDias(hoy, i)).filter(
		(d) => datos.feriados[d] || datos.clases.some((c) => c.fecha === d)
	);
	if (!dias.length) return <Vacio>No tienes clases en las próximas dos semanas.</Vacio>;
	return dias.map((d) => {
		const escrito = diaEscrito(deIso(d));
		const clases = datos.clases.filter((c) => c.fecha === d);
		return (
			<Grupo
				key={d}
				titulo={d === hoy ? `Hoy, ${escrito[0].toLowerCase()}${escrito.slice(1)}` : escrito}
			>
				{!!datos.feriados[d] && (
					<T l="cuerpoFuerte" c="ambar">
						Feriado: {datos.feriados[d]}
					</T>
				)}
				{clases.length > 0 && (
					<Lista>
						{clases.map((c, i) => (
							<FilaHora
								key={i}
								primera={!i}
								horas={[c.inicio]}
								titulo={tituloDe(c)}
								etiqueta={c.examen && <Etiqueta texto="Examen" tono="rojo" />}
								sub={`${c.aula ?? lugarDe(c)}, hasta las ${c.fin}`}
								onPress={() => onDia(d)}
							/>
						))}
					</Lista>
				)}
			</Grupo>
		);
	});
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		g2: { gap: 2 },
		g8: { gap: 8 },
		g14: { gap: 14 },
		presionado: { opacity: 0.65 },
		tira: { marginHorizontal: -16, flexGrow: 0 },
		dias: { paddingHorizontal: 16, gap: 6 },
		dia: {
			minHeight: 76,
			borderRadius: 14,
			gap: 2,
			alignItems: 'center',
			justifyContent: 'center',
			borderWidth: 1,
			borderColor: C.linea,
			backgroundColor: C.tarjeta,
		},
		diaActivo: { backgroundColor: C.texto, borderColor: C.texto },
		libre: { paddingVertical: 2, paddingHorizontal: 16 },
		bloque: {
			padding: 16,
			gap: 12,
			borderRadius: 16,
			borderWidth: 1,
			borderColor: C.linea,
			backgroundColor: C.tarjeta,
		},
		bloqueAbierto: { borderColor: C.claseFuerte },
		examenAbierto: { borderColor: C.boton },
		bloqueFila: { flexDirection: 'row', gap: 8 },
		datos: { flexDirection: 'row', gap: 12 },
		semana: { paddingTop: 8, gap: 4 },
		rango: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			marginHorizontal: -8,
		},
		flecha: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
		marca: {
			position: 'absolute',
			left: 0,
			right: 0,
			height: 16,
			flexDirection: 'row',
			alignItems: 'center',
		},
		marcaHora: { width: ANCHO_HORAS - 8, marginRight: 8, textAlign: 'right' },
		marcaLinea: { flex: 1, height: 1, backgroundColor: C.linea },
		columnas: { flex: 1, flexDirection: 'row', marginLeft: ANCHO_HORAS },
		columnaTitulo: { alignItems: 'center', height: ARRIBA - 4 },
		numero: {
			minWidth: 32,
			height: 28,
			marginTop: 2,
			borderRadius: 14,
			alignItems: 'center',
			justifyContent: 'center',
		},
		numeroHoy: { backgroundColor: C.texto },
		clase: {
			position: 'absolute',
			left: 1,
			right: 1,
			borderRadius: 8,
			paddingTop: 4,
			paddingLeft: 4,
			overflow: 'hidden',
			backgroundColor: C.claseSuave,
		},
		claseActiva: { backgroundColor: C.claseFuerte },
		claseExamen: { backgroundColor: C.boton },
		leyenda: { flexDirection: 'row', gap: 14, paddingTop: 8 },
		leyendaParte: { flexDirection: 'row', alignItems: 'center', gap: 6 },
		leyendaPunto: {
			width: 8,
			height: 8,
			borderRadius: 4,
			backgroundColor: C.claseFuerte,
		},
		ahora: {
			position: 'absolute',
			left: -4,
			right: 1,
			flexDirection: 'row',
			alignItems: 'center',
			pointerEvents: 'none',
		},
		ahoraPunto: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.rojo },
		ahoraLinea: { flex: 1, height: 2, backgroundColor: C.rojo },
	})
);
