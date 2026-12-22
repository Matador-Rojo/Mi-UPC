import { Text } from 'react-native';
import { F } from './letras';

// Solo los íconos de Phosphor que usa la app (MIT). Ver LICENCIAS.md.
const GLIFOS = {
	house: 0xe2c2,
	books: 0xe758,
	'graduation-cap': 0xe62c,
	'squares-four': 0xe464,
	bell: 0xe0ce,
	'check-circle': 0xe184,
	'caret-right': 0xe13a,
	'caret-left': 0xe138,
	'caret-down': 0xe136,
	'caret-up': 0xe13c,
	'calendar-blank': 0xe10a,
	'file-text': 0xe23a,
	'users-three': 0xe68e,
	'list-checks': 0xeadc,
	exam: 0xe742,
	'credit-card': 0xe1d2,
	laptop: 0xe586,
	globe: 0xe288,
	buildings: 0xe102,
	'folder-open': 0xe256,
	clock: 0xe19a,
	'user-check': 0xeafa,
	calculator: 0xe538,
	question: 0xe3e8,
	'shopping-bag': 0xe416,
	'map-pin': 0xe316,
	bus: 0xe106,
	copy: 0xe1ca,
	palette: 0xe6c8,
	camera: 0xe10e,
	'arrows-clockwise': 0xe094,
	'whatsapp-logo': 0xe5d0,
	phone: 0xe3b8,
	'lock-key': 0xe2fe,
	info: 0xe2ce,
	'sign-out': 0xe42a,
	'arrow-left': 0xe058,
	'warning-circle': 0xe4e2,
	'identification-card': 0xe2c8,
	x: 0xe4f6,
} as const;
export type NombreIcono = keyof typeof GLIFOS;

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
