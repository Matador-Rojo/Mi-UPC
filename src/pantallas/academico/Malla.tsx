import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Subpantalla } from '../../diseno/Pantalla';
import { CuadroCurso, Etiqueta, Grupo, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ColoresPara } from '../../diseno/tonos';
import { type CursoMalla, type Situacion } from '../../upc/ciclo';
import { MALLA } from '../../upc/enlaces';
import { nota } from '../../upc/miupc';
import { type Pagina } from '../../web/PaginaWeb';
import { Cabeza } from './Cabeza';
import { Tablero } from './Tablero';

const aprobado = (c: CursoMalla) => /^cumplid/i.test(c.estado ?? '');
const enCurso = (c: CursoMalla) => /^matriculad/i.test(c.estado ?? '');

const ESTADOS = { aprobado: 'Completo', 'en curso': 'En curso', pendiente: 'Por llevar' };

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
	const { s } = useEstilos(estilos);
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
	const estado = niveles.find((n) => n.nivel === nivel)?.estado;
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
			<Tablero
				niveles={niveles.map((n) => {
					const suyos = malla.filter((c) => c.nivel === n.nivel);
					return {
						...n,
						aprobados: suyos.filter(aprobado).length,
						cursos: suyos.length,
					};
				})}
				elegido={nivel}
				onElegir={setElegido}
			/>
			<Grupo
				titulo={nivel === 'Inicial' ? 'Nivel inicial' : `Nivel ${nivel}`}
				sub={estado && ESTADOS[estado]}
				accion="Ver en el portal"
				onAccion={() => onPagina(MALLA)}
			>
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
									<T l="bloque" maxFontSizeMultiplier={1.2}>
										{nota(c.nota)}
									</T>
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
	})
);
