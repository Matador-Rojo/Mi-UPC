// Lo genera scripts/planos.py con datos de OpenStreetMap: no lo edites a mano.
import { type ImageSourcePropType } from 'react-native';

export type Plano = {
	alto: number;
	/** Grados que gira la flecha del norte. */
	norte: number;
	zona: ImageSourcePropType;
	caminos: ImageSourcePropType;
	edificios: ImageSourcePropType;
	pabellones: { letra: string; x: number; y: number; silueta: ImageSourcePropType }[];
};
export const ANCHO_PLANO = 330;
export const PLANOS: Record<string, Plano> = {
	Monterrico: {
		alto: 224,
		norte: 37,
		zona: require('../../../assets/planos/monterrico-zona.png'),
		caminos: require('../../../assets/planos/monterrico-caminos.png'),
		edificios: require('../../../assets/planos/monterrico-edificios.png'),
		pabellones: [
			{
				letra: 'A',
				x: 128.0,
				y: 164.5,
				silueta: require('../../../assets/planos/monterrico-a.png'),
			},
			{
				letra: 'B',
				x: 136.5,
				y: 46.0,
				silueta: require('../../../assets/planos/monterrico-b.png'),
			},
			{
				letra: 'C',
				x: 73.0,
				y: 45.0,
				silueta: require('../../../assets/planos/monterrico-c.png'),
			},
			{
				letra: 'D',
				x: 38.0,
				y: 58.0,
				silueta: require('../../../assets/planos/monterrico-d.png'),
			},
			{
				letra: 'E',
				x: 177.0,
				y: 177.5,
				silueta: require('../../../assets/planos/monterrico-e.png'),
			},
			{
				letra: 'F',
				x: 231.5,
				y: 187.5,
				silueta: require('../../../assets/planos/monterrico-f.png'),
			},
			{
				letra: 'G',
				x: 265.0,
				y: 152.5,
				silueta: require('../../../assets/planos/monterrico-g.png'),
			},
			{
				letra: 'H',
				x: 281.0,
				y: 94.0,
				silueta: require('../../../assets/planos/monterrico-h.png'),
			},
			{
				letra: 'I',
				x: 40.5,
				y: 159.0,
				silueta: require('../../../assets/planos/monterrico-i.png'),
			},
			{
				letra: 'J',
				x: 105.0,
				y: 34.0,
				silueta: require('../../../assets/planos/monterrico-j.png'),
			},
			{
				letra: 'K',
				x: 25.5,
				y: 110.5,
				silueta: require('../../../assets/planos/monterrico-k.png'),
			},
			{
				letra: 'L',
				x: 290.5,
				y: 32.5,
				silueta: require('../../../assets/planos/monterrico-l.png'),
			},
		],
	},
	Villa: {
		alto: 232,
		norte: -45,
		zona: require('../../../assets/planos/villa-zona.png'),
		caminos: require('../../../assets/planos/villa-caminos.png'),
		edificios: require('../../../assets/planos/villa-edificios.png'),
		pabellones: [],
	},
	'San Miguel': {
		alto: 247,
		norte: 65,
		zona: require('../../../assets/planos/san-miguel-zona.png'),
		caminos: require('../../../assets/planos/san-miguel-caminos.png'),
		edificios: require('../../../assets/planos/san-miguel-edificios.png'),
		pabellones: [
			{
				letra: 'A',
				x: 133.5,
				y: 204.5,
				silueta: require('../../../assets/planos/san-miguel-a.png'),
			},
			{
				letra: 'B',
				x: 91.0,
				y: 64.5,
				silueta: require('../../../assets/planos/san-miguel-b.png'),
			},
			{
				letra: 'C',
				x: 196.5,
				y: 152.5,
				silueta: require('../../../assets/planos/san-miguel-c.png'),
			},
			{
				letra: 'D',
				x: 288.5,
				y: 190.5,
				silueta: require('../../../assets/planos/san-miguel-d.png'),
			},
		],
	},
	'San Isidro': {
		alto: 138,
		norte: 63,
		zona: require('../../../assets/planos/san-isidro-zona.png'),
		caminos: require('../../../assets/planos/san-isidro-caminos.png'),
		edificios: require('../../../assets/planos/san-isidro-edificios.png'),
		pabellones: [],
	},
};
