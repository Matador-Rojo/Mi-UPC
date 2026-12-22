import { useContext } from 'react';
import { View } from 'react-native';
import { Dibujo } from '../../diseno/Dibujo';
import { useColores } from '../../diseno/tema';
import { ConNavidad } from '../../navidad/ajuste';
import { LogoConGorro } from '../../navidad/LogoConGorro';
import { colorLogo } from './medidas';

export function LogoEsquina({ tam }: { tam: number }) {
	const { modo, C } = useColores();
	const navidad = useContext(ConNavidad);
	return (
		<View style={{ width: tam, height: tam }}>
			{navidad ? (
				<LogoConGorro tam={tam} />
			) : (
				<Dibujo n="logo" tam={tam} color={colorLogo(C, modo)} />
			)}
		</View>
	);
}
