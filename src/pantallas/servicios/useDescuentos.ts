import { useCallback, useEffect, useState } from 'react';
import Storage from '../../telefono/almacen';
import { leerDescuentos, vigentes, type Descuento } from '../../upc/descuentos';
import { aIso, leerPagina } from '../../upc/miupc';

const CLAVE = 'descuentos-tiu';
const DIA = 24 * 3600_000;

/** Los de la última lectura, sin los que ya vencieron. */
export function descuentosGuardados() {
	let guardado: { leido: number; todos: Descuento[] } | null = null;
	try {
		guardado = JSON.parse(Storage.getItemSync(CLAVE) ?? 'null');
	} catch {
		// Se leen de nuevo.
	}
	return {
		leido: guardado?.leido ?? 0,
		vigentes: vigentes(guardado?.todos ?? [], aIso(new Date())),
	};
}

/** Muestra los guardados y, una vez al día, los vuelve a leer del blog de la UPC. */
export function useDescuentos() {
	const [descuentos, setDescuentos] = useState(() => descuentosGuardados().vigentes);
	const [leyendo, setLeyendo] = useState(() => Date.now() - descuentosGuardados().leido > DIA);
	const [error, setError] = useState(false);
	useEffect(() => {
		if (!leyendo) return;
		let vigente = true;
		leerDescuentos(leerPagina)
			.then(({ todos, completo }) => {
				// Si faltó alguna página, se muestra lo que hay, pero se intenta otra vez al volver a entrar.
				Storage.setItemSync(
					CLAVE,
					JSON.stringify({ leido: completo ? Date.now() : 0, todos })
				);
				if (vigente) setDescuentos(vigentes(todos, aIso(new Date())));
			})
			.catch(() => vigente && setError(true))
			.finally(() => vigente && setLeyendo(false));
		return () => void (vigente = false);
	}, [leyendo]);
	const reintentar = useCallback(() => {
		setError(false);
		setLeyendo(true);
	}, []);
	return { descuentos, leyendo, error, reintentar };
}
