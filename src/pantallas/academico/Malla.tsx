import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AroCuenta } from '../../diseno/Cuenta';
import { Subpantalla } from '../../diseno/Pantalla';
import { Barra, CuadroCurso, Etiqueta, Grupo, Lista, Tarjeta, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ColoresPara, useTonos } from '../../diseno/tonos';
import { resumenNiveles, type CursoMalla, type Situacion } from '../../upc/ciclo';
import { MALLA } from '../../upc/enlaces';
import { nota } from '../../upc/miupc';
import { type Pagina } from '../../web/PaginaWeb';

const aprobado = (c: CursoMalla) => /^cumplid/i.test(c.estado ?? '');
const enCurso = (c: CursoMalla) => /^matriculad/i.test(c.estado ?? '');

/** Cuánto llevas de la carrera y los cursos de cada nivel. */
export function Malla({
	situacion,
	onPagina,
	onVolver,
}: {
	situacion?: Situacion;
	onPagina: (p: Pagina) => void;
	onVolver: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const azul = useTonos()('azul').acento;
	const niveles = situacion?.niveles ?? [];
	const [elegido, setElegido] = useState<string | null>(null);
	const nivel = elegido ?? (niveles.find((n) => n.estado === 'en curso') ?? niveles[0])?.nivel;
	if (!situacion || !nivel)
		return (
			<Subpantalla titulo="Malla curricular" onVolver={onVolver}>
				<Vacio>Todavía no se pudo leer tu malla.</Vacio>
			</Subpantalla>
		);
	const { malla, asignaturas } = situacion;
	const [listos, total] = asignaturas?.total
		? [asignaturas.cumplido, asignaturas.total]
		: [malla.filter(aprobado).length, malla.length];
	const faltan = Math.max(0, total - listos);
	const cursos = malla.filter((c) => c.nivel === nivel);
	const pasados = cursos.filter(aprobado).length;
	return (
		<Subpantalla titulo="Malla curricular" onVolver={onVolver}>
			<Tarjeta style={s.resumen}>
				<AroCuenta valor={listos} total={total} color={azul} />
				<View style={s.todo}>
					<T l="tarjeta">
						{faltan
							? `Te ${faltan === 1 ? 'falta 1 curso' : `faltan ${faltan} cursos`}`
							: 'Completaste tu malla'}
					</T>
					<T l="detalle" c="suave">
						{resumenNiveles(niveles)}
					</T>
				</View>
			</Tarjeta>
			<View style={s.niveles}>
				{niveles.map((n) => {
					const suyos = malla.filter((c) => c.nivel === n.nivel);
					return (
						<Nivel
							key={n.nivel}
							nivel={n.nivel}
							estado={n.estado}
							parte={suyos.filter(aprobado).length / (suyos.length || 1)}
							elegido={n.nivel === nivel}
							onElegir={() => setElegido(n.nivel)}
						/>
					);
				})}
			</View>
			<Grupo
				titulo={nivel === 'Inicial' ? 'Nivel inicial' : `Nivel ${nivel}`}
				accion="Ver en el portal"
				onAccion={() => onPagina(MALLA)}
			>
				<View style={s.avance}>
					<T l="detalle" c="suave">
						{pasados} de {cursos.length} aprobados
					</T>
					{/* Con otra clave la barra vuelve a llenarse al cambiar de nivel. */}
					<Barra
						key={nivel}
						parte={pasados / (cursos.length || 1)}
						alto={10}
						desdeCero
						color={azul}
						via={C.linea}
					/>
				</View>
				<ColoresPara cursos={cursos.map((c) => c.nombre)}>
					<Lista>
						{cursos.map((c, i) => (
							<View key={i} style={s.curso} accessible>
								<View style={!aprobado(c) && !enCurso(c) && s.apagado}>
									<CuadroCurso curso={c.nombre} />
								</View>
								<View style={s.todo}>
									<T l="cuerpoFuerte">{c.nombre}</T>
									{c.creditos !== null && (
										<T l="detalle" c="suave">
											{c.creditos} {c.creditos === 1 ? 'crédito' : 'créditos'}
										</T>
									)}
								</View>
								{c.nota ? (
									<T l="principal">{nota(c.nota)}</T>
								) : aprobado(c) ? (
									<Etiqueta texto="Aprobado" tono="bien" />
								) : enCurso(c) ? (
									<Etiqueta texto="En curso" tono="ambar" />
								) : (
									<Etiqueta texto="Pendiente" />
								)}
							</View>
						))}
					</Lista>
				</ColoresPara>
			</Grupo>
		</Subpantalla>
	);
}

/** El número del nivel y, debajo, cuánto llevas aprobado de él. */
function Nivel({
	nivel,
	estado,
	parte,
	elegido,
	onElegir,
}: {
	nivel: string;
	estado: string;
	parte: number;
	elegido: boolean;
	onElegir: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const azul = useTonos()('azul').acento;
	return (
		<Pressable
			onPress={onElegir}
			style={[s.nivel, elegido && { backgroundColor: C.elegido }]}
			accessibilityRole="button"
			accessibilityState={{ selected: elegido }}
			accessibilityLabel={`Nivel ${nivel}, ${estado}`}
		>
			<T l="cuerpoFuerte" c={elegido ? 'sobreElegido' : 'texto'} maxFontSizeMultiplier={1}>
				{nivel === 'Inicial' ? '0' : nivel}
			</T>
			<Barra
				parte={parte}
				alto={5}
				desdeCero
				color={elegido ? C.sobreElegido : azul}
				via={elegido ? 'rgba(128, 132, 160, 0.4)' : C.linea}
				style={s.tramo}
			/>
		</Pressable>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		resumen: { flexDirection: 'row', alignItems: 'center', gap: 18 },
		niveles: { flexDirection: 'row', gap: 4 },
		nivel: {
			flex: 1,
			height: 56,
			borderRadius: 14,
			gap: 6,
			backgroundColor: C.tarjeta,
			alignItems: 'center',
			justifyContent: 'center',
		},
		tramo: { width: '62%' },
		avance: { gap: 9 },
		curso: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 13,
			minHeight: 68,
			paddingVertical: 11,
		},
		apagado: { opacity: 0.45 },
	})
);
