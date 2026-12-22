import { StyleSheet, View } from 'react-native';
import { Subpantalla } from '../../diseno/Pantalla';
import { Etiqueta, Fila, Lista, Vacio } from '../../diseno/piezas';
import { T } from '../../diseno/Texto';
import { type Fecha } from '../../upc/ciclo';
import { aIso, deIso, MESES } from '../../upc/miupc';

/** Las que todavía no pasan, en orden. */
export function futuras(fechas: Fecha[]) {
	const hoy = aIso(new Date());
	return fechas.filter((f) => f.hasta >= hoy);
}
const mes = (iso: string) => MESES[deIso(iso).getMonth()].toLowerCase();

export function Calendario({ fechas, onVolver }: { fechas?: Fecha[]; onVolver: () => void }) {
	const lista = fechas && futuras(fechas);
	return (
		<Subpantalla titulo="Calendario" onVolver={onVolver}>
			{!lista ? (
				<Vacio>Todavía no se pudo leer el calendario.</Vacio>
			) : !lista.length ? (
				<Vacio>No quedan fechas en este ciclo.</Vacio>
			) : (
				<Lista>
					{lista.map((f, i) => (
						<Fila
							key={i}
							izquierda={
								<View style={s.dia}>
									<T l="seccion" style={s.numero}>
										{deIso(f.desde).getDate()}
									</T>
									<T l="chico" c="suave">
										{mes(f.desde)}
									</T>
								</View>
							}
							titulo={f.nombre}
							sub={
								f.hasta === f.desde
									? null
									: `Hasta el ${deIso(f.hasta).getDate()} ${mes(f.hasta)}`
							}
							derecha={f.feriado && <Etiqueta texto="Feriado" tono="ambar" />}
						/>
					))}
				</Lista>
			)}
		</Subpantalla>
	);
}

const s = StyleSheet.create({
	dia: { width: 46, alignItems: 'center' },
	numero: { lineHeight: 28 },
});
