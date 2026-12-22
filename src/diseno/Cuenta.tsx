import { useContext, useEffect, useRef, useState, type ComponentProps } from 'react';
import { ConAnimaciones, suave } from './animacion';
import { T } from './Texto';

const DURA = 820;

/** Una nota que cuenta hasta su valor. Sin `desdeCero` solo cuenta si cambia mientras la ves. */
export function Cuenta({
	valor,
	desdeCero,
	espera = 0,
	...texto
}: Omit<ComponentProps<typeof T>, 'children'> & {
	valor: number;
	desdeCero?: boolean;
	espera?: number;
}) {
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
	return (
		<T {...texto} accessibilityLabel={valor.toFixed(1)}>
			{visto.toFixed(1)}
		</T>
	);
}
