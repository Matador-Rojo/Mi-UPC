import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AroCuenta } from '../../diseno/Cuenta';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Barra, CuadroCurso, Grupo, Linea, Tarjeta, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ColoresPara, useTonos } from '../../diseno/tonos';
import { cicloDe } from '../../upc/ciclo';
import { nota, type Periodo, type Programa } from '../../upc/miupc';

const NOTA_MAXIMA = 20;
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Tu promedio, y cada ciclo con el suyo; al tocarlo se ven sus cursos. */
export function Historial({
	programas,
	onVolver,
}: {
	programas?: Programa[];
	onVolver: () => void;
}) {
	return (
		<Subpantalla titulo="Historial de notas" onVolver={onVolver}>
			{!programas?.length && <Vacio>Todavía no se pudo leer tu historial.</Vacio>}
			{programas?.map((p, i) =>
				programas.length === 1 ? (
					<UnPrograma key={i} programa={p} />
				) : (
					<Grupo key={i} titulo={p.nombre}>
						<UnPrograma programa={p} />
					</Grupo>
				)
			)}
		</Subpantalla>
	);
}

function UnPrograma({ programa: { promedio, periodos } }: { programa: Programa }) {
	const { s } = useEstilos(estilos);
	const verde = useTonos()('verde').acento;
	const [abierto, setAbierto] = useState<string | null>(periodos[0]?.periodo ?? null);
	const cursos = periodos.reduce((n, p) => n + p.cursos.length, 0);
	const mejor = periodos.reduce<Periodo | null>(
		(m, p) => ((p.promedio ?? 0) > (m?.promedio ?? 0) ? p : m),
		null
	);
	return (
		<View style={s.lista}>
			{promedio !== null && (
				<Tarjeta style={s.resumen}>
					<AroCuenta
						valor={promedio}
						total={NOTA_MAXIMA}
						decimales={2}
						l="seccion"
						color={verde}
					/>
					<View style={s.todo}>
						<T l="tarjeta">Promedio acumulado</T>
						<T l="detalle" c="suave">
							{cuantos(cursos, 'curso', 'cursos')} en{' '}
							{cuantos(periodos.length, 'ciclo', 'ciclos')}
						</T>
						{mejor && periodos.length > 1 && (
							<T l="detalle" c="suave">
								Tu mejor ciclo: {cicloDe(mejor.periodo)}
							</T>
						)}
					</View>
				</Tarjeta>
			)}
			{periodos.map((p) => (
				<Ciclo
					key={p.periodo}
					ciclo={p}
					abierto={abierto === p.periodo}
					onTocar={() => setAbierto(abierto === p.periodo ? null : p.periodo)}
				/>
			))}
		</View>
	);
}

function Ciclo({
	ciclo: p,
	abierto,
	onTocar,
}: {
	ciclo: Periodo;
	abierto: boolean;
	onTocar: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const verde = useTonos()('verde').acento;
	return (
		<Tarjeta style={s.ciclo}>
			<Pressable
				onPress={onTocar}
				style={s.cabeza}
				accessibilityRole="button"
				accessibilityState={{ expanded: abierto }}
			>
				<View style={s.fila}>
					<View style={s.todo}>
						<T l="tarjeta">{cicloDe(p.periodo)}</T>
						<T l="detalle" c="suave">
							{[
								cuantos(p.cursos.length, 'curso', 'cursos'),
								p.merito && `mérito ${p.merito}`,
								p.tercio?.toLowerCase(),
							]
								.filter(Boolean)
								.join(', ')}
						</T>
					</View>
					{!!p.promedio && (
						<T l="bloque" maxFontSizeMultiplier={1.2}>
							{p.promedio.toFixed(2)}
						</T>
					)}
					<Icono n={abierto ? 'caret-up' : 'caret-down'} tam={20} color={C.suave} />
				</View>
				{!!p.promedio && (
					<Barra
						parte={p.promedio / NOTA_MAXIMA}
						alto={10}
						desdeCero
						color={verde}
						via={C.linea}
					/>
				)}
			</Pressable>
			{abierto && (
				<View style={s.cursos}>
					<Linea />
					<ColoresPara cursos={p.cursos.map((c) => c.nombre)}>
						{p.cursos.map((c, i) => {
							const valor = nota(c.nota);
							const numerica = /^\d/.test(valor);
							return (
								<View key={i} style={s.fila} accessible>
									<CuadroCurso curso={c.nombre} tam={42} />
									<View style={s.todo}>
										<T l="cuerpoFuerte">{c.nombre}</T>
										<T l="detalle" c="suave">
											{[
												c.creditos !== null &&
													cuantos(c.creditos, 'crédito', 'créditos'),
												c.estado?.toLowerCase(),
											]
												.filter(Boolean)
												.join(', ')}
										</T>
									</View>
									<T
										l={numerica ? 'principal' : 'detalle'}
										c={numerica ? 'texto' : 'suave'}
									>
										{valor}
									</T>
								</View>
							);
						})}
					</ColoresPara>
				</View>
			)}
		</Tarjeta>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		lista: { gap: 12 },
		resumen: { flexDirection: 'row', alignItems: 'center', gap: 18 },
		ciclo: { gap: 14 },
		cabeza: { gap: 13 },
		fila: { flexDirection: 'row', alignItems: 'center', gap: 13 },
		cursos: { gap: 16 },
	})
);
