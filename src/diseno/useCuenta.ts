import { useContext, useEffect, useRef, useState } from 'react';
import { ConAnimaciones, suave } from './animacion';

const DURA = 820;

/** Un número que sube hasta su valor. Sin `desdeCero` solo se mueve si cambia mientras lo ves. */
export function useCuenta(valor: number, desdeCero?: boolean, espera = 0) {
	const anima = useContext(ConAnimaciones);
	const [visto, setVisto] = useState(desdeCero && anima ? 0 : valor);
	const ultimo = useRef(visto);
	useEffect(() => {
		const de = ultimo.current;
		if (de === valor) return;
		const empieza = performance.now() + espera;
		let cuadro = requestAnimationFrame(function paso() {
			const parte = anima
				? Math.min(1, Math.max(0, (performance.now() - empieza) / DURA))
				: 1;
			ultimo.current = de + (valor - de) * suave(parte);
			setVisto(ultimo.current);
			if (parte < 1) cuadro = requestAnimationFrame(paso);
		});
		return () => cancelAnimationFrame(cuadro);
	}, [valor, anima, espera]);
	return visto;
}
