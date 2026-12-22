import { createContext, useContext } from 'react';
import { lugarDeColor } from '../upc/ciclo';
import { type NombreDibujo } from './Dibujo';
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
/** Los mismos colores para los íconos que no son de un curso. */
export const TONO = { indigo: 0, azul: 1, verde: 2, naranja: 3, rosa: 4 } as const;
export type NombreTono = keyof typeof TONO | 'rojo';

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
	circulo: string;
	pastilla: string;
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

function crearTono(hex: string, modo: ModoColor): Tono {
	const claro = mezcla(hex, '#FFFFFF', 0.45);
	/** En Carmesí y Negro la tarjeta es blanca y el color va en el ícono, la nota y la barra. */
	const blanca = {
		solido: '#FFFFFF',
		cifra: hex,
		via: '#E4E6F2',
		circulo: hex,
		pastilla: '#ECEEF7',
		acento: '#FFFFFF',
	};
	const llena = {
		sobre: '#FFFFFF',
		sobreSuave: '#FFFFFF',
		cifra: '#FFFFFF',
		via: 'rgba(255, 255, 255, 0.28)',
		circulo: 'rgba(255, 255, 255, 0.20)',
		pastilla: '#FFFFFF',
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

const tonos = enModos((C, modo) => ({
	cursos: CURSOS.map((hex) => crearTono(hex, modo)),
	rojo: {
		...crearTono('#E50A17', modo),
		cuadro: { claro: '#FCDEE0', rojo: '#FFFFFF', oscuro: '#550E1D', negro: '#26272D' }[modo],
		icono: { claro: '#E50A17', rojo: '#BE1030', oscuro: '#FFFFFF', negro: '#FF9A92' }[modo],
	},
}));

export function useTonos() {
	const { cursos, rojo } = tonos[useColores().modo];
	return (nombre: NombreTono) => (nombre === 'rojo' ? rojo : cursos[TONO[nombre]]);
}

/** Cursos del alumno, en el orden que reparte los colores. */
export const CursosConocidos = createContext<string[]>([]);
/** El color de cada curso, el mismo en Inicio, Horario, Cursos y Avisos. */
export function useTonoCurso() {
	const { cursos } = tonos[useColores().modo];
	const conocidos = useContext(CursosConocidos);
	return (curso: string) => cursos[lugarDeColor(curso, conocidos, cursos.length)];
}

const DIBUJOS: [RegExp, NombreDibujo][] = [
	[/f[ií]sic|qu[ií]mic|biolog|ciencia/i, 'atomo'],
	[/c[aá]lculo|matem[aá]t|[aá]lgebra|geometr|ecuacion|num[eé]ric/i, 'funcion'],
	[/estad[ií]st|probabil|econom|finan|contab|datos|marketing/i, 'barras'],
	[/proces|producci|operacion|industri|log[ií]stic|manufact|material/i, 'fabrica'],
	[/[eé]tic|derech|legal|ciudadan|constituc|justicia/i, 'balanza'],
];
/** El dibujo de un curso por su nombre; sin uno propio, se muestra su inicial. */
export const dibujoDe = (curso: string) => DIBUJOS.find(([r]) => r.test(curso))?.[1] ?? null;
