import { Image } from 'react-native';
import { useColores } from '../diseno/tema';

// El mismo logo del ícono navideño de cada tema, sin su fondo.
const LOGOS = {
	claro: require('../../assets/iconos/navidad-claro-fg.png'),
	rojo: require('../../assets/iconos/navidad-rojo-fg.png'),
	oscuro: require('../../assets/iconos/navidad-oscuro-fg.png'),
	negro: require('../../assets/iconos/navidad-negro-fg.png'),
};

/** Ocupa lo mismo que el logo de tamaño `tam`: el gorro y la ramita sobresalen. */
export function LogoConGorro({ tam }: { tam: number }) {
	const { modo } = useColores();
	const lado = (tam * 96) / 46,
		sale = (-tam * 25) / 46;
	return (
		<Image
			source={LOGOS[modo]}
			fadeDuration={0}
			accessible={false}
			style={{ position: 'absolute', left: sale, top: sale, width: lado, height: lado }}
		/>
	);
}
