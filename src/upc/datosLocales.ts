import Storage from '../telefono/almacen';
import type { NotaNueva } from './bandeja';
import type { Ciclo } from './ciclo';
import type { Entrega } from './entregas';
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
	notasNuevas?: NotaNueva[];
};

const CLAVE = 'datos-v1';
const CLAVE_VISTOS = 'avisos-vistos';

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
	Storage.removeItemSync(CLAVE_VISTOS);
}

function lista<T>(clave: string, sacar: (x: any) => unknown): T[] {
	try {
		const x = sacar(JSON.parse(Storage.getItemSync(clave) ?? 'null'));
		return Array.isArray(x) ? x : [];
	} catch {
		return [];
	}
}
/** Las últimas entregas leídas del aula virtual. */
export const entregasGuardadas = (codUsuario: string) =>
	lista<Entrega>(`cursos:${codUsuario}:entregas`, (x) => x?.datos);
/** Avisos de la campana que el alumno ya vio. */
export const avisosVistos = () => lista<string>(CLAVE_VISTOS, (x) => x);
export const guardarVistos = (ids: string[]) =>
	Storage.setItemSync(CLAVE_VISTOS, JSON.stringify(ids));
