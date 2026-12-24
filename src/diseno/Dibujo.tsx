import { Image, type ImageStyle, type StyleProp } from 'react-native';

// Dibujos propios en blanco: toman el color con `tintColor`.
const DIBUJOS = {
	sol: require('../../assets/dibujos/sol.png'),
	mochila: require('../../assets/dibujos/mochila-chica.png'),
	'wifi-apagado': require('../../assets/dibujos/wifi-apagado.png'),
	copo: require('../../assets/dibujos/copo.png'),
	tiu: require('../../assets/dibujos/tiu.png'),
	basurero: require('../../assets/dibujos/basurero.png'),
	'basurero-tapa': require('../../assets/dibujos/basurero-tapa.png'),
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
