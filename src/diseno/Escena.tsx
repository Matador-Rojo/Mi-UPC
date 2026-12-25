import { Image, StyleSheet, View } from 'react-native';
import { Boton } from './piezas';
import { enModos, useEstilos } from './tema';
import { T } from './Texto';

// Dibujos propios en dos partes: la línea y el acento, cada una con su color.
const ESCENAS = {
	'sin-internet': [
		require('../../assets/dibujos/sin-internet.png'),
		require('../../assets/dibujos/sin-internet-acento.png'),
	],
	'dia-libre': [
		require('../../assets/dibujos/dia-libre.png'),
		require('../../assets/dibujos/dia-libre-acento.png'),
	],
	mochila: [
		require('../../assets/dibujos/mochila.png'),
		require('../../assets/dibujos/mochila-acento.png'),
	],
	libros: [
		require('../../assets/dibujos/libros.png'),
		require('../../assets/dibujos/libros-acento.png'),
	],
	examen: [
		require('../../assets/dibujos/examen.png'),
		require('../../assets/dibujos/examen-acento.png'),
	],
	asistencia: [
		require('../../assets/dibujos/asistencia.png'),
		require('../../assets/dibujos/asistencia-acento.png'),
	],
	'al-dia': [
		require('../../assets/dibujos/al-dia.png'),
		require('../../assets/dibujos/al-dia-acento.png'),
	],
};

/** Lo que se ve cuando no hay nada que mostrar: un dibujo, qué pasa y, si se puede, qué hacer. */
export function Escena({
	dibujo,
	titulo,
	texto,
	boton,
	onBoton,
}: {
	dibujo: keyof typeof ESCENAS;
	titulo: string;
	texto: string;
	boton?: string;
	onBoton?: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const [linea, acento] = ESCENAS[dibujo];
	const colorAcento = modo !== 'claro' ? '#FFC58A' : dibujo === 'dia-libre' ? '#E8730C' : C.rojo;
	return (
		<View style={s.escena}>
			<View accessible={false}>
				<Image source={linea} style={[s.dibujo, { tintColor: C.texto }]} />
				<Image source={acento} style={[s.dibujo, s.encima, { tintColor: colorAcento }]} />
			</View>
			<T l="pantalla" style={s.titulo} accessibilityRole="header">
				{titulo}
			</T>
			<T c="suave" style={s.texto}>
				{texto}
			</T>
			{boton && onBoton && (
				<View style={s.boton}>
					<Boton texto={boton} onPress={onBoton} />
				</View>
			)}
		</View>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		escena: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 24 },
		dibujo: { width: 240, height: 160 },
		encima: { position: 'absolute' },
		titulo: { marginTop: 14, textAlign: 'center' },
		texto: { marginTop: 8, maxWidth: 300, textAlign: 'center' },
		boton: { marginTop: 22, width: 220 },
	})
);
