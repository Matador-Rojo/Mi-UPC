import { PublicSans_400Regular } from '@expo-google-fonts/public-sans/400Regular';
import { PublicSans_500Medium } from '@expo-google-fonts/public-sans/500Medium';
import { PublicSans_600SemiBold } from '@expo-google-fonts/public-sans/600SemiBold';
import { PublicSans_700Bold } from '@expo-google-fonts/public-sans/700Bold';
import { useFonts } from 'expo-font';
import { F } from '../diseno/letras';

const unica = (fontFamily: string, path: number) => ({
	fontFamily,
	fontDefinitions: [{ path, weight: 400 as const, style: 'normal' as const }],
});
const FUENTES = [
	{
		fontFamily: F.texto,
		fontDefinitions: [
			{ path: PublicSans_400Regular, weight: 400 as const, style: 'normal' as const },
			{ path: PublicSans_500Medium, weight: 500 as const, style: 'normal' as const },
			{ path: PublicSans_600SemiBold, weight: 600 as const, style: 'normal' as const },
			{ path: PublicSans_700Bold, weight: 700 as const, style: 'normal' as const },
		],
	},
	unica(F.rotulo, require('../../assets/fonts/Solano-Pro-Bold.otf')),
	unica(F.tiu, require('../../assets/fonts/Solano-Bold.otf')),
	unica(F.iconos, require('../../assets/fonts/Phosphor.ttf')),
	unica(F.iconosRellenos, require('../../assets/fonts/Phosphor-Fill.ttf')),
];

/** `true` cuando ya se puede dibujar. Si una letra falla, la app abre igual con la del teléfono. */
export function useFuentes() {
	const [listas, error] = useFonts(FUENTES);
	return listas || !!error;
}
