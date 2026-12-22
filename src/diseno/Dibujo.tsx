import { Image, type ImageStyle, type StyleProp } from 'react-native';

// Dibujos propios en blanco: toman el color con `tintColor`.
const DIBUJOS = {
	atomo: require('../../assets/dibujos/atomo.png'),
	funcion: require('../../assets/dibujos/funcion.png'),
	barras: require('../../assets/dibujos/barras.png'),
	fabrica: require('../../assets/dibujos/fabrica.png'),
	balanza: require('../../assets/dibujos/balanza.png'),
	sol: require('../../assets/dibujos/sol.png'),
	'wifi-apagado': require('../../assets/dibujos/wifi-apagado.png'),
	copo: require('../../assets/dibujos/copo.png'),
	tiu: require('../../assets/dibujos/tiu.png'),
	marca: require('../../assets/dibujos/marca.png'),
	logo: require('../../assets/logo-upc.png'),
};
export type NombreDibujo = keyof typeof DIBUJOS;

/** Decorativo: el lector de pantalla lee el texto que lo acompaña. */
export function Dibujo({
	n,
	color,
	tam,
	style,
	onListo,
}: {
	n: NombreDibujo;
	color: string;
	tam: number;
	style?: StyleProp<ImageStyle>;
	onListo?: () => void;
}) {
	return (
		<Image
			source={DIBUJOS[n]}
			fadeDuration={0}
			onLoadEnd={onListo}
			accessible={false}
			style={[{ width: tam, height: tam, tintColor: color }, style]}
		/>
	);
}
