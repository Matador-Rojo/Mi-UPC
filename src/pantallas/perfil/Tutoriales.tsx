import { useState } from 'react';
import { Subpantalla } from '../../diseno/Pantalla';
import { Etiqueta, Fila, Lista } from '../../diseno/piezas';
import { T } from '../../diseno/Texto';
import { GUIAS, type IdGuia } from '../../guias/guias';
import { guiasVistas } from '../../guias/useGuia';

/** Las guías paso a paso. Cada una se hace sobre la propia app. */
export function Tutoriales({
	onEmpezar,
	onVolver,
}: {
	onEmpezar: (id: IdGuia) => void;
	onVolver: () => void;
}) {
	const [vistas] = useState(guiasVistas);
	return (
		<Subpantalla titulo="Tutoriales" onVolver={onVolver}>
			<T c="suave">Cada uno dura menos de un minuto.</T>
			<Lista>
				{GUIAS.map(({ id, icono, tono, nombre, sub }) => (
					<Fila
						key={id}
						icono={icono}
						tono={tono}
						titulo={nombre}
						sub={sub}
						derecha={vistas.includes(id) && <Etiqueta texto="Visto" tono="bien" />}
						onPress={() => onEmpezar(id)}
					/>
				))}
			</Lista>
		</Subpantalla>
	);
}
