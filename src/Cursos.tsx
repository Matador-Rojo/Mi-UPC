import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { aCursos, LEER_CURSOS, type CursoAula } from './blackboard';
import {
	cicloDe,
	mismoCurso,
	promedio,
	proximaClase,
	type CursoCiclo,
	type Evaluacion,
} from './ciclo';
import { type Datos } from './datosLocales';
import { enModos, L, useEstilos } from './estilo';
import { Icono, type NombreIcono } from './Icono';
import { useLectura } from './Lectura';
import { aIso, deIso, DIAS, numero, sumarDias, type Clase } from './miupc';
import { Fila, Linea, Lista, lugarDe, Pantalla, T, Tarjeta, Vacio, type Refresco } from './piezas';
import { useAhora } from './useAhora';

const APRUEBA = 13;

/** Cursos de este ciclo. Los datos vienen de Mi UPC y el contenido, del aula virtual. */
export function Cursos({
	datos,
	refresco,
	elegido,
	onCurso,
}: {
	datos: Datos;
	refresco: Refresco;
	/** Nombre del curso que se abre al entrar; si falta, el primero. */
	elegido: string | null;
	onCurso: (c: CursoAula) => void;
}) {
	// Primero en silencio; si el alumno pide el contenido y falta entrar, se le muestra la página de Microsoft.
	const [enSilencio, setEnSilencio] = useState(true);
	const { guardado, leyendo, error, leer, lector } = useLectura({
		alumno: datos.alumno,
		de: 'lista',
		guion: LEER_CURSOS,
		convertir: (x) => aCursos(x as Parameters<typeof aCursos>[0]),
		enSilencio,
	});
	const entrar = () => {
		setEnSilencio(false);
		leer();
	};
	const ahora = useAhora();
	const aula = guardado?.datos.filter((c) => c.grupo === 'Este ciclo') ?? [];
	const cursos = datos.ciclo?.cursos;
	const sueltos = aula.filter((a) => !cursos?.some((c) => mismoCurso(c.nombre, a.nombre)));
	const cantidad = cursos?.length ?? aula.length;
	const periodo = cursos?.find((c) => c.periodo)?.periodo;
	const [abierto, setAbierto] = useState<string | null | undefined>(
		() => cursos?.find((c) => elegido && mismoCurso(c.nombre, elegido))?.codigo
	);
	// Sin elegir todavía, va abierto el primero; `null` es que el alumno los cerró todos.
	const actual = abierto === undefined ? cursos?.[0]?.codigo : abierto;

	return (
		<View style={{ flex: 1 }}>
			<Pantalla
				titulo="Cursos"
				sub={
					cantidad
						? [
								periodo && `Ciclo ${cicloDe(periodo)}`,
								`${cantidad} ${cantidad === 1 ? 'curso' : 'cursos'}`,
							]
								.filter(Boolean)
								.join(', ')
						: undefined
				}
				refresco={refresco}
			>
				<View style={{ gap: 12 }}>
					{cursos?.map((c) => {
						const clases = datos.horario?.clases.filter((x) =>
							mismoCurso(x.curso, c.nombre)
						);
						return c.codigo === actual ? (
							<CursoAbierto
								key={c.codigo}
								curso={c}
								clases={clases}
								contenido={aula.find((a) => mismoCurso(a.nombre, c.nombre))}
								leyendo={leyendo}
								error={error}
								onCerrar={() => setAbierto(null)}
								onEntrar={entrar}
								onCurso={onCurso}
							/>
						) : (
							<CursoCerrado
								key={c.codigo}
								curso={c}
								clases={clases}
								ahora={ahora}
								onAbrir={() => setAbierto(c.codigo)}
							/>
						);
					})}
					{sueltos.length > 0 && (
						<Lista>
							{sueltos.map((a, i) => (
								<Fila
									key={a.id}
									primera={!i}
									icono="folder-open"
									titulo={a.nombre}
									sub={
										a.detalle ||
										(cursos ? 'Solo en el aula virtual' : 'Contenido del curso')
									}
									onPress={() => onCurso(a)}
								/>
							))}
						</Lista>
					)}
					{!cantidad && (
						<Vacio>
							{refresco.cargando || leyendo
								? 'Buscando tus cursos…'
								: 'Todavía no se pudieron leer tus cursos.'}
						</Vacio>
					)}
				</View>
			</Pantalla>
			{lector}
		</View>
	);
}

const CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
/** "Hoy, 10:00, A-304" o "Vie 16, 15:00". */
function cuandoToca(clases: Clase[] | undefined, ahora: Date) {
	const p = clases && proximaClase(clases, ahora);
	if (!p) return 'Sin clases con hora';
	const d = deIso(p.clase.fecha);
	const dia = p.clase.fecha === aIso(ahora) ? 'Hoy' : `${CORTOS[d.getDay()]} ${d.getDate()}`;
	return [p.clase.examen && 'Examen', dia, p.clase.inicio, p.clase.aula]
		.filter(Boolean)
		.join(', ');
}

function CursoCerrado({
	curso: c,
	clases,
	ahora,
	onAbrir,
}: {
	curso: CursoCiclo;
	clases?: Clase[];
	ahora: Date;
	onAbrir: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	return (
		<Pressable
			onPress={onAbrir}
			style={({ pressed }) => [s.cerrado, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityState={{ expanded: false }}
		>
			<View style={[s.todo, s.g4]}>
				<T l="tarjeta">{c.nombre}</T>
				<T l="detalle" c="suave">
					{[c.modalidad, c.profesor && `Prof. ${c.profesor}`]
						.filter(Boolean)
						.join('. ') || c.codigo}
				</T>
				<View style={s.reloj}>
					<Icono n="clock" tam={16} color={C.suave} />
					<T l="detalle" c="suave" style={s.todo}>
						{cuandoToca(clases, ahora)}
					</T>
				</View>
			</View>
			<Icono n="caret-down" tam={20} color={C.suave} />
		</Pressable>
	);
}

type Parte = 'contenido' | 'notas' | 'horario' | 'asistencia';
const PARTES: [Parte, string, NombreIcono][] = [
	['contenido', 'Contenido', 'folder-open'],
	['notas', 'Notas', 'exam'],
	['horario', 'Horario', 'clock'],
	['asistencia', 'Asistencia', 'user-check'],
];
function CursoAbierto({
	curso: c,
	clases,
	contenido,
	leyendo,
	error,
	onCerrar,
	onEntrar,
	onCurso,
}: {
	curso: CursoCiclo;
	clases?: Clase[];
	contenido?: CursoAula;
	leyendo: boolean;
	error: string | null;
	onCerrar: () => void;
	onEntrar: () => void;
	onCurso: (c: CursoAula) => void;
}) {
	const { C, s } = useEstilos(estilos);
	const [parte, setParte] = useState<Parte>('notas');
	const { va } = promedio(c.notas ?? [], APRUEBA);
	return (
		<Tarjeta style={s.abierto}>
			<Pressable
				onPress={onCerrar}
				style={s.cabecera}
				accessibilityRole="button"
				accessibilityState={{ expanded: true }}
			>
				<View style={[s.todo, s.g2]}>
					<T l="seccion">{c.nombre}</T>
					<T l="detalle" c="suave">
						{[c.modalidad, c.creditos !== null && `${c.creditos} créditos`]
							.filter(Boolean)
							.join(', ')}
					</T>
					{!!c.profesor && (
						<T l="detalle" c="suave">
							Prof. {c.profesor}
						</T>
					)}
				</View>
				{va !== null ? (
					<View style={s.va}>
						<T l="cifraGrande">{va.toFixed(1)}</T>
						<T l="detalle" c="suave">
							va del ciclo
						</T>
					</View>
				) : (
					<Icono n="caret-up" tam={20} color={C.suave} />
				)}
			</Pressable>
			<View style={s.partes} accessibilityRole="tablist">
				{PARTES.map(([id, nombre, icono]) => {
					const activa = id === parte;
					return (
						<Pressable
							key={id}
							onPress={() =>
								id === 'contenido' && contenido ? onCurso(contenido) : setParte(id)
							}
							style={({ pressed }) => [
								s.parte,
								activa && s.parteActiva,
								pressed && s.presionado,
							]}
							accessibilityRole="tab"
							accessibilityState={{ selected: activa }}
						>
							<Icono n={icono} color={activa ? C.rojo : C.suave} />
							<T
								l="menu"
								c={activa ? 'rojo' : 'suave'}
								numberOfLines={1}
								adjustsFontSizeToFit
								maxFontSizeMultiplier={1.15}
							>
								{nombre}
							</T>
						</Pressable>
					);
				})}
			</View>
			{parte === 'contenido' && (
				<View style={s.g12}>
					<T c="suave">
						{leyendo
							? 'Buscando el contenido en el aula virtual…'
							: (error ?? 'Este curso todavía no aparece en el aula virtual.')}
					</T>
					{!leyendo && <Boton texto="Entrar al aula virtual" onPress={onEntrar} />}
				</View>
			)}
			{parte === 'notas' && <NotasCurso notas={c.notas} />}
			{parte === 'horario' && <HorarioCurso curso={c} clases={clases} />}
			{parte === 'asistencia' && <Asistencia curso={c} />}
		</Tarjeta>
	);
}

function Boton({ texto, onPress }: { texto: string; onPress: () => void }) {
	const { s } = useEstilos(estilos);
	return (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [s.boton, pressed && s.presionado]}
			accessibilityRole="button"
		>
			<T l="detalleFuerte" c="tarjeta">
				{texto}
			</T>
		</Pressable>
	);
}

/** Notas publicadas y simulador: lo que escribes se queda en pantalla, no se guarda ni se envía. */
function NotasCurso({ notas }: { notas?: Evaluacion[] }) {
	const { C, s } = useEstilos(estilos);
	const [simulando, setSimulando] = useState(false);
	const [pruebas, setPruebas] = useState<Record<number, string>>({});
	if (!notas) return <T c="suave">No se pudieron leer las notas de este curso.</T>;
	if (!notas.length) return <T c="suave">UPC todavía no publica notas.</T>;

	const { necesita } = promedio(notas, APRUEBA);
	const con = notas.map((n, i) => ({ ...n, nota: n.nota ?? (pruebas[i]?.trim() || null) }));
	const simulado = promedio(con, APRUEBA);
	const completo = con.every((n) => numero(n.nota) !== null);
	const mensaje = simulando
		? completo && simulado.va !== null
			? `Terminarías con ${simulado.va.toFixed(1)}.`
			: 'Escribe las notas que crees que sacarás.'
		: necesita === 0
			? `Ya aseguraste ${APRUEBA} aunque saques 0 en lo que falta.`
			: necesita !== null && necesita > 20
				? `Con lo que falta ya no se llega a ${APRUEBA}.`
				: `Para terminar con ${APRUEBA} necesitas ${((necesita ?? 0) > 0 ? Math.ceil(necesita! * 10) / 10 : 0).toFixed(1)} en lo que falta.`;
	return (
		<>
			<View>
				{notas.map((n, i) => (
					<View key={i}>
						{i > 0 && <Linea />}
						<View style={s.nota}>
							<T style={s.todo}>{n.nombre}</T>
							<T l="detalle" c="suave" style={s.peso}>
								{n.peso} %
							</T>
							{n.nota === null && simulando ? (
								<TextInput
									style={s.entrada}
									value={pruebas[i] ?? ''}
									onChangeText={(v) => {
										const limpio = v.replace(',', '.');
										if (
											/^(\d{1,2}(\.\d?)?)?$/.test(limpio) &&
											Number(limpio) <= 20
										)
											setPruebas((x) => ({ ...x, [i]: limpio }));
									}}
									keyboardType="decimal-pad"
									placeholder="0-20"
									placeholderTextColor={C.suave}
									accessibilityLabel={`Nota de prueba para ${n.nombre}`}
								/>
							) : (
								<T
									l={n.nota === null ? 'detalle' : 'cuerpoFuerte'}
									c={n.nota === null ? 'suave' : 'texto'}
									style={s.valor}
								>
									{n.nota ?? 'Falta'}
								</T>
							)}
						</View>
					</View>
				))}
			</View>
			{necesita !== null && (
				<View style={s.simulador}>
					<Icono n="calculator" tam={24} color={C.clase} />
					<T l="detalleFuerte" style={s.todo}>
						{mensaje}
					</T>
					<Boton
						texto={simulando ? 'Cerrar' : 'Simular'}
						onPress={() => {
							setSimulando(!simulando);
							setPruebas({});
						}}
					/>
				</View>
			)}
		</>
	);
}

/** Las clases de las próximas cuatro semanas, resumidas en el horario que se repite. */
function HorarioCurso({ curso, clases }: { curso: CursoCiclo; clases?: Clase[] }) {
	const { s } = useEstilos(estilos);
	const hoy = aIso(new Date()),
		limite = sumarDias(hoy, 28);
	const repetidas = new Map<string, { dia: number; clase: Clase }>();
	for (const clase of clases ?? []) {
		if (clase.examen || clase.fecha < hoy || clase.fecha > limite) continue;
		const dia = deIso(clase.fecha).getDay();
		const clave = `${dia}-${clase.inicio}-${clase.fin}-${clase.aula}`;
		if (!repetidas.has(clave)) repetidas.set(clave, { dia, clase });
	}
	const lista = [...repetidas.values()].sort(
		(a, b) =>
			((a.dia + 6) % 7) - ((b.dia + 6) % 7) || a.clase.inicio.localeCompare(b.clase.inicio)
	);
	return (
		<>
			{lista.length ? (
				<View>
					{lista.map(({ dia, clase }, i) => (
						<View key={i}>
							{i > 0 && <Linea />}
							<View style={s.nota}>
								<View style={[s.todo, s.g2]}>
									<T>{DIAS[dia]}</T>
									<T l="detalle" c="suave">
										{lugarDe(clase)}
									</T>
								</View>
								<T l="hora">
									{clase.inicio} a {clase.fin}
								</T>
							</View>
						</View>
					))}
				</View>
			) : (
				<T c="suave">No tiene clases con hora en las próximas semanas.</T>
			)}
			<T l="detalle" c="suave" selectable>
				{[curso.seccion && `NRC ${curso.seccion}`, curso.correoProfesor]
					.filter(Boolean)
					.join('. ')}
			</T>
		</>
	);
}

function Asistencia({ curso: { faltas } }: { curso: CursoCiclo }) {
	const { s } = useEstilos(estilos);
	if (faltas === undefined) return <T c="suave">No se pudo leer la asistencia de este curso.</T>;
	if (faltas === null) return <T c="suave">UPC todavía no registra asistencia.</T>;
	return (
		<View style={s.nota}>
			<View style={[s.todo, s.g2]}>
				<T l="cuerpoFuerte">
					{faltas.faltas === 0
						? 'Sin faltas'
						: `${faltas.faltas} ${faltas.faltas === 1 ? 'falta' : 'faltas'}`}
				</T>
				<T l="detalle" c="suave">
					De {faltas.dictadas} clases dictadas
				</T>
			</View>
			{faltas.porcentaje !== null && <T l="cifra">{faltas.porcentaje} %</T>}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		g2: { gap: 2 },
		g4: { gap: 4 },
		g12: { gap: 12 },
		presionado: { opacity: 0.65 },
		abierto: { gap: 16 },
		cabecera: { flexDirection: 'row', gap: 12 },
		va: { alignItems: 'flex-end' },
		partes: { flexDirection: 'row', gap: 6 },
		parte: {
			flex: 1,
			height: 60,
			borderRadius: 12,
			gap: 4,
			paddingHorizontal: 2,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.recuadro,
		},
		parteActiva: { backgroundColor: C.pildora },
		nota: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7 },
		peso: { minWidth: 44, textAlign: 'right' },
		valor: { minWidth: 52, textAlign: 'right' },
		entrada: {
			...L.cuerpoFuerte,
			minWidth: 64,
			minHeight: 44,
			paddingVertical: 0,
			paddingHorizontal: 8,
			textAlign: 'center',
			borderRadius: 10,
			borderWidth: 1,
			borderColor: C.suave,
			backgroundColor: C.recuadro,
			color: C.texto,
		},
		simulador: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 10,
			padding: 12,
			borderRadius: 14,
			backgroundColor: C.claseSuave,
		},
		boton: {
			alignSelf: 'center',
			paddingVertical: 13,
			paddingHorizontal: 16,
			borderRadius: 12,
			backgroundColor: C.texto,
		},
		cerrado: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			padding: 16,
			borderRadius: 16,
			borderWidth: 1,
			borderColor: C.linea,
			backgroundColor: C.tarjeta,
		},
		reloj: { flexDirection: 'row', alignItems: 'center', gap: 6 },
	})
);
