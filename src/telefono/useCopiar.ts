import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { avisar } from '../diseno/Dialogos';

/** Copia un texto y dice cuál fue el último durante un par de segundos, para mostrar el check. */
export function useCopiar() {
	const [copiado, setCopiado] = useState<string | null>(null);
	const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
	useEffect(() => () => clearTimeout(reloj.current), []);
	const copiar = async (texto: string) => {
		try {
			await Clipboard.setStringAsync(texto);
			setCopiado(texto);
			clearTimeout(reloj.current);
			reloj.current = setTimeout(() => setCopiado(null), 2200);
		} catch {
			avisar('No se pudo copiar', 'Copia el texto manualmente.');
		}
	};
	return { copiado, copiar };
}
