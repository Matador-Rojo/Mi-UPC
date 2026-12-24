import { useEffect, useEffectEvent } from 'react';

const oyentes = new Set<() => void>();
/** Va una sola vez, en `Aplicacion.tsx`: avisa cada vez que se toca la pantalla, sin quitarle el toque a nadie. */
export const avisarToque = () => oyentes.forEach((oye) => oye());

/** Mientras `activo`, corre al tocar cualquier parte. Lo que no deba contar corta su `onTouchStart` con `stopPropagation`. */
export function useToqueFuera(activo: boolean, alTocar: () => void) {
	const oir = useEffectEvent(alTocar);
	useEffect(() => {
		if (!activo) return;
		const oye = () => oir();
		oyentes.add(oye);
		return () => void oyentes.delete(oye);
	}, [activo]);
}
