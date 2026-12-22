import { Subpantalla } from '../../diseno/Pantalla';
import { Fila, Lista } from '../../diseno/piezas';
import { type Servicio } from '../../upc/ciclo';
import { type Pagina } from '../../web/PaginaWeb';
import { masServicios } from './iconosServicio';

/** Los servicios de la UPC que no se ven en la pantalla de Servicios. */
export function Catalogo({
	servicios,
	onPagina,
	onVolver,
}: {
	servicios: Servicio[];
	onPagina: (p: Pagina) => void;
	onVolver: () => void;
}) {
	return (
		<Subpantalla titulo="Otros servicios" onVolver={onVolver}>
			<Lista>
				{masServicios(servicios).otros.map((x) => (
					<Fila
						key={x.nombre}
						icono={x.icono}
						tono={x.tono}
						titulo={x.nombre}
						onPress={() => onPagina({ titulo: x.nombre, url: x.url })}
					/>
				))}
			</Lista>
		</Subpantalla>
	);
}
