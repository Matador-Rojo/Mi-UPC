// Piezas para armar un dibujo de Lottie, que ya viene en la app: así las figuras salen lisas y nítidas en cualquier pantalla.
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const fijo = (k: number | number[]) => ({ a: 0, k });
const sitio = { a: fijo([0, 0]), p: fijo([0, 0]), s: fijo([100, 100]), r: fijo(0), o: fijo(100) };

/** Puntos de una figura, con cuánto tira cada uno hacia el anterior (`i`) y el siguiente (`o`). */
export type Trazo = { c: boolean; v: number[][]; i: number[][]; o: number[][] };
export const figura = (k: Trazo) => ({ ty: 'sh', ks: { a: 0, k } });
export const linea = (color: string, ancho: number) => ({
	ty: 'st',
	c: fijo(rgb(color)),
	o: fijo(100),
	w: fijo(ancho),
	lc: 2,
	lj: 2,
});
export const relleno = (color: string, fuerza = 100) => ({
	ty: 'fl',
	c: fijo(rgb(color)),
	o: fijo(fuerza),
	r: 1,
});
export const grupo = (...it: object[]) => ({ ty: 'gr', it: [...it, { ty: 'tr', ...sitio }] });

/** Un dibujo quieto. Lo primero de la lista queda encima de lo demás. */
export const dibujoQuieto = (w: number, h: number, shapes: object[]) => ({
	v: '5.7.0',
	fr: 30,
	ip: 0,
	op: 1,
	w,
	h,
	assets: [],
	layers: [{ ty: 4, ip: 0, op: 1, st: 0, ks: sitio, shapes }],
});
