import { StyleSheet, View } from 'react-native';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Fila, Lista, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { type Avance, type Situacion } from '../../upc/ciclo';

export const cumplido = (a: Avance) => a.porcentaje >= 100;
export const requisitosDe = ({ creditos, electivos, egreso }: Situacion): Avance[] => [
	{ ...creditos, nombre: 'Créditos obligatorios' },
	{ ...electivos, nombre: 'Créditos electivos' },
	...egreso,
];

/** Lo que pide la UPC para terminar la carrera. */
export function Requisitos({
	situacion,
	onVolver,
}: {
	situacion?: Situacion;
	onVolver: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	return (
		<Subpantalla titulo="Requisitos de egreso" onVolver={onVolver}>
			{!situacion ? (
				<Vacio>Todavía no se pudo leer tu avance.</Vacio>
			) : (
				<Lista>
					{requisitosDe(situacion).map((a) => (
						<Fila
							key={a.nombre}
							izquierda={
								cumplido(a) ? (
									<Icono
										n="check-circle"
										tam={28}
										relleno
										color={modo === 'rojo' ? C.texto : C.bien}
									/>
								) : (
									<View style={s.pendiente} />
								)
							}
							titulo={a.nombre}
							derecha={
								<T l="detalle" c="suave">
									{cumplido(a)
										? 'Cumplido'
										: a.total
											? `${a.cumplido} de ${a.total}`
											: 'Sin dato'}
								</T>
							}
						/>
					))}
				</Lista>
			)}
		</Subpantalla>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		pendiente: {
			width: 24,
			height: 24,
			margin: 2,
			borderRadius: 12,
			borderWidth: 2,
			borderColor: C.suave,
		},
	})
);
