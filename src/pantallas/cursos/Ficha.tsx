import { StyleSheet, View } from 'react-native';
import { Fila, Lista } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useCopiar } from '../../telefono/useCopiar';
import { cicloDe, esIngles, type CursoCiclo } from '../../upc/ciclo';

/** Créditos, veces que lo llevas, sección y quién lo dicta. Tocar a un profesor copia su correo. */
export function Ficha({ curso: c }: { curso: CursoCiclo }) {
	const { s } = useEstilos(estilos);
	const { copiado, copiar } = useCopiar();
	const profesores = c.profesores ?? (c.profesor ? [{ nombre: c.profesor, correo: null }] : []);
	// Inglés no da créditos, puede haber dos niveles en un ciclo y no tiene NRC, sino sección.
	const ingles = esIngles(c.nombre);
	const datos = [
		ingles && c.periodo && ['Periodo', cicloDe(c.periodo)],
		c.creditos !== null && ['Créditos', String(c.creditos)],
		c.vez && ['Lo llevas por', c.vez.toLowerCase()],
		c.seccion && [ingles ? 'Sección' : 'NRC', c.seccion],
	].filter((x) => !!x);
	if (!datos.length && !profesores.length) return null;
	return (
		<Lista>
			{datos.length > 0 && (
				<View style={s.datos}>
					{datos.map(([nombre, valor]) => (
						<View key={nombre} style={s.dato} accessible>
							<T l="chico" c="suave">
								{nombre}
							</T>
							<T l="cuerpoFuerte">{valor}</T>
						</View>
					))}
				</View>
			)}
			{profesores.map(({ nombre, correo }, i) => (
				<Fila
					key={nombre}
					icono="chalkboard-teacher"
					tono="azul"
					titulo={nombre}
					sub={
						correo
							? copiado === correo
								? 'Correo copiado'
								: correo
							: ingles
								? 'Docente'
								: i
									? 'Profesor'
									: 'Profesor principal'
					}
					alTocar={copiado === correo ? 'check-circle' : 'copy'}
					onPress={correo ? () => void copiar(correo) : undefined}
				/>
			))}
		</Lista>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		datos: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			columnGap: 26,
			rowGap: 10,
			paddingVertical: 13,
		},
		dato: { gap: 1 },
	})
);
