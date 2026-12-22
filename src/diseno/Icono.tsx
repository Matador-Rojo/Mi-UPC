import { Text } from 'react-native';
import { GLIFOS, type NombreIcono } from './glifos';
import { F } from './letras';

export type { NombreIcono };

/** Decorativo: el lector de pantalla lee el texto que lo acompaña. `relleno` solo existe para los del menú. */
export function Icono({
	n,
	color,
	tam = 22,
	relleno,
}: {
	n: NombreIcono;
	color: string;
	tam?: number;
	relleno?: boolean;
}) {
	return (
		<Text
			allowFontScaling={false}
			accessible={false}
			importantForAccessibility="no-hide-descendants"
			accessibilityElementsHidden
			style={{
				fontFamily: relleno ? F.iconosRellenos : F.iconos,
				fontSize: tam,
				lineHeight: tam,
				width: tam,
				height: tam,
				color,
				includeFontPadding: false,
			}}
		>
			{String.fromCodePoint(GLIFOS[n])}
		</Text>
	);
}
