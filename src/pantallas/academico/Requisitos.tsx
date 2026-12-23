import { StyleSheet, View } from 'react-native';
import { Aro } from '../../diseno/Aro';
import { Icono, type NombreIcono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Barra, CuadroIcono, Tarjeta, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonos, type NombreTono } from '../../diseno/tonos';
import { type Avance, type Situacion } from '../../upc/ciclo';

type Requisito = Avance & { icono: NombreIcono; tono: NombreTono };
export const cumplido = (a: Avance) => a.porcentaje >= 100;
const iconoDe = (nombre: string): Pick<Requisito, 'icono' | 'tono'> =>
	/ingl[eé]s/i.test(nombre)
		? { icono: 'translate', tono: 'turquesa' }
		: /pr[aá]ctica/i.test(nombre)
			? { icono: 'briefcase', tono: 'naranja' }
			: { icono: 'confetti', tono: 'violeta' };
export const requisitosDe = ({
	asignaturas,
	creditos,
	electivos,
	egreso,
}: Situacion): Requisito[] => [
	...(asignaturas
		? [
				{
					...asignaturas,
					nombre: 'Asignaturas obligatorias',
					icono: 'books' as const,
					tono: 'azul' as const,
				},
			]
		: []),
	{ ...creditos, nombre: 'Créditos obligatorios', icono: 'graduation-cap', tono: 'indigo' },
	{ ...electivos, nombre: 'Créditos electivos', icono: 'puzzle-piece', tono: 'rosa' },
	...egreso.map((a) => ({ ...a, ...iconoDe(a.nombre) })),
];

/** Lo que pide la UPC para terminar la carrera y cuánto falta de cada cosa. */
export function Requisitos({
	situacion,
	onVolver,
}: {
	situacion?: Situacion;
	onVolver: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const indigo = useTonos()('indigo').acento;
	const lista = situacion ? requisitosDe(situacion) : [];
	const listos = lista.filter(cumplido).length;
	const faltan = lista.length - listos;
	return (
		<Subpantalla titulo="Requisitos de egreso" onVolver={onVolver}>
			{!situacion ? (
				<Vacio>Todavía no se pudo leer tu avance.</Vacio>
			) : (
				<>
					<Tarjeta style={s.resumen}>
						<Aro
							tam={92}
							grosor={11}
							parte={listos / lista.length}
							color={indigo}
							via={C.linea}
						>
							<T l="bloque" maxFontSizeMultiplier={1}>
								{listos}
							</T>
							<T l="chico" c="suave" style={s.pegado} maxFontSizeMultiplier={1}>
								de {lista.length}
							</T>
						</Aro>
						<View style={s.todo}>
							<T l="tarjeta">
								{faltan
									? `Te ${faltan === 1 ? 'falta 1 requisito' : `faltan ${faltan} requisitos`}`
									: 'Cumpliste todo'}
							</T>
							<T l="detalle" c="suave">
								{faltan
									? 'Para terminar tu carrera'
									: 'Ya tienes lo que pide la UPC para egresar'}
							</T>
						</View>
					</Tarjeta>
					<View style={s.lista}>
						{lista.map((a) => (
							<Uno key={a.nombre} requisito={a} />
						))}
					</View>
				</>
			)}
		</Subpantalla>
	);
}

function Uno({ requisito: a }: { requisito: Requisito }) {
	const { modo, C, s } = useEstilos(estilos);
	const acento = useTonos()(a.tono).acento;
	const listo = cumplido(a);
	const verde = modo === 'rojo' ? C.texto : C.bien;
	const falta = Math.max(0, a.total - a.cumplido);
	return (
		<Tarjeta style={s.uno}>
			<View style={s.fila}>
				<CuadroIcono icono={a.icono} tono={a.tono} />
				<View style={s.todo}>
					<T l="cuerpoFuerte">{a.nombre}</T>
					<T l="detalle" c="suave">
						{listo
							? 'Cumplido'
							: a.total
								? `Te ${falta === 1 ? 'falta' : 'faltan'} ${falta}`
								: 'La UPC todavía no da este dato'}
					</T>
				</View>
				{listo ? (
					<Icono n="check-circle" tam={32} relleno color={verde} />
				) : (
					a.total > 0 && (
						<View style={s.cifra}>
							<T l="bloque" maxFontSizeMultiplier={1.2}>
								{a.cumplido}
							</T>
							<T l="detalle" c="suave" maxFontSizeMultiplier={1.2}>
								de {a.total}
							</T>
						</View>
					)
				)}
			</View>
			{(listo || a.total > 0) && (
				<Barra
					parte={a.porcentaje / 100}
					alto={10}
					desdeCero
					color={listo ? verde : acento}
					via={C.linea}
				/>
			)}
		</Tarjeta>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		pegado: { marginTop: -4 },
		resumen: { flexDirection: 'row', alignItems: 'center', gap: 18 },
		lista: { gap: 12 },
		uno: { gap: 13 },
		fila: { flexDirection: 'row', alignItems: 'center', gap: 13 },
		cifra: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
	})
);
