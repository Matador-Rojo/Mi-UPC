import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AroCuenta, Cuenta } from '../../diseno/Cuenta';
import { Icono, type NombreIcono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Barra, Vacio } from '../../diseno/piezas';
import { enModos, esOscuro, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonos, type NombreTono } from '../../diseno/tonos';
import { useCuenta } from '../../diseno/useCuenta';
import { type Avance, type Situacion } from '../../upc/ciclo';
import { Cabeza } from './Cabeza';

type Requisito = Avance & {
	icono: NombreIcono;
	tono: NombreTono;
	/** Cómo se cuenta: uno y varios. Sin él, la UPC no dice qué cuenta. */
	unidad?: [string, string];
};
const CREDITOS: [string, string] = ['crédito', 'créditos'];
/** Hasta cuántos niveles de inglés entran en fila. */
const NIVELES_EN_FILA = 6;

const cumplido = (a: Avance) => a.porcentaje >= 100;
const esIngles = (a: Avance) => /ingl[eé]s/i.test(a.nombre);
/** Los que caben en medio ancho llevan su nombre corto. */
const mediano = (a: Avance): Requisito =>
	/pr[aá]ctica/i.test(a.nombre)
		? { ...a, nombre: 'Prácticas', icono: 'briefcase', tono: 'naranja' }
		: {
				...a,
				nombre: a.nombre.replace(/^(cr[eé]ditos|actividades) e/i, 'E'),
				icono: 'confetti',
				tono: 'violeta',
				unidad: /^cr[eé]ditos/i.test(a.nombre) ? CREDITOS : undefined,
			};

/** Lo que pide la UPC para terminar la carrera y cuánto falta de cada cosa. */
export function Requisitos({
	situacion,
	onVolver,
}: {
	situacion?: Situacion;
	onVolver: () => void;
}) {
	const { s } = useEstilos(estilos);
	if (!situacion)
		return (
			<Subpantalla titulo="Requisitos de egreso" onVolver={onVolver}>
				<Vacio>Todavía no se pudo leer tu avance.</Vacio>
			</Subpantalla>
		);
	const { asignaturas, creditos, electivos, egreso } = situacion;
	const ingles = egreso.find(esIngles);
	const cursos: Requisito[] = [
		...(asignaturas
			? [
					{
						...asignaturas,
						nombre: 'Asignaturas',
						icono: 'books' as const,
						tono: 'azul' as const,
						unidad: ['curso', 'cursos'] as [string, string],
					},
				]
			: []),
		{
			...electivos,
			nombre: 'Electivos',
			icono: 'puzzle-piece',
			tono: 'rosa',
			unidad: CREDITOS,
		},
	];
	const otros = egreso.filter((a) => !esIngles(a)).map(mediano);
	const todos = [creditos, ...cursos, ...(ingles ? [ingles] : []), ...otros];
	const faltan = todos.filter((a) => !cumplido(a)).length;
	return (
		<Subpantalla titulo="Requisitos de egreso" onVolver={onVolver}>
			<Cabeza
				rotulo={faltan ? 'Para terminar tu carrera' : 'Lo que pide la UPC para egresar'}
				valor={
					faltan
						? `Te ${faltan === 1 ? 'falta' : 'faltan'} ${faltan} de ${todos.length}`
						: 'Cumpliste todo'
				}
			/>
			<View style={s.mosaico}>
				<Principal
					requisito={{
						...creditos,
						nombre: 'Créditos obligatorios',
						icono: 'graduation-cap',
						tono: 'indigo',
						unidad: CREDITOS,
					}}
				/>
				<EnPares requisitos={cursos} />
				{ingles && (
					<Ingles
						requisito={{
							...ingles,
							nombre: 'Inglés',
							icono: 'translate',
							tono: 'turquesa',
							unidad: ['nivel', 'niveles'],
						}}
					/>
				)}
				<EnPares requisitos={otros} />
			</View>
		</Subpantalla>
	);
}

function faltaDe(a: Requisito) {
	if (cumplido(a)) return 'Cumplido';
	if (!a.total) return 'Sin dato de la UPC';
	const n = Math.max(0, a.total - a.cumplido);
	return [n === 1 ? 'Falta' : 'Faltan', n, a.unidad?.[n === 1 ? 0 : 1]].filter(Boolean).join(' ');
}

/** Los colores de un cuadro: teñido en Claro y Oscuro, blanco en Carmesí y gris en Negro. */
function usePintura(nombre: NombreTono) {
	const { modo, C } = useEstilos(estilos);
	const tono = useTonos()(nombre);
	return {
		color: tono.icono,
		via: modo === 'rojo' ? tono.via : C.linea,
		texto: tono.filaTexto,
		suave: tono.filaSuave,
		sobre: esOscuro(modo) ? C.fondo : '#FFFFFF',
		// En Claro, el tono que no deja pasar el degradado: se ve más limpio.
		caja: {
			backgroundColor: modo === 'claro' ? tono.cuadro : tono.fila,
			borderColor: tono.borde,
		},
	};
}

function Caja({
	requisito: a,
	enFila,
	children,
}: {
	requisito: Requisito;
	enFila?: boolean;
	children: ReactNode;
}) {
	const { s } = useEstilos(estilos);
	const { caja } = usePintura(a.tono);
	return (
		<View
			style={[s.caja, caja, enFila && s.enFila]}
			accessible
			accessibilityLabel={`${a.nombre}: ${a.total ? `${a.cumplido} de ${a.total}. ` : ''}${faltaDe(a)}`}
		>
			{children}
		</View>
	);
}

/** `justo` es para los cuadros chicos: el nombre se achica antes que partirse. */
function Nombre({ requisito: a, justo }: { requisito: Requisito; justo?: boolean }) {
	const { texto, suave } = usePintura(a.tono);
	return (
		<View>
			<T
				l="cuerpoFuerte"
				color={texto}
				numberOfLines={justo ? 1 : undefined}
				adjustsFontSizeToFit={justo}
			>
				{a.nombre}
			</T>
			<T l="detalle" color={suave}>
				{faltaDe(a)}
			</T>
		</View>
	);
}

/** Los créditos, con su aro grande. */
function Principal({ requisito: a }: { requisito: Requisito }) {
	const { s } = useEstilos(estilos);
	const { color, via, texto, suave } = usePintura(a.tono);
	return (
		<Caja requisito={a} enFila>
			<AroCuenta
				tam={132}
				l="pantalla"
				valor={a.cumplido}
				total={a.total}
				color={color}
				via={via}
				texto={texto}
				suave={suave}
			/>
			<View style={[s.todo, s.junto]}>
				<Icono n={a.icono} tam={30} color={color} />
				<Nombre requisito={a} />
			</View>
		</Caja>
	);
}

/** De dos en dos; el que sobra ocupa la fila entera. */
function EnPares({ requisitos }: { requisitos: Requisito[] }) {
	const { s } = useEstilos(estilos);
	return requisitos.map(
		(a, i) =>
			i % 2 === 0 && (
				<View key={a.nombre} style={s.par}>
					{requisitos.slice(i, i + 2).map((x) => (
						<View key={x.nombre} style={s.todo}>
							<Mediano requisito={x} />
						</View>
					))}
				</View>
			)
	);
}

function Mediano({ requisito: a }: { requisito: Requisito }) {
	const { C, s } = useEstilos(estilos);
	const { color, via, texto, suave } = usePintura(a.tono);
	return (
		<Caja requisito={a}>
			<Icono n={a.icono} tam={28} color={color} />
			<View style={s.cifra}>
				{cumplido(a) ? (
					<Icono n="check-circle" tam={44} relleno color={C.bien} />
				) : !a.total ? (
					<T l="pantalla" color={suave} maxFontSizeMultiplier={1.2}>
						—
					</T>
				) : (
					<>
						<Cuenta
							l="pantalla"
							color={texto}
							valor={a.cumplido}
							decimales={0}
							desdeCero
							espera={250}
							maxFontSizeMultiplier={1.2}
						/>
						<T l="detalle" color={suave} maxFontSizeMultiplier={1.2}>
							de {a.total}
						</T>
					</>
				)}
			</View>
			{/* Con uno solo por cumplir, la barra no diría nada. */}
			{!cumplido(a) && a.total > 1 && (
				<Barra
					parte={a.cumplido / a.total}
					alto={10}
					desdeCero
					color={color}
					via={via}
					style={s.barra}
				/>
			)}
			<Nombre requisito={a} justo />
		</Caja>
	);
}

/** Los niveles de inglés, que se pintan uno tras otro. */
function Ingles({ requisito: a }: { requisito: Requisito }) {
	const { s } = useEstilos(estilos);
	const { color, sobre } = usePintura(a.tono);
	const visto = useCuenta(a.cumplido, true, 250);
	if (!a.total || a.total > NIVELES_EN_FILA) return <Mediano requisito={a} />;
	return (
		<Caja requisito={a} enFila>
			{/* Si no entran al costado, los niveles bajan: el nombre no se parte. */}
			<View style={[s.crece, s.junto]}>
				<Icono n={a.icono} tam={28} color={color} />
				<Nombre requisito={a} />
			</View>
			<View style={s.niveles}>
				{Array.from({ length: a.total }, (_, i) => {
					const pintado = Math.min(1, Math.max(0, visto - i));
					return (
						<View key={i} style={s.nivel}>
							{i < a.cumplido ? (
								<View
									style={[
										s.lleno,
										{ backgroundColor: color, opacity: 0.25 + 0.75 * pintado },
									]}
								/>
							) : (
								<View style={[s.lleno, s.vacio, { borderColor: color }]} />
							)}
							<T
								l="seccion"
								color={i < a.cumplido && pintado > 0.5 ? sobre : color}
								maxFontSizeMultiplier={1}
							>
								{i + 1}
							</T>
						</View>
					);
				})}
			</View>
		</Caja>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		crece: { flexGrow: 1 },
		junto: { gap: 6 },
		mosaico: { gap: 11 },
		par: { flexDirection: 'row', gap: 11 },
		caja: {
			flexGrow: 1,
			borderRadius: 28,
			borderWidth: 1,
			paddingVertical: 15,
			paddingHorizontal: 16,
		},
		enFila: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			alignItems: 'center',
			columnGap: 18,
			rowGap: 12,
		},
		cifra: {
			flexDirection: 'row',
			alignItems: 'baseline',
			gap: 6,
			minHeight: 46,
			marginTop: 4,
		},
		barra: { marginTop: 4, marginBottom: 10 },
		niveles: { flexDirection: 'row', gap: 5 },
		nivel: { width: 40, height: 56, alignItems: 'center', justifyContent: 'center' },
		lleno: { ...StyleSheet.absoluteFill, borderRadius: 15 },
		vacio: { borderWidth: 2.5, borderStyle: 'dashed' },
	})
);
