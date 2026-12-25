import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { CuadroCurso, Etiqueta, Grupo, Lista, Vacio } from '../../diseno/piezas';
import { bienSobre, enModos, infoSobre, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ColoresPara } from '../../diseno/tonos';
import {
	comoVa,
	mallaAlDia,
	nivelEscrito,
	type CursoDeMalla,
	type EstadoCurso,
} from '../../upc/ciclo';
import { type Datos } from '../../upc/datosLocales';
import { MALLA } from '../../upc/enlaces';
import { notaFinal } from '../../upc/miupc';
import { type Pagina } from '../../web/PaginaWeb';
import { Cabeza } from './Cabeza';
import { Tablero } from './Tablero';

const aprobado = (c: CursoDeMalla) => c.va === 'aprobado';

/** Cuánto llevas de la carrera y los cursos de cada nivel. Al tocar un curso se ve qué hay que aprobar antes. */
export function Malla({
	datos: { ciclo, historial },
	onPagina,
	onVolver,
}: {
	datos: Datos;
	onPagina: (p: Pagina) => void;
	onVolver: () => void;
}) {
	const situacion = ciclo?.situacion;
	const malla = mallaAlDia(situacion?.malla ?? [], ciclo?.cursos, historial);
	const niveles = (situacion?.niveles ?? []).map(({ nivel }) => {
		const suyos = malla.filter((c) => c.nivel === nivel);
		const aprobados = suyos.filter(aprobado).length;
		return {
			nivel,
			aprobados,
			cursos: suyos.length,
			estado: aprobados === suyos.length ? 'completo' : 'incompleto',
			ahora: suyos.some((c) => c.va === 'en curso'),
		};
	});
	const [elegido, setElegido] = useState<string | null>(null);
	const [abierto, setAbierto] = useState<string | null>(null);
	const actual =
		niveles.find((n) => n.nivel === elegido) ??
		niveles.find((n) => n.ahora) ??
		niveles.find((n) => n.estado === 'incompleto') ??
		niveles[0];
	if (!situacion || !actual)
		return (
			<Subpantalla titulo="Malla curricular" onVolver={onVolver}>
				<Vacio>Todavía no se pudo leer tu malla.</Vacio>
			</Subpantalla>
		);
	const { asignaturas } = situacion;
	const recientes = malla.filter((c) => c.reciente).length;
	const [listos, total] = asignaturas?.total
		? [asignaturas.cumplido + recientes, asignaturas.total]
		: [malla.filter(aprobado).length, malla.length];
	const faltan = Math.max(0, total - listos);
	const cursos = malla.filter((c) => c.nivel === actual.nivel);
	const faltanAqui = actual.cursos - actual.aprobados;
	return (
		<Subpantalla titulo="Malla curricular" onVolver={onVolver}>
			<Cabeza
				rotulo="Cursos aprobados"
				valor={listos}
				resto={`de ${total}`}
				derecha={
					faltan ? `Te ${faltan === 1 ? 'falta' : 'faltan'} ${faltan}` : '¡Completa!'
				}
			/>
			{recientes > 0 && (
				<T l="detalle" c="suave">
					{recientes === 1
						? 'Incluye 1 curso que la UPC todavía no suma a tus créditos.'
						: `Incluye ${recientes} cursos que la UPC todavía no suma a tus créditos.`}
				</T>
			)}
			<Tablero niveles={niveles} elegido={actual.nivel} onElegir={setElegido} />
			<Grupo
				titulo={nivelEscrito(actual.nivel)}
				sub={
					actual.ahora
						? 'En curso'
						: !faltanAqui
							? 'Completo'
							: actual.aprobados
								? `Te ${faltanAqui === 1 ? 'falta' : 'faltan'} ${faltanAqui}`
								: 'Por llevar'
				}
				accion="Ver en el portal"
				onAccion={() => onPagina(MALLA)}
			>
				<ColoresPara cursos={cursos.map((c) => c.nombre)}>
					<Lista>
						{cursos.map((c) => (
							<Curso
								key={c.nombre}
								curso={c}
								abierto={abierto === c.nombre}
								onTocar={() => setAbierto(abierto === c.nombre ? null : c.nombre)}
								requisitos={
									c.codigo === undefined
										? undefined
										: ciclo?.requisitos?.[c.codigo]?.map((r) =>
												comoVa(r, malla, situacion)
											)
								}
							/>
						))}
					</Lista>
				</ColoresPara>
			</Grupo>
		</Subpantalla>
	);
}

const DETALLES = { aprobado: 'aprobado', 'en curso': 'lo llevas ahora', pendiente: 'te falta' };
const ETIQUETAS = {
	aprobado: { texto: 'Aprobado', tono: 'bien' },
	'en curso': { texto: 'En curso', tono: 'info' },
	pendiente: { texto: 'Pendiente' },
} as const;
type Pedido = ReturnType<typeof comoVa>;

function Curso({
	curso: c,
	abierto,
	onTocar,
	requisitos,
}: {
	curso: CursoDeMalla;
	abierto: boolean;
	onTocar: () => void;
	requisitos?: Pedido[];
}) {
	const { C, s } = useEstilos(estilos);
	// Con letra grande, el estado baja: al costado partiría los nombres largos.
	const grande = useWindowDimensions().fontScale > 1.15;
	const estado = c.nota ? (
		<T l="bloque" maxFontSizeMultiplier={1.2}>
			{notaFinal(c.nota)}
		</T>
	) : (
		<Etiqueta {...ETIQUETAS[c.va]} />
	);
	return (
		<View>
			<Pressable
				onPress={onTocar}
				style={({ pressed }) => [s.curso, pressed && s.presionado]}
				accessibilityRole="button"
				accessibilityState={{ expanded: abierto }}
				accessibilityHint="Muestra qué cursos pide antes"
			>
				<View style={c.va === 'pendiente' && s.apagado}>
					<CuadroCurso curso={c.nombre} />
				</View>
				<View style={s.todo}>
					<T l="cuerpoFuerte">{c.nombre}</T>
					{c.creditos !== null && (
						<T l="detalle" c="suave">
							{c.creditos} {c.creditos === 1 ? 'crédito' : 'créditos'}
						</T>
					)}
					{grande && <View style={s.abajo}>{estado}</View>}
				</View>
				{!grande && estado}
				<Icono n={abierto ? 'caret-up' : 'caret-down'} tam={16} color={C.suave} />
			</Pressable>
			{abierto && <Antes va={c.va} requisitos={requisitos} />}
		</View>
	);
}

/** Lo que hay que aprobar antes de llevar un curso y cómo va cada cosa. */
function Antes({ va, requisitos }: { va: EstadoCurso; requisitos?: Pedido[] }) {
	const { modo, C, s } = useEstilos(estilos);
	const ICONOS = {
		aprobado: ['check-circle', bienSobre(C, modo)],
		'en curso': ['clock', infoSobre(C, modo)],
		pendiente: ['lock-key', C.suave],
	} as const;
	const titulo = !requisitos
		? 'Todavía no se pudo leer qué pide este curso.'
		: !requisitos.length
			? 'No pide ningún curso antes.'
			: va !== 'pendiente'
				? 'Para llevarlo se pedía'
				: requisitos.every((r) => r.va === 'aprobado')
					? 'Ya cumples lo que pide'
					: 'Para desbloquearlo necesitas';
	return (
		<View style={s.antes}>
			<T l={requisitos?.length ? 'detalleFuerte' : 'detalle'} c="suave">
				{titulo}
			</T>
			{requisitos?.map((r) => (
				<View key={r.nombre} style={s.requisito} accessible>
					<Icono
						n={ICONOS[r.va][0]}
						tam={22}
						relleno={r.va === 'aprobado'}
						color={ICONOS[r.va][1]}
					/>
					<View style={s.todo}>
						<T l="cuerpoFuerte">{r.nombre}</T>
						<T l="detalle" c="suave">
							{[r.detalle, DETALLES[r.va]]
								.filter(Boolean)
								.join(', ')
								.replace(/^\p{L}/u, (l) => l.toUpperCase())}
						</T>
					</View>
				</View>
			))}
		</View>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		curso: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 13,
			minHeight: 68,
			paddingVertical: 11,
		},
		apagado: { opacity: 0.45 },
		abajo: { alignSelf: 'flex-start', marginTop: 6 },
		presionado: { opacity: 0.65 },
		// Alineado con el nombre del curso.
		antes: { gap: 12, marginLeft: 59, paddingBottom: 18 },
		requisito: { flexDirection: 'row', alignItems: 'center', gap: 11 },
	})
);
