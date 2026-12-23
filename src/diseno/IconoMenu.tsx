import LottieView from 'lottie-react-native';
import { useContext, useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import trazos from '../../assets/menu/trazos.json';
import { ConAnimaciones } from './animacion';
import { enModos, useColores } from './tema';

const Dibujo = Animated.createAnimatedComponent(LottieView);
type Nombre = keyof typeof trazos;
type Contorno = (typeof trazos)['Inicio']['lleno'][number];
type Clave = [cuadro: number, valor: number[]];

const CUADROS = 40;
const fijo = (k: number | number[]) => ({ a: 0, k });
const frenando = { i: { x: 0.35, y: 1 }, o: { x: 0.4, y: 0 } };
const mueve = (claves: Clave[]) => ({
	a: 1,
	k: claves.map(([t, s]) => ({ t, s, ...frenando })),
});
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Un rectángulo que sube desde abajo, con el borde ondulado: la pintura que llena el ícono. */
const nivel = (y: number, onda: number) => ({
	c: true,
	v: [
		[-60, y],
		[128, y],
		[316, y],
		[316, 340],
		[-60, 340],
	],
	i: [
		[0, 0],
		[-70, -onda],
		[-70, onda],
		[0, 0],
		[0, 0],
	],
	o: [
		[70, onda],
		[70, onda],
		[0, 0],
		[0, 0],
		[0, 0],
	],
});

type Pieza = {
	linea: Contorno[];
	lleno: Contorno[];
	/** Entre qué cuadros se pinta. */
	pinta: [number, number];
	/** Sobre qué punto gira o crece. */
	eje?: [number, number];
	sube?: Clave[];
	gira?: Clave[];
	/** Se pinta creciendo desde su centro y no desde abajo. */
	crece?: boolean;
	/** El trazo con que empieza, si cambia de forma. */
	antes?: Contorno;
};

const { Inicio, Cursos, Académico, Servicios } = trazos;
const puerta = Inicio.lleno[0];
const PIEZAS: Record<Nombre, Pieza[]> = {
	// La casa salta, se llena y abre la puerta.
	Inicio: [
		{
			...Inicio,
			pinta: [0, 24],
			sube: [
				[0, [0, 0]],
				[12, [0, -20]],
				[26, [0, 0]],
			],
			antes: {
				...puerta,
				v: puerta.v.map(([x, y]) => (y >= 160 && y <= 164 ? [x, 223] : [x, y])),
			},
		},
	],
	// Primero un libro y después el otro, que se acomoda.
	Cursos: [
		{
			linea: Cursos.linea.slice(0, 5),
			lleno: Cursos.lleno.slice(0, 4),
			pinta: [10, 32],
			eje: [172, 224],
			gira: [
				[4, [0]],
				[16, [15]],
				[28, [-5]],
				[38, [0]],
			],
		},
		{ linea: Cursos.linea.slice(5), lleno: Cursos.lleno.slice(4), pinta: [0, 20] },
	],
	// El birrete se lanza y vuelve.
	Académico: [
		{
			...Académico,
			pinta: [2, 28],
			eje: [128, 128],
			sube: [
				[0, [0, 0]],
				[14, [0, -36]],
				[30, [0, 0]],
			],
			gira: [
				[0, [0]],
				[14, [-17]],
				[28, [6]],
				[38, [0]],
			],
		},
	],
	// Los cuadros se pintan uno tras otro.
	Servicios: [0, 1, 3, 2].map((n, turno) => ({
		linea: Servicios.linea.slice(n * 2, n * 2 + 2),
		lleno: [Servicios.lleno[n]],
		pinta: [turno * 6, turno * 6 + 18],
		eje: [n % 2 ? 176 : 80, n > 1 ? 176 : 80],
		crece: true,
	})),
};

function dibujo(nombre: Nombre, linea: string, pintura: string) {
	const capa = (pieza: Pieza, deLinea: boolean) => {
		const { pinta, eje = [0, 0], sube, gira, crece, antes } = pieza;
		const [desde, hasta] = pinta;
		const contornos = deLinea ? pieza.linea : pieza.lleno;
		const conMascara = !deLinea && !crece;
		return {
			ty: 4,
			ip: 0,
			op: CUADROS + 1,
			st: 0,
			ks: {
				a: fijo(eje),
				p: sube
					? mueve(sube.map(([t, [x, y]]) => [t, [eje[0] + x, eje[1] + y]]))
					: fijo(eje),
				r: gira ? mueve(gira) : fijo(0),
				s:
					crece && !deLinea
						? mueve([
								[desde, [0, 0]],
								[desde + 11, [116, 116]],
								[hasta, [100, 100]],
							])
						: fijo([100, 100]),
				// La línea se va cuando ya está pintada, para que no asome su color por el borde.
				o: deLinea
					? mueve([
							[hasta - 4, [100]],
							[hasta + 2, [0]],
						])
					: fijo(100),
			},
			...(conMascara && {
				hasMask: true,
				masksProperties: [
					{
						mode: 'a',
						inv: false,
						o: fijo(100),
						x: fijo(0),
						pt: {
							a: 1,
							k: [
								{ t: desde, s: [nivel(262, 22)], ...frenando },
								{ t: (desde + hasta) / 2, s: [nivel(120, -20)], ...frenando },
								{ t: hasta, s: [nivel(-30, 10)] },
							],
						},
					},
				],
			}),
			shapes: [
				{
					ty: 'gr',
					it: [
						...contornos.map((k) => ({
							ty: 'sh',
							ks:
								antes && !deLinea
									? {
											a: 1,
											k: [
												{ t: 14, s: [antes], ...frenando },
												{ t: 34, s: [k] },
											],
										}
									: { a: 0, k },
						})),
						{ ty: 'fl', c: fijo(rgb(deLinea ? linea : pintura)), o: fijo(100), r: 2 },
						{
							ty: 'tr',
							a: fijo([0, 0]),
							p: fijo([0, 0]),
							s: fijo([100, 100]),
							r: fijo(0),
							o: fijo(100),
						},
					],
				},
			],
		};
	};
	const piezas = PIEZAS[nombre];
	return {
		v: '5.7.0',
		fr: 60,
		ip: 0,
		op: CUADROS + 1,
		w: 256,
		h: 256,
		assets: [],
		layers: [...piezas.map((p) => capa(p, false)), ...piezas.map((p) => capa(p, true))],
	};
}

const DIBUJOS = enModos(
	({ menu }) =>
		Object.fromEntries(
			(Object.keys(trazos) as Nombre[]).map((n) => [
				n,
				dibujo(n, menu.icono, menu.iconoAbierta),
			])
		) as Record<Nombre, ReturnType<typeof dibujo>>
);

/** El ícono de una sección: al elegirla se mueve y se llena de color de a poco; al dejarla, se despinta. */
export function IconoMenu({ n, pintado, tam }: { n: Nombre; pintado: boolean; tam: number }) {
	const { modo } = useColores();
	const anima = useContext(ConAnimaciones);
	const [avance] = useState(() => new Animated.Value(pintado ? 1 : 0));
	useEffect(() => {
		const cambio = Animated.timing(avance, {
			toValue: pintado ? 1 : 0,
			duration: !anima ? 0 : pintado ? 720 : 240,
			easing: Easing.linear,
			useNativeDriver: false,
		});
		cambio.start();
		return () => cambio.stop();
	}, [pintado, anima, avance]);
	return (
		<Dibujo source={DIBUJOS[modo][n]} progress={avance} style={{ width: tam, height: tam }} />
	);
}
