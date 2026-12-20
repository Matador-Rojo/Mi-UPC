import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { cicloDe, resumenNiveles, type Avance, type Situacion } from './ciclo';
import { type Datos } from './datosLocales';
import { MALLA } from './enlaces';
import { enModos, useEstilos } from './estilo';
import { Icono } from './Icono';
import { aIso, deIso, MESES, nota, type Programa } from './miupc';
import { type Pagina } from './Perfil';
import {
	Etiqueta,
	Fila,
	Grupo,
	Linea,
	Lista,
	Pantalla,
	Subpantalla,
	T,
	Tarjeta,
	Vacio,
	type Refresco,
} from './piezas';

export type DetalleAcademico = 'Requisitos' | 'Notas' | 'Malla';

/** Avance de la carrera, notas de todos los ciclos, malla y calendario. El detalle de cada uno se abre aparte. */
export function Academico({
	datos,
	refresco,
	onDetalle,
}: {
	datos: Datos;
	refresco: Refresco;
	onDetalle: (d: DetalleAcademico) => void;
}) {
	const { situacion, calendario } = datos.ciclo ?? {};
	const falta = (que: string) =>
		refresco.cargando ? `Buscando ${que}…` : `Todavía no se pudo leer ${que}.`;
	const nivel = situacion?.niveles.find((n) => n.estado === 'en curso')?.nivel;
	const programa = datos.historial?.[0];
	return (
		<Pantalla
			titulo="Académico"
			sub={[datos.alumno.carrera, nivel && `nivel ${nivel}`].filter(Boolean).join(', ')}
			refresco={refresco}
		>
			<Grupo titulo="Situación académica">
				{situacion ? (
					<Progreso situacion={situacion} onRequisitos={() => onDetalle('Requisitos')} />
				) : (
					<Vacio>{falta('tu avance')}</Vacio>
				)}
			</Grupo>
			<Grupo
				titulo="Historial de notas"
				accion={programa && 'Ver cursos'}
				onAccion={() => onDetalle('Notas')}
			>
				{programa ? (
					<Promedios programa={programa} />
				) : (
					<Vacio>{falta('tu historial')}</Vacio>
				)}
			</Grupo>
			<Grupo
				titulo="Malla"
				accion={situacion?.niveles.length ? 'Abrir malla' : undefined}
				onAccion={() => onDetalle('Malla')}
			>
				{situacion?.niveles.length ? (
					<Tarjeta>
						<Niveles situacion={situacion} />
						<T l="detalle" c="suave">
							{resumenNiveles(situacion.niveles)}
						</T>
					</Tarjeta>
				) : (
					<Vacio>{falta('tu malla')}</Vacio>
				)}
			</Grupo>
			<Calendario fechas={calendario} vacio={falta('el calendario')} />
		</Pantalla>
	);
}

/** Anillo de avance con dos mitades que giran: así no hace falta una librería de dibujo. */
function Anillo({ porcentaje, rojo }: { porcentaje: number; rojo: boolean }) {
	const { C, s } = useEstilos(estilos);
	const grados = porcentaje * 3.6;
	const color = rojo ? C.rojo : C.claseFuerte;
	const giro = (g: number) => ({
		borderTopColor: color,
		borderRightColor: color,
		transform: [{ rotate: `${g - 135}deg` }],
	});
	return (
		<View style={s.anillo}>
			<View style={[s.aro, s.aroBase]} />
			<View style={[s.mitad, s.mitadDerecha]}>
				<View style={[s.aro, s.aroDerecha, giro(Math.min(grados, 180))]} />
			</View>
			{grados > 180 && (
				<View style={s.mitad}>
					<View style={[s.aro, s.aroIzquierda, giro(grados)]} />
				</View>
			)}
			<T l="tarjeta" maxFontSizeMultiplier={1.2}>
				{porcentaje} %
			</T>
		</View>
	);
}

const de = (a: Avance) => (a.total ? `${a.cumplido} de ${a.total}` : 'Sin dato');
const listo = (a: Avance) => a.porcentaje >= 100;

function Progreso({
	situacion: { creditos, electivos, ingles, egreso },
	onRequisitos,
}: {
	situacion: Situacion;
	onRequisitos: () => void;
}) {
	const { s } = useEstilos(estilos);
	return (
		<Tarjeta style={s.progreso}>
			<View style={s.anillos}>
				{[creditos, electivos, ingles].map((a, i) => (
					<View
						key={a.nombre}
						style={s.avance}
						accessible
						accessibilityLabel={`${a.nombre}: ${a.porcentaje} por ciento, ${de(a)}`}
					>
						<Anillo porcentaje={a.porcentaje} rojo={!i} />
						<View style={s.centro}>
							<T l="cuerpoFuerte">{a.nombre}</T>
							<T l="detalle" c="suave">
								{a === ingles && a.total ? `Nivel ${de(a)}` : de(a)}
							</T>
						</View>
					</View>
				))}
			</View>
			<View>
				<Fila
					icono="list-checks"
					titulo="Requisitos de egreso"
					sub={`${egreso.filter(listo).length} de ${egreso.length} cumplidos`}
					onPress={onRequisitos}
				/>
			</View>
		</Tarjeta>
	);
}

const CICLOS = 4;
/** Promedio acumulado y los últimos ciclos en barras. */
function Promedios({ programa }: { programa: Programa }) {
	const { s } = useEstilos(estilos);
	const ciclos = programa.periodos
		.filter((p) => p.promedio)
		.sort((a, b) => a.periodo.localeCompare(b.periodo))
		.slice(-CICLOS);
	const tercio = programa.periodos.find((p) => p.tercio)?.tercio;
	return (
		<Tarjeta>
			<View style={s.resumen}>
				<View style={s.todo}>
					<T l="cifraGrande">{programa.promedio ?? '—'}</T>
					<T l="detalle" c="suave">
						Promedio acumulado
					</T>
				</View>
				{!!tercio && <Etiqueta texto={tercio} tono="bien" />}
			</View>
			{ciclos.length > 0 && (
				<View style={s.barras}>
					{ciclos.map((p, i) => (
						<View
							key={p.periodo}
							style={s.barra}
							accessible
							accessibilityLabel={`${cicloDe(p.periodo)}: promedio ${p.promedio}`}
						>
							<T l="detalleFuerte" maxFontSizeMultiplier={1.3}>
								{(Math.round(p.promedio! * 10) / 10).toFixed(1)}
							</T>
							{/* La escala empieza en 0 para no exagerar las diferencias entre ciclos. */}
							<View
								style={[
									s.columna,
									i === ciclos.length - 1 && s.columnaUltima,
									{ height: (p.promedio! / 20) * 108 },
								]}
							/>
							<T l="detalle" c="suave" maxFontSizeMultiplier={1.3} numberOfLines={1}>
								{cicloDe(p.periodo)}
							</T>
						</View>
					))}
				</View>
			)}
		</Tarjeta>
	);
}

/** Los niveles de la malla en una fila. Con `onElegir` se puede tocar cada uno. */
function Niveles({
	situacion,
	elegido,
	onElegir,
}: {
	situacion: Situacion;
	elegido?: string;
	onElegir?: (nivel: string) => void;
}) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.niveles}>
			{situacion.niveles.map(({ nivel, estado }) => (
				<Pressable
					key={nivel}
					onPress={() => onElegir?.(nivel)}
					disabled={!onElegir}
					hitSlop={{ top: 4, bottom: 4 }}
					style={[
						s.nivel,
						estado === 'aprobado' && s.nivelAprobado,
						estado === 'en curso' && s.nivelEnCurso,
						nivel === elegido && s.nivelElegido,
					]}
					accessible
					accessibilityRole={onElegir ? 'button' : undefined}
					accessibilityState={onElegir && { selected: nivel === elegido }}
					accessibilityLabel={`Nivel ${nivel}, ${estado}`}
				>
					<T
						l="detalleFuerte"
						maxFontSizeMultiplier={1.15}
						c={
							estado === 'aprobado'
								? 'sobreBoton'
								: estado === 'en curso'
									? 'rojo'
									: 'suave'
						}
					>
						{nivel === 'Inicial' ? '0' : nivel}
					</T>
				</Pressable>
			))}
		</View>
	);
}

const FECHAS_A_LA_VISTA = 3;
function Calendario({
	fechas,
	vacio,
}: {
	fechas?: NonNullable<Datos['ciclo']>['calendario'];
	vacio: string;
}) {
	const { s } = useEstilos(estilos);
	const [todas, setTodas] = useState(false);
	const hoy = aIso(new Date());
	const futuras = fechas?.filter((f) => f.hasta >= hoy);
	const corta = (iso: string) => {
		const d = deIso(iso);
		return `${String(d.getDate()).padStart(2, '0')} ${MESES[d.getMonth()].toLowerCase()}`;
	};
	return (
		<Grupo
			titulo="Calendario académico"
			accion={
				futuras && futuras.length > FECHAS_A_LA_VISTA
					? todas
						? 'Ver menos'
						: 'Ver todo'
					: undefined
			}
			onAccion={() => setTodas(!todas)}
		>
			{!futuras ? (
				<Vacio>{vacio}</Vacio>
			) : !futuras.length ? (
				<Vacio>No quedan fechas en este ciclo.</Vacio>
			) : (
				<Lista>
					{futuras.slice(0, todas ? undefined : FECHAS_A_LA_VISTA).map((f, i) => (
						<View key={i}>
							{i > 0 && <Linea />}
							<View style={s.fecha} accessible>
								<T l="hora" c="rojo" style={s.fechaDia}>
									{corta(f.desde)}
								</T>
								<View style={s.todo}>
									<T>{f.nombre}</T>
									{f.hasta !== f.desde && (
										<T l="detalle" c="suave">
											Hasta el {corta(f.hasta)}
										</T>
									)}
								</View>
								{f.feriado && <Etiqueta texto="Feriado" tono="ambar" />}
							</View>
						</View>
					))}
				</Lista>
			)}
		</Grupo>
	);
}

/** Lo que se abre desde Académico: requisitos, cursos de cada ciclo o la malla completa. */
export function AcademicoDetalle({
	que,
	datos,
	onPagina,
	onVolver,
}: {
	que: DetalleAcademico;
	datos: Datos;
	onPagina: (p: Pagina) => void;
	onVolver: () => void;
}) {
	const situacion = datos.ciclo?.situacion;
	if (que === 'Notas')
		return (
			<Subpantalla titulo="Historial de notas" onVolver={onVolver}>
				{datos.historial?.map((g, i) => (
					<Grupo key={i} titulo={g.nombre}>
						<Ciclos programa={g} />
					</Grupo>
				))}
			</Subpantalla>
		);
	return (
		<Subpantalla
			titulo={que === 'Malla' ? 'Malla' : 'Requisitos de egreso'}
			onVolver={onVolver}
		>
			{!situacion ? (
				<Vacio>Todavía no se pudo leer tu avance.</Vacio>
			) : que === 'Malla' ? (
				<MallaCompleta situacion={situacion} onPagina={onPagina} />
			) : (
				<Requisitos egreso={situacion.egreso} />
			)}
		</Subpantalla>
	);
}

function Requisitos({ egreso }: { egreso: Avance[] }) {
	const { C, s } = useEstilos(estilos);
	return (
		<Lista>
			{egreso.map((a, i) => (
				<View key={a.nombre}>
					{i > 0 && <Linea />}
					<View style={s.requisito} accessible>
						{listo(a) ? (
							<Icono n="check-circle" tam={24} relleno color={C.bien} />
						) : (
							<View style={s.pendiente} />
						)}
						<T l="cuerpoFuerte" style={s.todo}>
							{a.nombre}
						</T>
						<T l="detalle" c="suave">
							{listo(a) ? 'Cumplido' : de(a)}
						</T>
					</View>
				</View>
			))}
		</Lista>
	);
}

function Ciclos({ programa }: { programa: Programa }) {
	const { C, s } = useEstilos(estilos);
	const [abierto, setAbierto] = useState<string | null>(programa.periodos[0]?.periodo ?? null);
	return (
		<Lista>
			{programa.periodos.map((p, i) => {
				const visible = abierto === p.periodo;
				return (
					<View key={p.periodo}>
						{i > 0 && <Linea />}
						<Pressable
							onPress={() => setAbierto(visible ? null : p.periodo)}
							style={s.ciclo}
							accessibilityRole="button"
							accessibilityState={{ expanded: visible }}
						>
							<View style={[s.todo, s.g2]}>
								<T l="tarjeta">{cicloDe(p.periodo)}</T>
								<T l="detalle" c="suave">
									{[p.merito && `Mérito ${p.merito}`, p.tercio]
										.filter(Boolean)
										.join('. ') || `${p.cursos.length} cursos`}
								</T>
							</View>
							{!!p.promedio && <T l="cifra">{p.promedio}</T>}
							<Icono
								n={visible ? 'caret-up' : 'caret-down'}
								tam={20}
								color={C.suave}
							/>
						</Pressable>
						{visible &&
							p.cursos.map((c, j) => (
								<Materia
									key={j}
									nombre={c.nombre}
									sub={[c.creditos !== null && `${c.creditos} créditos`, c.estado]
										.filter(Boolean)
										.join('. ')}
									valor={nota(c.nota)}
								/>
							))}
					</View>
				);
			})}
		</Lista>
	);
}

function Materia({ nombre, sub, valor }: { nombre: string; sub: string; valor: string }) {
	const { s } = useEstilos(estilos);
	return (
		<>
			<Linea />
			<View style={s.materia}>
				<View style={[s.todo, s.g2]}>
					<T>{nombre}</T>
					{!!sub && (
						<T l="detalle" c="suave">
							{sub}
						</T>
					)}
				</View>
				<T
					l={/^\d/.test(valor) ? 'cuerpoFuerte' : 'detalle'}
					c={/^\d/.test(valor) ? 'texto' : 'suave'}
				>
					{valor}
				</T>
			</View>
		</>
	);
}

function MallaCompleta({
	situacion,
	onPagina,
}: {
	situacion: Situacion;
	onPagina: (p: Pagina) => void;
}) {
	const { niveles, malla } = situacion;
	const [nivel, setNivel] = useState(
		(niveles.find((n) => n.estado === 'en curso') ?? niveles[0])?.nivel
	);
	const cursos = malla.filter((c) => c.nivel === nivel);
	return (
		<>
			<Tarjeta>
				<Niveles situacion={situacion} elegido={nivel} onElegir={setNivel} />
				<T l="detalle" c="suave">
					{resumenNiveles(niveles)}
				</T>
			</Tarjeta>
			<Grupo
				titulo={nivel === 'Inicial' ? 'Nivel inicial' : `Nivel ${nivel}`}
				accion="Ver en el portal"
				onAccion={() => onPagina(MALLA)}
			>
				<Lista>
					{cursos.map((c, i) => {
						const estado = /^cumplid/i.test(c.estado ?? '')
							? 'Aprobado'
							: /^matriculad/i.test(c.estado ?? '')
								? 'En curso'
								: 'Pendiente';
						return (
							<Fila
								key={i}
								primera={!i}
								titulo={c.nombre}
								sub={c.creditos === null ? null : `${c.creditos} créditos`}
								derecha={
									c.nota ? (
										<T l="cuerpoFuerte">{nota(c.nota)}</T>
									) : (
										<Etiqueta
											texto={estado}
											tono={
												estado === 'Aprobado'
													? 'bien'
													: estado === 'En curso'
														? 'ambar'
														: 'suave'
											}
										/>
									)
								}
							/>
						);
					})}
				</Lista>
			</Grupo>
		</>
	);
}

const ANILLO = 84;
const GROSOR = 8.4;
const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		g2: { gap: 2 },
		centro: { alignItems: 'center' },
		progreso: { paddingBottom: 4 },
		anillos: { flexDirection: 'row' },
		avance: { flex: 1, alignItems: 'center', gap: 8 },
		anillo: { width: ANILLO, height: ANILLO, alignItems: 'center', justifyContent: 'center' },
		aro: {
			position: 'absolute',
			left: 0,
			top: 0,
			width: ANILLO,
			height: ANILLO,
			borderRadius: ANILLO / 2,
			borderWidth: GROSOR,
			borderColor: 'transparent',
		},
		aroBase: { borderColor: C.linea },
		aroDerecha: { left: -ANILLO / 2 },
		aroIzquierda: { left: 2 },
		// Dos puntos de más hacia afuera: si no, el redondeo de píxeles recorta el borde.
		mitad: {
			position: 'absolute',
			left: -2,
			top: 0,
			width: ANILLO / 2 + 2,
			height: ANILLO,
			overflow: 'hidden',
		},
		mitadDerecha: { left: ANILLO / 2 },
		resumen: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
		barras: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
		barra: { flex: 1, maxWidth: 120, alignItems: 'center', gap: 6 },
		columna: { alignSelf: 'stretch', borderRadius: 8, backgroundColor: C.lila },
		columnaUltima: { backgroundColor: C.boton },
		niveles: { flexDirection: 'row', gap: 4 },
		nivel: {
			flex: 1,
			height: 40,
			borderRadius: 10,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.recuadro,
		},
		nivelAprobado: { backgroundColor: C.claseFuerte },
		nivelEnCurso: { backgroundColor: C.pildora },
		nivelElegido: { borderWidth: 2, borderColor: C.texto },
		fecha: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
		fechaDia: { minWidth: 60 },
		requisito: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
		pendiente: {
			width: 20,
			height: 20,
			margin: 2,
			borderRadius: 10,
			borderWidth: 1.5,
			borderColor: C.suave,
		},
		ciclo: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			minHeight: 60,
			paddingVertical: 12,
		},
		materia: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
	})
);
