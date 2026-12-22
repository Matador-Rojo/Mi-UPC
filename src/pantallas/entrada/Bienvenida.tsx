import { useState, type ComponentProps } from 'react';
import { Lienzo } from '../../diseno/Lienzo';
import { RECUPERAR_CLAVE } from '../../upc/enlaces';
import { PaginaWeb } from '../../web/PaginaWeb';
import { ActivarCuenta } from './ActivarCuenta';
import { Portada } from './Portada';

type Props = Pick<ComponentProps<typeof Portada>, 'aviso' | 'cargando' | 'onEntrar'>;

/** Antes de iniciar sesión: la portada y lo que se abre desde ella. */
export function Bienvenida(props: Props) {
	const [vista, setVista] = useState<'portada' | 'activar' | 'recuperar'>('portada');
	const volver = () => setVista('portada');
	return (
		<Lienzo de="portada">
			{vista === 'recuperar' ? (
				<PaginaWeb {...RECUPERAR_CLAVE} onVolver={volver} />
			) : vista === 'activar' ? (
				<ActivarCuenta onVolver={volver} />
			) : (
				<Portada
					{...props}
					onRecuperar={() => setVista('recuperar')}
					onActivar={() => setVista('activar')}
				/>
			)}
		</Lienzo>
	);
}
