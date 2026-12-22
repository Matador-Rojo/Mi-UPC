import { type NombreIcono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Fila, Lista } from '../../diseno/piezas';
import { type Servicio } from '../../upc/ciclo';
import { type Pagina } from '../../web/PaginaWeb';

const iconoDe = (nombre: string): NombreIcono =>
	/bibliotec/i.test(nombre)
		? 'books'
		: /cub[ií]culo|reserva|sala/i.test(nombre)
			? 'users-three'
			: /tienda/i.test(nombre)
				? 'shopping-bag'
				: /aula/i.test(nombre)
					? 'laptop'
					: 'globe';

/** La lista completa de servicios que publica Mi UPC. */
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
		<Subpantalla titulo="Todos los servicios" onVolver={onVolver}>
			<Lista>
				{servicios.map((x) => (
					<Fila
						key={x.nombre}
						icono={iconoDe(x.nombre)}
						tono="indigo"
						titulo={x.nombre}
						onPress={() => onPagina({ titulo: x.nombre, url: x.url })}
					/>
				))}
			</Lista>
		</Subpantalla>
	);
}
