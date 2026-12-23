import { createContext, createElement, useContext, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import { conOtrosCursos, lugarDeColor } from '../upc/ciclo';
import { enModos, useColores, type ModoColor } from './tema';

/** Un color por curso, igual en toda la app. El rojo no está: queda para la marca y los exámenes. El último, gris, es para los desconocidos. */
const CURSOS = [
	'#4B4FE2',
	'#0B76C9',
	'#08805F',
	'#C24E0A',
	'#A92A8E',
	'#0A7787',
	'#7440CC',
	'#587010',
	'#8A5526',
	'#4A5578',
];
/** Los de los íconos que no son de un curso: diez que se distinguen entre sí. */
const ICONOS = {
	indigo: '#4B4FE2',
	azul: '#0B76C9',
	turquesa: '#0A7787',
	verde: '#08805F',
	oliva: '#587010',
	dorado: '#946C00',
	naranja: '#C24E0A',
	cereza: '#C4286A',
	rosa: '#A92A8E',
	violeta: '#7440CC',
} as const;
/** En Oscuro, los cálidos salen marrones si no parten de un tono más vivo. */
const VIVOS: Partial<Record<keyof typeof ICONOS, string>> = {
	dorado: '#D6A300',
	naranja: '#FF7A1A',
};
export type NombreTono = keyof typeof ICONOS | 'rojo';

const canales = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `parte` de 0 a 1 del primer color y el resto del segundo. */
const mezcla = (a: string, b: string, parte: number) => {
	const otro = canales(b);
	return `rgb(${canales(a)
		.map((x, i) => Math.round(x * parte + otro[i] * (1 - parte)))
		.join(', ')})`;
};
const alfa = (hex: string, a: number) => `rgba(${canales(hex).join(', ')}, ${a})`;

/** Todo lo que un color necesita para pintar tarjetas, filas e íconos en un tema. */
export type Tono = {
	/** Tarjeta entera del color, lo que se lee encima y su barra de avance. */
	solido: string;
	sobre: string;
	sobreSuave: string;
	cifra: string;
	via: string;
	/** Cuadro suave con su ícono. */
	cuadro: string;
	icono: string;
	/** Cuadro fuerte, para el ícono del curso dentro de una fila. */
	fuerte: string;
	sobreFuerte: string;
	/** Borde de los cuadros y de las filas; solo se nota en Negro. */
	borde: string;
	/** Fila del día teñida del color. */
	fila: string;
	filaTexto: string;
	filaSuave: string;
	/** Barras, aros y puntos sueltos sobre el fondo. */
	acento: string;
};
/** El de un curso lleva, además, fondos propios de cada tema. */
export type TonoCurso = Tono & {
	/** Tarjeta grande: la de Tus cursos, la próxima clase, la nota y el horario del día. */
	tarjeta: ViewStyle;
	/** Redondel del ícono dentro de esa tarjeta. */
	circulo: string;
	/** Fila de una clase en Tu día. */
	renglon: ViewStyle;
};

function crearTono(hex: string, modo: ModoColor): Tono {
	const claro = mezcla(hex, '#FFFFFF', 0.45);
	/** En Carmesí y Negro la tarjeta es blanca y el color va en el ícono, la nota y la barra. */
	const blanca = {
		solido: '#FFFFFF',
		cifra: hex,
		via: '#E4E6F2',
		acento: '#FFFFFF',
	};
	const llena = {
		sobre: '#FFFFFF',
		sobreSuave: '#FFFFFF',
		cifra: '#FFFFFF',
		via: 'rgba(255, 255, 255, 0.28)',
		sobreFuerte: '#FFFFFF',
		borde: 'transparent',
	};
	switch (modo) {
		case 'claro':
			return {
				...llena,
				solido: hex,
				cuadro: mezcla(hex, '#FFFFFF', 0.13),
				icono: hex,
				fuerte: hex,
				fila: alfa(hex, 0.14),
				filaTexto: '#14183A',
				filaSuave: '#4A5072',
				acento: hex,
			};
		case 'oscuro': {
			const solido = mezcla(hex, '#000000', 0.84);
			return {
				...llena,
				solido,
				cuadro: mezcla(hex, '#0B1020', 0.3),
				icono: claro,
				fuerte: solido,
				fila: alfa(hex, 0.34),
				filaTexto: '#F0F2FC',
				filaSuave: '#AEB6D6',
				acento: claro,
			};
		}
		case 'rojo':
			return {
				...blanca,
				sobre: '#14183A',
				sobreSuave: '#5A6080',
				cuadro: '#FFFFFF',
				icono: hex,
				fuerte: mezcla(hex, '#FFFFFF', 0.13),
				sobreFuerte: hex,
				borde: 'transparent',
				fila: '#FFFFFF',
				filaTexto: '#14183A',
				filaSuave: '#5A6080',
			};
		case 'negro':
			return {
				...blanca,
				sobre: '#101114',
				sobreSuave: '#5B5D66',
				cuadro: '#1C1D22',
				icono: claro,
				fuerte: '#1C1D22',
				sobreFuerte: claro,
				borde: '#30323A',
				fila: '#17181C',
				filaTexto: '#F6F6F8',
				filaSuave: '#AEB0BA',
			};
	}
}

/** Degradado de su color en Claro, pastel en Carmesí, hacia el morado en Oscuro y gris con toques de color en Negro. */
function crearTonoCurso(hex: string, modo: ModoColor): TonoCurso {
	const base = crearTono(hex, modo);
	switch (modo) {
		case 'claro':
			return {
				...base,
				tarjeta: {
					backgroundColor: hex,
					backgroundImage: `linear-gradient(125deg, ${mezcla(hex, '#0B0B3A', 0.7)}, ${hex} 62%, ${mezcla(hex, '#FFFFFF', 0.9)})`,
				},
				circulo: 'rgba(255, 255, 255, 0.20)',
				renglon: { backgroundColor: base.fila },
			};
		case 'oscuro': {
			const solido = mezcla(hex, '#120C34', 0.68);
			return {
				...base,
				solido,
				sobreSuave: '#E4DDF7',
				tarjeta: {
					backgroundColor: solido,
					backgroundImage: `linear-gradient(120deg, ${solido}, ${mezcla(hex, '#35297A', 0.24)} 64%, #4A2A7C)`,
				},
				circulo: 'rgba(255, 255, 255, 0.20)',
				renglon: {
					backgroundColor: mezcla(hex, '#120C34', 0.5),
					backgroundImage: `linear-gradient(120deg, ${mezcla(hex, '#120C34', 0.5)}, ${mezcla(hex, '#35297A', 0.2)} 70%, #3D2670)`,
				},
				filaTexto: '#FFFFFF',
				filaSuave: '#D9D3F0',
			};
		}
		case 'rojo': {
			const pastel = mezcla(hex, '#FFFFFF', 0.2);
			return {
				...base,
				solido: pastel,
				sobreSuave: '#3F4566',
				cifra: mezcla(hex, '#000000', 0.86),
				via: mezcla(hex, '#FFFFFF', 0.36),
				tarjeta: { backgroundColor: pastel },
				circulo: hex,
				fuerte: hex,
				sobreFuerte: '#FFFFFF',
				renglon: { backgroundColor: pastel },
				filaSuave: '#3F4566',
			};
		}
		case 'negro': {
			const fuerte = mezcla(hex, '#15161A', 0.42);
			const gris: ViewStyle = {
				backgroundColor: '#1C1D22',
				backgroundImage: 'linear-gradient(145deg, #15161A, #1C1D22 55%, #292B33)',
				borderWidth: 1,
				borderColor: '#30323A',
			};
			return {
				...base,
				// En la semana los bloques son chicos: en gris se perdían sobre el negro.
				solido: fuerte,
				sobre: '#FFFFFF',
				sobreSuave: '#AEB0BA',
				cifra: base.icono,
				via: '#3A3D47',
				tarjeta: gris,
				circulo: fuerte,
				fuerte,
				borde: 'transparent',
				renglon: gris,
			};
		}
	}
}

const tonos = enModos((C, modo) => ({
	// En Carmesí, más oscuro que el fondo hasta el borde: con el panel de las otras tarjetas se perdía.
	aula:
		modo === 'rojo'
			? {
					backgroundColor: '#7C0824',
					backgroundImage: 'linear-gradient(145deg, #5A0518, #7C0824 60%, #8C0A2A)',
				}
			: crearTonoCurso('#E50A17', modo).tarjeta,
	cursos: CURSOS.map((hex) => crearTonoCurso(hex, modo)),
	iconos: Object.fromEntries(
		Object.entries(ICONOS).map(([nombre, base]) => {
			const hex = (modo === 'oscuro' && VIVOS[nombre as keyof typeof ICONOS]) || base;
			const tono = crearTono(hex, modo);
			return [
				nombre,
				modo === 'oscuro' ? { ...tono, cuadro: mezcla(hex, '#0B1020', 0.6) } : tono,
			];
		})
	) as Record<keyof typeof ICONOS, Tono>,
	rojo: {
		...crearTono('#E50A17', modo),
		cuadro: { claro: '#FCDEE0', rojo: '#FFFFFF', oscuro: '#550E1D', negro: '#26272D' }[modo],
		icono: { claro: '#E50A17', rojo: '#BE1030', oscuro: '#FFFFFF', negro: '#FF9A92' }[modo],
	},
}));

/** Fondo de la tarjeta del aula virtual: el rojo de la UPC, o vino y gris donde no se leería. Encima va blanco. */
export const useTarjetaAula = () => tonos[useColores().modo].aula;

export function useTonos() {
	const { iconos, rojo } = tonos[useColores().modo];
	return (nombre: NombreTono) => (nombre === 'rojo' ? rojo : iconos[nombre]);
}

/** Cursos del alumno, en el orden que reparte los colores. */
export const CursosConocidos = createContext<string[]>([]);
/** Da color propio también a los cursos que no son de este ciclo. */
export function ColoresPara({ cursos, children }: { cursos: string[]; children: ReactNode }) {
	const conocidos = useContext(CursosConocidos);
	return createElement(
		CursosConocidos,
		{ value: conOtrosCursos(conocidos, cursos, CURSOS.length) },
		children
	);
}
/** El color de cada curso, el mismo en Inicio, Horario, Cursos y Avisos. */
export function useTonoCurso() {
	const { cursos } = tonos[useColores().modo];
	const conocidos = useContext(CursosConocidos);
	return (curso: string) => cursos[lugarDeColor(curso, conocidos, cursos.length)];
}
