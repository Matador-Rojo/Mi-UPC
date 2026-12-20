import Storage from './almacen';
import type { Ciclo } from './ciclo';
import type { Alumno, ComprobacionTiu, Horario as DatosHorario, Programa } from './miupc';

export type Datos = {
	alumno: Alumno;
	comprobado: number;
	comprobacionTiu?: ComprobacionTiu;
	horario?: DatosHorario;
	horarioLeido?: number;
	historial?: Programa[];
	historialLeido?: number;
	ciclo?: Ciclo;
	/** Las últimas notas publicadas, la más nueva primero. */
	notasNuevas?: { titulo: string; texto: string }[];
};

const CLAVE = 'datos-v1';

export function guardados(): Datos | null {
	try {
		return JSON.parse(Storage.getItemSync(CLAVE) ?? 'null');
	} catch {
		return null;
	}
}

export function guardarDatos(datos: Datos) {
	Storage.setItemSync(CLAVE, JSON.stringify(datos));
}

export function borrarDatos() {
	Storage.removeItemSync(CLAVE);
}
