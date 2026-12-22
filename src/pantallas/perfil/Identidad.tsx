import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Icono } from '../../diseno/Icono';
import { Lista } from '../../diseno/piezas';
import { enModos, esOscuro, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { enNombre, sedeEn } from '../../upc/ciclo';
import { type Alumno } from '../../upc/miupc';
import { SIN_FOTO } from './CambiarFoto';

/** La foto, el nombre y los códigos del alumno, que se pueden copiar. */
export function Identidad({ alumno, foto }: { alumno: Alumno; foto: string | null }) {
	const { modo, s } = useEstilos(estilos);
	return (
		<View style={s.identidad}>
			<Image
				source={foto ? { uri: foto } : SIN_FOTO[esOscuro(modo) ? 'oscuro' : 'claro']}
				style={s.foto}
				accessibilityIgnoresInvertColors
			/>
			<View>
				<T l="bloque" style={s.centro}>
					{enNombre(alumno.nombre)}
				</T>
				<T c="suave" style={s.centro}>
					{alumno.carrera}, {sedeEn(alumno.campus)}
				</T>
			</View>
			<View style={s.datos}>
				<Lista>
					<Dato nombre="Código" valor={alumno.codUsuario} />
					{!!alumno.idBanner && <Dato nombre="ID Banner" valor={alumno.idBanner} />}
					<Dato nombre="Correo" valor={`${alumno.codUsuario.toLowerCase()}@upc.edu.pe`} />
				</Lista>
			</View>
		</View>
	);
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
	const { C, s } = useEstilos(estilos);
	const [copiado, setCopiado] = useState(false);
	return (
		<Pressable
			onPress={() => void Clipboard.setStringAsync(valor).then(() => setCopiado(true))}
			style={({ pressed }) => [s.dato, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityLabel={`${nombre}: ${valor}. Copiar`}
		>
			<T l="detalle" c="suave" style={s.nombre} accessibilityLiveRegion="polite">
				{copiado ? 'Copiado' : nombre}
			</T>
			<T l="cuerpoFuerte" style={s.valor}>
				{valor}
			</T>
			<Icono n={copiado ? 'check-circle' : 'copy'} tam={22} color={C.suave} />
		</Pressable>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		centro: { textAlign: 'center' },
		presionado: { opacity: 0.65 },
		identidad: { alignItems: 'center', gap: 12 },
		foto: { width: 104, height: 104, borderRadius: 52, backgroundColor: C.tarjeta },
		datos: { alignSelf: 'stretch', marginTop: 8 },
		dato: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54 },
		nombre: { minWidth: 76 },
		valor: { flex: 1 },
	})
);
