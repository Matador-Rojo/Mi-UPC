import { Aro } from '../diseno/Aro';
import { Dibujo } from '../diseno/Dibujo';
import { useColores } from '../diseno/tema';

/** El logo del aviso de la versión nueva, con el avance de la descarga alrededor. */
export function MiniLogo({ parte, listo }: { parte: number; listo?: boolean }) {
	const { C } = useColores();
	return (
		<Aro
			tam={42}
			grosor={4}
			parte={parte}
			color={listo ? '#6FE0B5' : '#FF5A62'}
			via="rgba(255, 255, 255, 0.2)"
		>
			<Dibujo n="logo" tam={21} color={C.sobreDestacado} />
		</Aro>
	);
}
