import { Aro } from '../diseno/Aro';
import { Dibujo } from '../diseno/Dibujo';
import { useColores } from '../diseno/tema';

/** El logo del aviso de la versión nueva, con el avance de la descarga alrededor. */
export function MiniLogo({ parte, listo }: { parte: number; listo?: boolean }) {
	const { modo, C } = useColores();
	// Va sobre `elegido`: oscuro en Claro y casi blanco en los demás.
	const [avance, via] =
		modo === 'claro'
			? [listo ? '#6FE0B5' : '#FF5A62', 'rgba(255, 255, 255, 0.2)']
			: [listo ? '#08805F' : C.rojo, 'rgba(20, 24, 58, 0.14)'];
	return (
		<Aro tam={42} grosor={4} parte={parte} color={avance} via={via}>
			<Dibujo n="logo" tam={21} color={C.sobreElegido} />
		</Aro>
	);
}
