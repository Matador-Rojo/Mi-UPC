import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';
import { prepararAlmacen } from '../telefono/almacen';
import '../telefono/versionEnFondo';
import { Aplicacion } from './Aplicacion';

/** Abre los datos guardados y, con ellos listos, la app. */
export default function App() {
	const [estado, setEstado] = useState<'abriendo' | 'listo' | 'fallo'>('abriendo');
	useEffect(() => {
		if (estado !== 'abriendo') return;
		let activo = true;
		void prepararAlmacen().then(
			() => activo && setEstado('listo'),
			() => activo && setEstado('fallo')
		);
		return () => {
			activo = false;
		};
	}, [estado]);
	if (estado === 'listo') return <Aplicacion />;
	// Sin color propio: detrás se ve el que puso Android, que es el del tema, y no se nota el paso a la entrada.
	if (estado === 'abriendo') return null;
	// Aquí todavía no hay letras ni tema: va con lo que trae el teléfono.
	return (
		<View style={s.fallo}>
			<StatusBar style="dark" />
			<Text style={s.texto}>No se pudieron abrir tus datos guardados.</Text>
			<Button title="Reintentar" color="#E50A17" onPress={() => setEstado('abriendo')} />
		</View>
	);
}

const s = StyleSheet.create({
	fallo: {
		flex: 1,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 16,
		padding: 24,
		backgroundColor: '#FFFFFF',
	},
	texto: { fontSize: 16, color: '#14183A', textAlign: 'center' },
});
