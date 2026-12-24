import { createContext, useContext } from 'react';
import type { ViewStyle } from 'react-native';

/** Los cuatro temas. `rojo` es el que el alumno ve como «Carmesí»: conserva su nombre para no perder lo guardado. */
export type ModoColor = 'claro' | 'rojo' | 'oscuro' | 'negro';
/** Lo que elige el alumno en Perfil: `sistema` sigue el modo del teléfono. */
export type Tema = ModoColor | 'sistema';
/** Claro va primero: es el tema con el que empieza la app. */
export const TEMAS: readonly (readonly [Tema, string])[] = [
	['claro', 'Claro'],
	['rojo', 'Carmesí'],
	['oscuro', 'Oscuro'],
	['negro', 'Negro'],
	['sistema', 'Sistema'],
];

const TINTA = '#14183A';
const claro = {
	/** Con qué abre la app. Es el mismo color que pinta Android antes de cargarla: ver `plugins/splash.js`. */
	fondo: '#FFFFFF',
	texto: TINTA,
	suave: '#4A5072',
	enlace: '#C70812',
	linea: 'rgba(20, 24, 58, 0.13)',
	/** Bloques que dejan ver el degradado de atrás. */
	tarjeta: 'rgba(255, 255, 255, 0.62)',
	/** Ventanas de aviso: van encima de todo y no dejan ver nada. */
	ventana: '#FFFFFF',
	velo: 'rgba(8, 10, 30, 0.5)',
	/** La tarjeta de los tutoriales y lo que oscurecen: igual en los cuatro temas, para que resalte lo señalado. */
	guia: '#FFFFFF',
	veloGuia: 'rgba(8, 10, 30, 0.72)',
	rojo: '#E50A17',
	boton: '#E50A17',
	sobreBoton: '#FFFFFF',
	/** Opción elegida en un selector y botón de segunda importancia. */
	elegido: TINTA,
	sobreElegido: '#FFFFFF',
	/** Un solo color por tema para lo que tiene que resaltar: el aula virtual, los avisos que flotan y la portada de las versiones. */
	destacado: {
		backgroundColor: '#E6E4FF',
		backgroundImage: 'linear-gradient(145deg, #FFFFFF, #E6E4FF 60%, #CFCDFF)',
	} as ViewStyle,
	sobreDestacado: TINTA,
	/** El logo o el dibujo que va encima. */
	acentoDestacado: '#E50A17',
	/** Fondo y letra de su botón. */
	botonDestacado: ['#E50A17', '#FFFFFF'] as readonly [string, string],
	/** Lo que falta de un círculo y las casillas de encima. */
	viaDestacado: 'rgba(229, 10, 23, 0.2)',
	casillaDestacado: 'rgba(20, 24, 58, 0.08)',
	/** Tarjeta grande con el degradado propio del tema: tu promedio y un día sin clases. Encima va `texto`. */
	panel: {
		backgroundColor: '#ECEBFF',
		backgroundImage: 'linear-gradient(145deg, #FFFFFF 15%, #ECEBFF 60%, #DAD9FF)',
	} as ViewStyle,
	panelSuave: '#4A5072',
	/** Etiqueta sobre el panel, y la curva del promedio con lo que queda debajo. */
	panelEtiqueta: '#E3E2FC',
	curva: '#4B4FE2',
	/** Color y cuánto se nota, de 0 a 100. */
	bajoCurva: ['#4B4FE2', 17] as readonly [string, number],
	sol: '#E0701A',
	bien: '#08704F',
	bienSuave: '#D9F2E6',
	ambar: '#8A4B00',
	ambarSuave: '#FBE7CF',
	/** Estados que solo informan. El ámbar queda para lo que está por vencer o en riesgo. */
	info: '#0A5A9C',
	infoSuave: '#DCEBF8',
	/** El logo grande detrás del inicio de sesión. */
	marca: 'rgba(229, 10, 23, 0.20)',
	/** Fondo del plano de la sede: un solo color, porque con degradado el campus se pierde. */
	fondoMapa: { backgroundColor: '#C9C7F5' } as ViewStyle,
	/** Plano de la sede: jardines, caminos, edificios, letras, y el pabellón marcado con su letra. */
	mapa: ['#CDEBDD', '#FFFFFF', '#B7B6F0', TINTA, '#E50A17', '#FFFFFF'] as readonly string[],
	/** La evaluación que se pierde por DPI: su fondo y la palabra «DPI». */
	fondoDpi: { backgroundColor: '#FCDEE0' } as ViewStyle,
	letraDpi: '#C70812',
	/** Globo que sale al tocar la barra de puntos: fondo y letra. */
	globo: [TINTA, '#FFFFFF'] as readonly [string, string],
	menu: {
		/** El color en que se pierde lo que pasa por detrás. */
		niebla: '255, 250, 252',
		fondo: 'rgba(255, 255, 255, 0.46)',
		borde: 'rgba(255, 255, 255, 0.85)',
		sombra: '0px 8px 24px rgba(70, 60, 150, 0.18)',
		icono: '#4A5072',
		abierta: '#FFFFFF',
		iconoAbierta: '#E50A17',
		textoAbierta: TINTA,
		tiu: '#E50A17',
		sobreTiu: '#FFFFFF',
	},
};
export type Colores = typeof claro;

const rojo: Colores = {
	...claro,
	fondo: '#BE1030',
	texto: '#FFFFFF',
	suave: '#FFFFFF',
	enlace: '#FFFFFF',
	linea: 'rgba(255, 255, 255, 0.30)',
	tarjeta: 'rgba(60, 0, 14, 0.24)',
	guia: '#5E0419',
	rojo: '#BE1030',
	boton: '#FFFFFF',
	sobreBoton: '#A30D29',
	elegido: '#FFFFFF',
	sobreElegido: TINTA,
	destacado: {
		backgroundColor: '#9C0A2E',
		backgroundImage: 'linear-gradient(125deg, #5A0518, #9C0A2E 60%, #DE2450)',
	},
	sobreDestacado: '#FFFFFF',
	acentoDestacado: '#FFFFFF',
	botonDestacado: ['#FFFFFF', '#5A0518'],
	viaDestacado: 'rgba(255, 255, 255, 0.2)',
	casillaDestacado: 'rgba(255, 255, 255, 0.12)',
	panel: {
		backgroundColor: '#940B2C',
		backgroundImage: 'linear-gradient(145deg, #7C0824, #940B2C 55%, #AE1436)',
	},
	panelSuave: '#FFFFFF',
	panelEtiqueta: '#FFFFFF',
	curva: '#FFFFFF',
	bajoCurva: ['#3C0012', 32],
	sol: '#FFC58A',
	marca: 'rgba(80, 0, 20, 0.50)',
	fondoMapa: { backgroundColor: '#4A0517' },
	mapa: ['#75102D', '#A33A54', '#C24C67', '#FFFFFF', '#FFFFFF', '#A30D29'],
	fondoDpi: { backgroundColor: '#4A0517' },
	letraDpi: '#FFFFFF',
	globo: ['#4A0517', '#FFFFFF'],
	menu: {
		niebla: '150, 10, 36',
		fondo: 'rgba(140, 9, 34, 0.66)',
		borde: 'rgba(255, 255, 255, 0.07)',
		sombra: '0px 8px 22px rgba(60, 0, 14, 0.26)',
		icono: '#FFFFFF',
		abierta: 'rgba(255, 255, 255, 0.24)',
		iconoAbierta: '#FFFFFF',
		textoAbierta: '#FFFFFF',
		tiu: '#FFFFFF',
		sobreTiu: '#BE1030',
	},
};

const oscuro: Colores = {
	...claro,
	fondo: '#0B1020',
	texto: '#F0F2FC',
	suave: '#AEB6D6',
	enlace: '#F0F2FC',
	linea: 'rgba(170, 185, 255, 0.22)',
	tarjeta: 'rgba(128, 146, 255, 0.13)',
	ventana: '#1A2148',
	guia: '#1F2658',
	velo: 'rgba(0, 0, 0, 0.6)',
	elegido: '#F0F2FC',
	sobreElegido: '#0B1020',
	destacado: {
		backgroundColor: '#4C38AC',
		backgroundImage: 'linear-gradient(125deg, #2B3BA6, #4C38AC 60%, #7A3BB4)',
	},
	sobreDestacado: '#FFFFFF',
	acentoDestacado: '#FFFFFF',
	botonDestacado: ['#FFFFFF', '#2B3BA6'],
	viaDestacado: 'rgba(255, 255, 255, 0.2)',
	casillaDestacado: 'rgba(255, 255, 255, 0.12)',
	panel: {
		backgroundColor: '#35297A',
		backgroundImage: 'linear-gradient(145deg, #1E2A6B, #35297A 55%, #54297F)',
	},
	panelSuave: '#FFFFFF',
	panelEtiqueta: '#FFFFFF',
	curva: '#FFFFFF',
	bajoCurva: ['#0C082C', 38],
	sol: '#FFC58A',
	bien: '#6FE0B5',
	bienSuave: 'rgba(70, 200, 150, 0.18)',
	ambar: '#FFC58A',
	ambarSuave: 'rgba(255, 170, 80, 0.18)',
	info: '#A6D0FF',
	infoSuave: 'rgba(120, 185, 255, 0.18)',
	marca: 'rgba(150, 165, 255, 0.30)',
	fondoMapa: { backgroundColor: '#322F88' },
	mapa: ['#244F68', '#4B7F99', '#6D62C6', '#FFFFFF', '#E50A17', '#FFFFFF'],
	fondoDpi: { backgroundColor: '#550E1D' },
	letraDpi: '#FFFFFF',
	globo: ['#F0F2FC', '#0B1020'],
	menu: {
		niebla: '14, 16, 46',
		fondo: 'rgba(43, 51, 118, 0.48)',
		borde: 'rgba(180, 192, 255, 0.10)',
		sombra: '0px 8px 22px rgba(0, 0, 0, 0.26)',
		icono: '#C9CFEC',
		abierta: 'rgba(170, 185, 255, 0.28)',
		iconoAbierta: '#FFFFFF',
		textoAbierta: '#FFFFFF',
		tiu: '#E50A17',
		sobreTiu: '#FFFFFF',
	},
};

/** Negro puro: en pantallas OLED esos puntos quedan apagados. Sin degradado y con los botones en blanco. */
const negro: Colores = {
	...oscuro,
	fondo: '#000000',
	texto: '#F6F6F8',
	suave: '#AEB0BA',
	enlace: '#F6F6F8',
	linea: '#2A2C33',
	tarjeta: '#141519',
	ventana: '#1C1D22',
	guia: '#1C1D22',
	boton: '#FFFFFF',
	sobreBoton: '#000000',
	elegido: '#F6F6F8',
	sobreElegido: '#000000',
	destacado: { backgroundColor: '#2A2C34' },
	botonDestacado: ['#FFFFFF', '#1C1D22'],
	panel: {
		backgroundColor: '#1C1D22',
		backgroundImage: 'linear-gradient(145deg, #15161A, #1C1D22 55%, #292B33)',
		borderWidth: 1,
		borderColor: '#30323A',
	},
	panelSuave: '#C9CBD3',
	bajoCurva: ['#000000', 40],
	marca: '#2B2D35',
	fondoMapa: { backgroundColor: '#1C1D22', borderWidth: 1, borderColor: '#30323A' },
	mapa: ['#1F2C27', '#46524C', '#5A5D68', '#FFFFFF', '#FFFFFF', '#101114'],
	fondoDpi: { backgroundColor: '#26272D', borderWidth: 1, borderColor: '#3A3C45' },
	letraDpi: '#FF9A92',
	// Gris y no blanco, por lo mismo que la sección abierta del menú.
	globo: ['#3A3C45', '#FFFFFF'],
	menu: {
		niebla: '0, 0, 0',
		fondo: 'rgba(34, 35, 41, 0.54)',
		borde: '#30323A',
		sombra: '0px 0px 0px rgba(0, 0, 0, 0)',
		icono: '#AEB0BA',
		// Gris y no blanco: en una pantalla AMOLED el blanco encandila al lado del negro.
		abierta: '#3A3C45',
		iconoAbierta: '#FFFFFF',
		textoAbierta: '#FFFFFF',
		tiu: '#1C1D22',
		sobreTiu: '#FFFFFF',
	},
};

/** Fondo oscuro de verdad: las páginas del aula van en oscuro y la foto que falta, también. */
export const esOscuro = (modo: ModoColor) => modo === 'oscuro' || modo === 'negro';
/** Los íconos del teléfono (hora, batería, botones de Android) que se leen sobre cada tema. */
export const barrasDe = (modo: ModoColor) => (modo === 'claro' ? 'dark' : 'light');

/** El verde de lo que está bien, puesto directo sobre el fondo: en Carmesí no se lee y va en blanco. */
export const bienSobre = (C: Colores, modo: ModoColor) => (modo === 'rojo' ? C.texto : C.bien);
/** El check de lo que se acaba de copiar y lo que sube: verde en los cuatro temas, más claro sobre Carmesí. */
export const verdeCopiado = (C: Colores, modo: ModoColor) => (modo === 'rojo' ? '#7FEBC3' : C.bien);
/** Lo mismo con el ámbar: en Carmesí es el de las etiquetas, que van sobre blanco. */
export const ambarSobre = (C: Colores, modo: ModoColor) => (modo === 'rojo' ? '#FFD9A8' : C.ambar);
/** Y con el azul de lo que solo informa. */
export const infoSobre = (C: Colores, modo: ModoColor) => (modo === 'rojo' ? '#CFE4FF' : C.info);
/** Las rayas de los puntos que ya no se pueden ganar: el rojo que se lee en cada tema. */
export const rojoSobre = (modo: ModoColor) =>
	({ claro: '#C70812', rojo: '#FFFFFF', oscuro: '#FF9A92', negro: '#FF9A92' })[modo];
/** Lo que aporta cada nota lleva el color del curso; en Carmesí, rosado, para que la nota siga mandando. */
export const aporteSobre = (tono: string, modo: ModoColor) => (modo === 'rojo' ? '#FFC2D0' : tono);
/** El logo suelto va en rojo, salvo donde el rojo es el fondo o no hay color. */
export const colorDelLogo = (C: Colores, modo: ModoColor) =>
	modo === 'rojo' || modo === 'negro' ? '#FFFFFF' : C.rojo;

export const Modo = createContext<ModoColor>('claro');
/** Prepara lo mismo para los cuatro temas. */
export const enModos = <T>(crear: (C: Colores, modo: ModoColor) => T): Record<ModoColor, T> => ({
	claro: crear(claro, 'claro'),
	rojo: crear(rojo, 'rojo'),
	oscuro: crear(oscuro, 'oscuro'),
	negro: crear(negro, 'negro'),
});
const colores = enModos((C) => C);
/** El color con que empieza cada tema. */
export const fondoDe = (modo: ModoColor) => colores[modo].fondo;
/** Las páginas del aula están pensadas para fondo blanco: en Carmesí se leen con los colores de Claro. */
export const coloresDeLectura = (modo: ModoColor) =>
	modo === 'rojo' ? { ...claro, enlace: '#A30D29', boton: rojo.rojo } : colores[modo];

export function useColores() {
	const modo = useContext(Modo);
	return { modo, C: colores[modo] };
}
/** Colores (C) y estilos de la pantalla (s) según el tema elegido. */
export function useEstilos<T>(estilos: Record<ModoColor, T>) {
	const { modo, C } = useColores();
	return { modo, C, s: estilos[modo] };
}
