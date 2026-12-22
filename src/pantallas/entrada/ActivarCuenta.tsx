import { type ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { avisar } from '../../diseno/Dialogos';
import { L } from '../../diseno/letras';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Tarjeta } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useCopiar } from '../../telefono/useCopiar';
import { WHATSAPP_UPC } from '../../upc/enlaces';

const FRASE_ACTIVAR = 'PRIMER PASO OBLIGATORIO: ACTIVA TU CUENTA';

/** Los tres pasos en orden, cada uno con lo que hay que copiar. */
export function ActivarCuenta({ onVolver }: { onVolver: () => void }) {
	const { s } = useEstilos(estilos);
	const { copiado, copiar } = useCopiar();
	const abrirWhatsapp = () =>
		Linking.openURL(WHATSAPP_UPC.enlace).catch(() =>
			avisar(
				'No se pudo abrir WhatsApp',
				`Copia el número ${WHATSAPP_UPC.numero} y escríbele desde el equipo donde tengas WhatsApp.`,
				[
					{ text: 'Copiar número', onPress: () => copiar(WHATSAPP_UPC.limpio) },
					{ text: 'Cerrar', style: 'cancel' },
				]
			)
		);

	const paso = (n: number, texto: string, resto?: ReactNode) => (
		<Tarjeta style={s.paso}>
			<View style={s.numero}>
				<T l="principal" c="sobreBoton" maxFontSizeMultiplier={1}>
					{n}
				</T>
			</View>
			<View style={s.todo}>
				<T l={resto ? 'cuerpo' : 'cuerpoFuerte'} c={resto ? 'suave' : 'texto'}>
					{texto}
				</T>
				{resto}
			</View>
		</Tarjeta>
	);
	const boton = (valor: string, texto: string) => (
		<View style={s.copiar}>
			<Boton
				chico
				tipo="fuerte"
				icono={copiado === valor ? 'check-circle' : 'copy'}
				texto={copiado === valor ? 'Copiado' : texto}
				onPress={() => void copiar(valor)}
			/>
		</View>
	);
	return (
		<Subpantalla titulo="" onVolver={onVolver}>
			<T style={s.titulo} maxFontSizeMultiplier={1} accessibilityRole="header">
				{'ACTIVA\nTU CUENTA'}
			</T>
			<View style={s.pasos}>
				{paso(
					1,
					'Escribe al WhatsApp de la UPC',
					<>
						<T l="pantalla" selectable maxFontSizeMultiplier={1.1}>
							{WHATSAPP_UPC.numero}
						</T>
						{boton(WHATSAPP_UPC.limpio, 'Copiar número')}
					</>
				)}
				{paso(
					2,
					'Busca esta frase con la lupa del chat',
					<>
						<T l="cuerpoFuerte" selectable style={s.frase}>
							{FRASE_ACTIVAR}
						</T>
						{boton(FRASE_ACTIVAR, 'Copiar frase')}
					</>
				)}
				{paso(3, 'Sigue los pasos del mensaje que aparece.')}
			</View>
			<Boton
				icono="whatsapp-logo"
				texto="Abrir WhatsApp de la UPC"
				onPress={() => void abrirWhatsapp()}
			/>
		</Subpantalla>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		titulo: { ...L.nota, fontSize: 74, lineHeight: 66, marginTop: -8 },
		pasos: { gap: 12 },
		paso: { flexDirection: 'row', gap: 14, paddingVertical: 18 },
		numero: {
			width: 38,
			height: 38,
			borderRadius: 19,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.boton,
		},
		frase: { marginTop: 4 },
		copiar: { alignSelf: 'flex-start', marginTop: 10 },
	})
);
