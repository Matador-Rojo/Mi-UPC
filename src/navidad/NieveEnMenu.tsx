import { Image, View } from 'react-native';
import { useColores } from '../diseno/tema';

// Dibujada para seguir la curva de cada pieza; en Claro lleva una sombra que la separa del fondo.
const NIEVE = {
	menu: [
		require('../../assets/navidad/nieve-menu-claro.png'),
		require('../../assets/navidad/nieve-menu.png'),
	],
	tiu: [
		require('../../assets/navidad/nieve-tiu-claro.png'),
		require('../../assets/navidad/nieve-tiu.png'),
	],
};

export function NieveEnMenu({ sobre, ancho }: { sobre: keyof typeof NIEVE; ancho: number }) {
	const { modo } = useColores();
	return (
		// Android no hace caso a `pointerEvents` en una imagen: sin esta vista, la nieve se queda con los toques.
		<View style={{ position: 'absolute', left: 0, top: -15, pointerEvents: 'none' }}>
			<Image
				source={NIEVE[sobre][modo === 'claro' ? 0 : 1]}
				resizeMode="stretch"
				accessible={false}
				style={{ width: ancho, height: 56 }}
			/>
		</View>
	);
}
