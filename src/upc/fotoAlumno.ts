import { useState } from 'react';
import Storage from '../telefono/almacen';

// Las claves son compatibles con la foto elegida en 1.0.1 y la oficial guardada por el PR de Rodrigo.
const claveElegida = (cuenta: string) => `foto:${cuenta.toUpperCase()}`;
const claveOficial = (cuenta: string) => `foto-upc:v1:${cuenta.toUpperCase()}`;
const leer = (cuenta: string) => ({
	cuenta,
	elegida: cuenta ? Storage.getItemSync(claveElegida(cuenta)) : null,
	oficial: cuenta ? Storage.getItemSync(claveOficial(cuenta)) : null,
});
export const tieneFoto = (cuenta: string) => {
	const { elegida, oficial } = leer(cuenta);
	return !!(elegida ?? oficial);
};

/** La foto del alumno: la que eligió o, si no, la aprobada por la UPC. Se queda guardada aunque cierre sesión. */
export function useFotoAlumno(cuenta: string) {
	const [fotos, setFotos] = useState(() => leer(cuenta));
	if (fotos.cuenta !== cuenta) setFotos(leer(cuenta));
	return {
		foto: fotos.elegida ?? fotos.oficial,
		elegida: fotos.elegida,
		elegir: (foto: string | null) => {
			if (foto) Storage.setItemSync(claveElegida(cuenta), foto);
			else Storage.removeItemSync(claveElegida(cuenta));
			setFotos(leer(cuenta));
		},
		/** `de` es la cuenta con que se bajó: puede llegar antes que sus datos. */
		guardarOficial: (de: string, foto: string) => {
			Storage.setItemSync(claveOficial(de), foto);
			setFotos(leer(cuenta));
		},
	};
}
