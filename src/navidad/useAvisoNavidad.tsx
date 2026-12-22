import { useEffect, useRef } from 'react';
import { Image } from 'react-native';
import { avisar } from '../diseno/Dialogos';
import { type ModoColor } from '../diseno/tema';
import Storage from '../telefono/almacen';

const ICONOS = {
	claro: require('../../assets/iconos/navidad-claro.png'),
	rojo: require('../../assets/iconos/navidad-rojo.png'),
	oscuro: require('../../assets/iconos/navidad-oscuro.png'),
	negro: require('../../assets/iconos/navidad-negro.png'),
};

/** En diciembre ofrece, una sola vez, el modo navideño. Activarlo y apagarlo se puede siempre en Perfil. */
export function useAvisoNavidad(
	/** La app ya está a la vista y no hay otro aviso. */
	listo: boolean,
	modo: ModoColor,
	{ activado, onActivar }: { activado: boolean; onActivar: () => void }
) {
	const mostrado = useRef(false);
	useEffect(() => {
		const hoy = new Date();
		const clave = `navidad:preguntado:${hoy.getFullYear()}`;
		if (!listo || activado || mostrado.current || hoy.getMonth() !== 11) return;
		if (Storage.getItemSync(clave)) return;
		mostrado.current = true;
		Storage.setItemSync(clave, 'si');
		avisar(
			'Llegó la Navidad',
			'Pon nieve y luces en Mi UPC. Puedes apagarlo cuando quieras en Perfil.',
			[
				{ text: 'Activar', onPress: onActivar },
				{ text: 'Ahora no', style: 'cancel' },
			],
			{
				arriba: (
					<Image
						source={ICONOS[modo]}
						style={{ width: 88, height: 88, borderRadius: 24 }}
					/>
				),
			}
		);
	}, [listo, activado, modo, onActivar]);
}
