import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AroCuenta, Cuenta } from '../../diseno/Cuenta';
import { Icono, type NombreIcono } from '../../diseno/Icono';
import { Pantalla, type Refresco } from '../../diseno/Pantalla';
import { Barra, CuadroIcono, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonos, type NombreTono } from '../../diseno/tonos';
import { useCuenta } from '../../diseno/useCuenta';
import { cicloDe, type Avance, type Situacion } from '../../upc/ciclo';
import { type Datos } from '../../upc/datosLocales';
import { type Programa } from '../../upc/miupc';
import { Curva } from './Curva';

export type DetalleAcademico = 'Historial' | 'Malla' | 'Calendario' | 'Requisitos';
const CICLOS_EN_CURVA = 4;
/** El espacio fijo evita que el renglón termine en «de». */
const ACCESOS: { a: DetalleAcademico; nombre: string; icono: NombreIcono; tono: NombreTono }[] = [
	{ a: 'Historial', nombre: 'Historial de\u00a0notas', icono: 'exam', tono: 'verde' },
	{ a: 'Malla', nombre: 'Malla curricular', icono: 'list-checks', tono: 'azul' },
	{ a: 'Calendario', nombre: 'Calendario académico', icono: 'calendar-blank', tono: 'naranja' },
	{ a: 'Requisitos', nombre: 'Requisitos de\u00a0egreso', icono: 'check-circle', tono: 'cereza' },
];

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
	const situacion = datos.ciclo?.situacion;
	const falta = (que: string) =>
		refresco.cargando ? `Buscando ${que}…` : `Todavía no se pudo leer ${que}.`;
	const programa = datos.historial?.[0];
	return (
		<Pantalla titulo="Tu avance" refresco={refresco}>
			{programa ? <Promedio programa={programa} /> : <Vacio>{falta('tu historial')}</Vacio>}
			{situacion ? <Avances situacion={situacion} /> : <Vacio>{falta('tu avance')}</Vacio>}
			<Accesos onDetalle={onDetalle} />
		</Pantalla>
	);
}

/** Cuatro cuadros, dos por fila: así se ven todos sin deslizar. */
function Accesos({ onDetalle }: { onDetalle: (d: DetalleAcademico) => void }) {
	const { s } = useEstilos(estilos);
	const angosto = useWindowDimensions().width < 390;
	return (
		<View style={s.accesos}>
			{[0, 2].map((i) => (
				<View key={i} style={s.par}>
					{ACCESOS.slice(i, i + 2).map(({ a, nombre, icono, tono }) => (
						<Pressable
							key={a}
							onPress={() => onDetalle(a)}
							style={({ pressed }) => [
								s.acceso,
								angosto && s.accesoAngosto,
								pressed && s.presionado,
							]}
							accessibilityRole="button"
						>
							<CuadroIcono icono={icono} tono={tono} tam={angosto ? 38 : 46} />
							<T
								l={angosto ? 'detalleFuerte' : 'cuerpoFuerte'}
								style={s.todo}
								// Más grande partiría «Calendario» en dos.
								maxFontSizeMultiplier={1.15}
							>
								{nombre}
							</T>
						</Pressable>
					))}
				</View>
			))}
		</View>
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

const estilos = enModos((C, modo) =>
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
		accesos: { gap: 10 },
		par: { flexDirection: 'row', gap: 12 },
		acceso: {
			flex: 1,
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			minHeight: 68,
			paddingVertical: 10,
			paddingHorizontal: 12,
			borderRadius: 24,
			backgroundColor: C.tarjeta,
			...(modo === 'negro' && { borderWidth: 1, borderColor: C.menu.borde }),
		},
		accesoAngosto: { gap: 9, paddingHorizontal: 10 },
		presionado: { opacity: 0.65 },
	})
);
