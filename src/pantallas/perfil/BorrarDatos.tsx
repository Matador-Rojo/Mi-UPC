import { NativeModules, Pressable, StyleSheet } from 'react-native';
import { avisar } from '../../diseno/Dialogos';
import { T } from '../../diseno/Texto';

const privacidad = NativeModules.PrivacidadApp as { borrarDatos(): Promise<boolean> } | undefined;

const confirmar = () =>
	avisar(
		'¿Borrar los datos de Mi UPC?',
		'Android cerrará y restablecerá Mi UPC. Se borrarán las cuentas recordadas, las fotos, los horarios, las notas y los ajustes guardados por la app. Los datos de la UPC y los archivos que guardaste en Descargas siguen allí.',
		[
			{ text: 'Cancelar', style: 'cancel' },
			{
				text: 'Borrar datos',
				style: 'destructive',
				onPress: async () => {
					const borrado = await privacidad?.borrarDatos().catch(() => false);
					if (!borrado) avisar('No se pudieron borrar los datos', 'Vuelve a intentarlo.');
				},
			},
		]
	);

/** Deja la app como recién instalada. Solo existe en Android. */
export function BorrarDatos() {
	if (!privacidad) return null;
	return (
		<Pressable
			onPress={confirmar}
			style={({ pressed }) => [s.borrar, pressed && s.presionado]}
			accessibilityRole="button"
		>
			<T l="detalleFuerte" c="suave">
				Borrar datos de este teléfono
			</T>
		</Pressable>
	);
}

const s = StyleSheet.create({
	borrar: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
	presionado: { opacity: 0.65 },
});
