import { Aro } from '../diseno/Aro';
import { Dibujo } from '../diseno/Dibujo';
import { useColores, verdeCopiado } from '../diseno/tema';

/** El logo del aviso de la versión nueva, con el avance de la descarga alrededor. */
export function MiniLogo({ parte, listo }: { parte: number; listo?: boolean }) {
	const { modo, C } = useColores();
	return (
		<Aro
			tam={42}
			grosor={4}
			parte={parte}
			color={listo ? verdeCopiado(C, modo) : modo === 'claro' ? C.rojo : '#FF5A62'}
			via={C.viaDestacado}
		>
			<Dibujo n="logo" tam={21} color={C.acentoDestacado} />
		</Aro>
	);
}
