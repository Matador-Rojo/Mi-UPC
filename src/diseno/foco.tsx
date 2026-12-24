import { createContext, useEffect, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { View, type ScrollView, type StyleProp, type ViewStyle } from 'react-native';

/** Lo que un tutorial deja abierto dentro de un curso; `null` si no hay ninguno en marcha. */
export const Guiado = createContext<'notas' | 'simulador' | 'asistencia' | null>(null);

export type Rect = { x: number; y: number; ancho: number; alto: number };
type Vista = ComponentRef<typeof View>;
/** Lo que un tutorial puede señalar, por su nombre. Varias vistas con el mismo nombre se señalan juntas. */
const blancos = new Map<string, Set<Vista>>();
const listas = new Set<RefObject<ComponentRef<typeof ScrollView> | null>>();

/** Para `ref`: deja que un tutorial señale esta vista. */
export const useBlanco = (nombre: string) => (vista: Vista | null) => {
	if (!vista) return;
	const suyas = blancos.get(nombre) ?? new Set<Vista>();
	blancos.set(nombre, suyas.add(vista));
	return () => void suyas.delete(vista);
};

export function Blanco({
	n,
	style,
	children,
}: {
	n: string;
	style?: StyleProp<ViewStyle>;
	children: ReactNode;
}) {
	return (
		<View ref={useBlanco(n)} collapsable={false} style={style}>
			{children}
		</View>
	);
}

/** Dónde está en la pantalla lo que se llama así, o `null` si no se ve. */
export function medir(nombre: string, listo: (r: Rect | null) => void) {
	const vistas = [...(blancos.get(nombre) ?? [])];
	if (!vistas.length) return listo(null);
	const medidas: Rect[] = [];
	vistas.forEach((v) =>
		v.measureInWindow((x, y, ancho, alto) => {
			medidas.push({ x, y, ancho, alto });
			if (medidas.length === vistas.length) listo(unir(medidas));
		})
	);
}
function unir(todas: Rect[]): Rect | null {
	const r = todas.filter((m) => m.ancho > 0 && m.alto > 0);
	if (!r.length) return null;
	const x = Math.min(...r.map((m) => m.x)),
		y = Math.min(...r.map((m) => m.y));
	return {
		x,
		y,
		ancho: Math.max(...r.map((m) => m.x + m.ancho)) - x,
		alto: Math.max(...r.map((m) => m.y + m.alto)) - y,
	};
}

/** La pantalla que se desliza: un tutorial la mueve para mostrar lo que señala. */
export function useDesplazable(lista: RefObject<ComponentRef<typeof ScrollView> | null>) {
	useEffect(() => {
		listas.add(lista);
		return () => void listas.delete(lista);
	}, [lista]);
}
/** Desliza hasta dejar eso arriba, con `margen` de aire. */
export function llevarA(nombre: string, margen: number, animated: boolean) {
	const lista = [...listas].at(-1)?.current;
	const dentro = lista?.getInnerViewRef();
	if (!lista || !dentro) return;
	for (const v of blancos.get(nombre) ?? [])
		return v.measureLayout(
			dentro,
			(_x, y) => lista.scrollTo({ y: Math.max(0, y - margen), animated }),
			() => {}
		);
}
