import { StyleSheet, View } from 'react-native';
import { AroCuenta, Cuenta } from '../../diseno/Cuenta';
import { Icono } from '../../diseno/Icono';
import { Pantalla, type Refresco } from '../../diseno/Pantalla';
import { Barra, Fila, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonos, type NombreTono } from '../../diseno/tonos';
import { useCuenta } from '../../diseno/useCuenta';
import { cicloDe, fechaCuota, type Avance, type Situacion } from '../../upc/ciclo';
import { type Datos } from '../../upc/datosLocales';
import { type Programa } from '../../upc/miupc';
import { futuras } from './Calendario';
import { Curva } from './Curva';
import { cumplido, requisitosDe } from './Requisitos';

export type DetalleAcademico = 'Historial' | 'Malla' | 'Calendario' | 'Requisitos';
const CICLOS_EN_CURVA = 4;

/** Cómo va la carrera. El detalle de cada cosa se abre aparte. */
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
	const programa = datos.historial?.[0];
	const nivel = situacion?.niveles.find((n) => n.estado === 'en curso')?.nivel;
	const fecha = calendario && futuras(calendario)[0];
	const requisitos = situacion && requisitosDe(situacion);
	return (
		<Pantalla titulo="Tu avance" refresco={refresco}>
			{programa ? <Promedio programa={programa} /> : <Vacio>{falta('tu historial')}</Vacio>}
			{situacion ? <Avances situacion={situacion} /> : <Vacio>{falta('tu avance')}</Vacio>}
			<Lista>
				<Fila
					icono="exam"
					tono="verde"
					titulo="Historial de notas"
					sub="Tus cursos de cada ciclo"
					onPress={() => onDetalle('Historial')}
				/>
				<Fila
					icono="list-checks"
					tono="azul"
					titulo="Malla curricular"
					sub={
						nivel ? `Nivel ${nivel.toLowerCase()} en curso` : 'Los cursos de tu carrera'
					}
					onPress={() => onDetalle('Malla')}
				/>
				<Fila
					icono="calendar-blank"
					tono="naranja"
					titulo="Calendario académico"
					sub={fecha ? `Próxima fecha: ${fechaCuota(fecha.desde)}` : 'Fechas del ciclo'}
					onPress={() => onDetalle('Calendario')}
				/>
				<Fila
					icono="check-circle"
					tono="cereza"
					titulo="Requisitos de egreso"
					sub={
						requisitos
							? `${requisitos.filter(cumplido).length} de ${requisitos.length} cumplidos`
							: 'Lo que falta para terminar'
					}
					onPress={() => onDetalle('Requisitos')}
				/>
			</Lista>
		</Pantalla>
	);
}

/** Promedio acumulado y cómo fueron los últimos ciclos. */
function Promedio({ programa }: { programa: Programa }) {
	const { modo, s } = useEstilos(estilos);
	const ciclos = programa.periodos
		.filter((p) => p.promedio)
		.sort((a, b) => a.periodo.localeCompare(b.periodo))
		.slice(-CICLOS_EN_CURVA)
		.map((p) => ({ nombre: cicloDe(p.periodo), valor: p.promedio! }));
	const tercio = programa.periodos.find((p) => p.tercio)?.tercio;
	return (
		<View style={s.promedio}>
			<View style={s.resumen}>
				<View style={s.todo}>
					<T l="detalle" c="destacadoSuave">
						Promedio
					</T>
					<T
						l="aula"
						c="sobreDestacado"
						maxFontSizeMultiplier={1}
						numberOfLines={1}
						adjustsFontSizeToFit
					>
						{programa.promedio?.toFixed(2) ?? 'Sin dato'}
					</T>
				</View>
				{!!tercio && (
					<View style={[s.tercio, (modo === 'rojo' || modo === 'negro') && s.tercioGris]}>
						<Icono n="graduation-cap" tam={20} relleno color="#14183A" />
						<T l="chicoFuerte" color="#14183A" maxFontSizeMultiplier={1.2}>
							{tercio}
						</T>
					</View>
				)}
			</View>
			{ciclos.length > 0 && <Curva puntos={ciclos} />}
		</View>
	);
}

function Avances({ situacion: { creditos, electivos, ingles } }: { situacion: Situacion }) {
	const { modo, C, s } = useEstilos(estilos);
	const tonos = useTonos();
	const sinColor = modo === 'rojo' || modo === 'negro';
	const caja = (tono: NombreTono) => [
		s.caja,
		!sinColor && { backgroundColor: tonos(tono).cuadro },
	];
	const de = (a: Avance) => (a.total ? `${a.cumplido} de ${a.total}` : 'sin dato');
	return (
		<View style={s.avances}>
			<View
				style={[s.caja, s.creditos]}
				accessible
				accessibilityLabel={`Créditos: ${de(creditos)}`}
			>
				<AroCuenta
					tam={128}
					l="pantalla"
					valor={creditos.cumplido}
					total={creditos.total}
					color={tonos('indigo').acento}
				/>
				<T l="cuerpoFuerte">Créditos</T>
			</View>
			<View style={s.lado}>
				<View
					style={caja('rosa')}
					accessible
					accessibilityLabel={`Electivos: ${de(electivos)}`}
				>
					<T l="cuerpoFuerte">Electivos</T>
					<View style={s.renglon}>
						<Cuenta
							l="bloque"
							valor={electivos.cumplido}
							decimales={0}
							desdeCero
							espera={250}
						/>
						<T l="detalle" c="suave">
							de {electivos.total || '—'}
						</T>
					</View>
				</View>
				<View
					style={caja('turquesa')}
					accessible
					accessibilityLabel={`Inglés: nivel ${de(ingles)}`}
				>
					<T l="cuerpoFuerte">
						{ingles.total ? `Inglés, nivel ${ingles.cumplido}` : 'Inglés'}
					</T>
					{ingles.total > 0 && ingles.total <= 8 ? (
						<Tramos
							valor={ingles.cumplido}
							total={ingles.total}
							color={tonos('turquesa').acento}
						/>
					) : (
						<Barra
							parte={ingles.porcentaje / 100}
							alto={12}
							desdeCero
							color={tonos('turquesa').acento}
							via={C.linea}
							style={s.niveles}
						/>
					)}
				</View>
			</View>
		</View>
	);
}

/** Los niveles de inglés, que se llenan uno tras otro. */
function Tramos({ valor, total, color }: { valor: number; total: number; color: string }) {
	const { s } = useEstilos(estilos);
	const visto = useCuenta(valor, true, 250);
	return (
		<View style={s.niveles}>
			{Array.from({ length: total }, (_, i) => (
				<View key={i} style={s.nivel}>
					<View
						style={[
							s.lleno,
							{
								backgroundColor: color,
								width: `${Math.min(1, Math.max(0, visto - i)) * 100}%`,
							},
						]}
					/>
				</View>
			))}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		promedio: {
			borderRadius: 32,
			paddingTop: 20,
			paddingBottom: 16,
			gap: 10,
			backgroundColor: C.destacado,
			marginTop: -8,
		},
		resumen: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 22 },
		tercio: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 6,
			minHeight: 34,
			borderRadius: 17,
			paddingLeft: 9,
			paddingRight: 12,
			backgroundColor: '#FFFFFF',
			marginTop: 8,
		},
		tercioGris: { backgroundColor: '#ECEEF7' },
		avances: { flexDirection: 'row', gap: 12, marginVertical: -12 },
		caja: {
			borderRadius: 28,
			paddingVertical: 16,
			paddingHorizontal: 18,
			backgroundColor: C.tarjeta,
			flexGrow: 1,
			justifyContent: 'center',
		},
		creditos: { alignItems: 'center', gap: 10, flexGrow: 0 },
		lado: { flex: 1, gap: 12 },
		renglon: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
		niveles: { flexDirection: 'row', gap: 5, marginTop: 14 },
		nivel: {
			flex: 1,
			height: 12,
			borderRadius: 6,
			backgroundColor: C.linea,
			overflow: 'hidden',
		},
		lleno: { height: 12, borderRadius: 6 },
	})
);
