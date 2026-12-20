import { createContext, useContext } from 'react';
import { StyleSheet } from 'react-native';

// Colores tomados de las capturas de la app oficial.
const claro = {
	rojo: '#E50A17',
	boton: '#E50A17',
	sobreBoton: '#FFFFFF',
	rojoSuave: '#FFF0F1',
	fondo: '#F9FAFF',
	tarjeta: '#FFFFFF',
	texto: '#1C1C22',
	fuerte: '#000000',
	suave: '#42526A',
	linea: '#DDE3F0',
	lineaTiu: '#CCD9EC',
	lila: '#DBD9FF',
	aviso: '#FFF3D6',
	bien: '#0B7A3B',
	bienSuave: '#E3F4EA',
	ambar: '#8A5200',
	ambarSuave: '#FFF3D6',
	/** Azul de las clases y del avance: en letras e íconos, en rellenos con letra blanca y de fondo. */
	clase: '#3A3F8F',
	claseFuerte: '#3A3F8F',
	claseSuave: '#E9E8FF',
	/** Fondo de los íconos dentro de una tarjeta. */
	recuadro: '#F9FAFF',
	/** Opción elegida sobre lila. */
	elegido: '#FFFFFF',
	bordeCarne: '#B9B6F2',
	/** Color con que termina el fondo animado del TIU. */
	franja: '#F1F3FF',
	/** Marca de la sección abierta en el menú de abajo. */
	pildora: '#FFE3E5',
	/** Sombra detrás de los avisos. */
	velo: 'rgba(11, 16, 32, 0.5)',
	/** Sistema A · Atmosférico (armonizado con la familia cromática del TIU). */
	atmDegradado: ['#ECEBFF', '#F9FAFF', '#FFF1F2'] as readonly [string, string, string],
	atmMarcaAgua: 'rgba(229, 10, 23, 0.085)',
	atmLinea: 'rgba(20, 27, 50, 0.14)',
	atmSuperficie: 'rgba(255, 255, 255, 0.72)',
	/** Intro: luz detrás de la flama y haces de su interior; el primero es la base. */
	introBrillo: 'rgba(229, 10, 23, 0.30)',
	introHaces: ['#E50A17', '#F4525B', '#B80711', '#FF9BA0', '#CF0914', '#FFD9DB', '#9C0510'],
};
// El rojo de la marca resalta demasiado sobre oscuro: aquí va más suave, y más oscuro en los rellenos con letra blanca.
const oscuro: typeof claro = {
	rojo: '#DE5C62',
	boton: '#B23A40',
	sobreBoton: '#FFFFFF',
	rojoSuave: '#241726',
	fondo: '#0B1020',
	tarjeta: '#11172A',
	texto: '#EEF1FA',
	fuerte: '#FFFFFF',
	suave: '#AEB9D2',
	linea: '#2D3756',
	lineaTiu: '#2D3756',
	lila: '#2E3566',
	aviso: '#231B09',
	bien: '#63D591',
	bienSuave: '#12302A',
	ambar: '#F0C36B',
	ambarSuave: '#3A2C0E',
	clase: '#C3C0FA',
	claseFuerte: '#5B62C4',
	claseSuave: '#1E2450',
	recuadro: '#1C2442',
	elegido: '#4A5396',
	bordeCarne: '#AEB9D2',
	franja: '#141B32',
	pildora: '#3A1D2B',
	velo: 'rgba(0, 0, 0, 0.65)',
	atmDegradado: ['#1E2447', '#0B1020', '#24101A'] as readonly [string, string, string],
	atmMarcaAgua: 'rgba(222, 92, 98, 0.13)',
	atmLinea: 'rgba(174, 185, 210, 0.20)',
	atmSuperficie: 'rgba(17, 23, 42, 0.72)',
	introBrillo: 'rgba(222, 92, 98, 0.55)',
	introHaces: ['#7E252C', '#B23A40', '#4A1520', '#DE5C62', '#96303A', '#33101C'],
};

export type ModoColor = 'claro' | 'oscuro';
/** Lo que elige el alumno en Ajustes: `sistema` sigue el modo del teléfono. */
export type Tema = ModoColor | 'sistema';
export type EstiloVisual = 'atmosferico' | 'poster' | 'nordico';
export const ESTILO_INICIAL: EstiloVisual = 'atmosferico';
export const Modo = createContext<ModoColor>('claro');
/** Prepara lo mismo para los dos modos. */
export const enModos = <T>(crear: (C: typeof claro) => T): Record<ModoColor, T> => ({
	claro: crear(claro),
	oscuro: crear(oscuro),
});

export const F = {
	texto: 'PublicSans',
	titular: 'SolanoBold',
	tituloTiu: 'SolanoProBold',
	editorial: 'PlusJakartaSans',
	poster: 'Outfit',
	nordico: 'Figtree',
	mono: 'IBMPlexMono',
	iconos: 'Phosphor',
	iconosRellenos: 'PhosphorFill',
};

const letra = (
	fontSize: number,
	lineHeight: number,
	fontWeight: '400' | '500' | '600' | '700',
	espacio = 0
) => ({
	fontFamily: F.editorial,
	fontSize,
	lineHeight,
	fontWeight,
	letterSpacing: (fontSize * espacio) / 100,
});
/** Tamaños de letra del diseño 1.1.0, con los mismos nombres que en Figma. */
export const L = {
	pantalla: letra(28, 34, '700', -2),
	seccion: letra(18, 24, '600', -1),
	tarjeta: letra(16, 22, '600'),
	cuerpo: letra(15, 21, '400'),
	cuerpoFuerte: letra(15, 21, '600'),
	detalle: letra(13, 18, '500'),
	detalleFuerte: letra(13, 18, '600'),
	menu: letra(12, 16, '600'),
	cifraGrande: letra(34, 40, '700', -2),
	cifra: letra(20, 26, '700', -1),
	hora: { ...letra(14, 20, '500'), fontFamily: F.mono },
};

export const colores = enModos((C) => C);
export const comunes = enModos((C) =>
	StyleSheet.create({
		tarjeta: {
			backgroundColor: C.atmSuperficie,
			borderRadius: 16,
			padding: 16,
			marginBottom: 12,
			borderWidth: 1,
			borderColor: C.atmLinea,
		},
		titulo: { fontFamily: F.editorial, fontSize: 16, fontWeight: '600', color: C.texto },
		texto: { fontFamily: F.editorial, fontSize: 15, color: C.texto },
		suave: { fontFamily: F.editorial, fontSize: 13.5, color: C.suave },
		fila: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'space-between',
			gap: 12,
		},
		boton: {
			backgroundColor: C.boton,
			borderRadius: 12,
			minHeight: 48,
			paddingHorizontal: 20,
			alignItems: 'center',
			justifyContent: 'center',
		},
		botonTexto: { fontFamily: F.editorial, color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
		/** Abajo deja sitio para la curva del menú. */
		contenido: { padding: 16, paddingBottom: 48 },
	})
);

/** Colores (C), estilos comunes (e) y estilos de la pantalla (s) según el modo elegido. */
export function useEstilos<T>(estilos: Record<ModoColor, T>) {
	const modo = useContext(Modo);
	return { modo, C: colores[modo], e: comunes[modo], s: estilos[modo] };
}
