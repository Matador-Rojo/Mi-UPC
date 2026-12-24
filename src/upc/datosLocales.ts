import Storage from '../telefono/almacen';
import type { NotaNueva } from './bandeja';
import type { Companero } from './companeros';
import { conExamenes, type Ciclo, type CursoCiclo } from './ciclo';
import type { Entrega } from './entregas';
import type { Alumno, Clase, ComprobacionTiu, Horario as DatosHorario, Programa } from './miupc';

export type Datos = {
	alumno: Alumno;
	comprobado: number;
	comprobacionTiu?: ComprobacionTiu;
	horario?: DatosHorario;
	horarioLeido?: number;
	historial?: Programa[];
	historialLeido?: number;
	ciclo?: Ciclo;
	/** El nivel de inglés más reciente: lo publica WeTalk, no Mi UPC. */
	ingles?: CursoCiclo;
	/** Del calendario del aula virtual. */
	clasesIngles?: Clase[];
	/** Las últimas notas publicadas, la más nueva primero. */
	notasNuevas?: NotaNueva[];
};

const CLAVE = 'datos-v1';
const CLAVE_VISTOS = 'avisos-vistos';
const CLAVE_BORRADOS = 'avisos-borrados';

export function guardados(): Datos | null {
	try {
		return JSON.parse(Storage.getItemSync(CLAVE) ?? 'null');
	} catch {
		return null;
	}
}

/** Todo lo que tiene día y hora: clases, exámenes e inglés. */
export const horarioCompleto = ({ horario, ciclo, clasesIngles = [] }: Datos) =>
	conExamenes(horario, [...(ciclo?.examenes ?? []), ...clasesIngles]);

export function guardarDatos(datos: Datos) {
	Storage.setItemSync(CLAVE, JSON.stringify(datos));
}

export function borrarDatos() {
	Storage.removeItemSync(CLAVE);
	Storage.removeItemSync(CLAVE_VISTOS);
	Storage.removeItemSync(CLAVE_BORRADOS);
}

function lista<T>(clave: string, sacar: (x: any) => unknown): T[] {
	try {
		const x = sacar(JSON.parse(Storage.getItemSync(clave) ?? 'null'));
		return Array.isArray(x) ? x : [];
	} catch {
		return [];
	}
}
const DIA = 24 * 3600_000;
/** Empieza con `cursos:` para que `borrarCursos` la quite al cerrar sesión. */
const raizCompaneros = (codUsuario: string) => `cursos:${codUsuario}:companeros:`;
type ListaGuardada = { leido: number; todos: Companero[] };
/** Los compañeros de un curso que ya se leyeron, para verlos al instante y sin internet. */
export function companerosGuardados(codUsuario: string, curso: string): ListaGuardada | null {
	try {
		const x = JSON.parse(Storage.getItemSync(raizCompaneros(codUsuario) + curso) ?? 'null');
		return Array.isArray(x?.todos) ? x : null;
	} catch {
		return null;
	}
}
/** Una lista vacía no reemplaza a la que ya había. */
export function guardarCompaneros(codUsuario: string, curso: string, todos: Companero[]) {
	if (!todos.length && companerosGuardados(codUsuario, curso)?.todos.length) return;
	Storage.setItemSync(
		raizCompaneros(codUsuario) + curso,
		JSON.stringify({ leido: Date.now(), todos })
	);
}
export const leidosHoy = (codUsuario: string, curso: string) =>
	Date.now() - (companerosGuardados(codUsuario, curso)?.leido ?? 0) < DIA;
/** Los de ciclos pasados: se renuevan cada día, así que un mes sin leerse es que ya no es tu curso. */
export function olvidarCompanerosViejos(codUsuario: string) {
	const raiz = raizCompaneros(codUsuario);
	for (const clave of Storage.getAllKeysSync()) {
		if (!clave.startsWith(raiz)) continue;
		const lista = companerosGuardados(codUsuario, clave.slice(raiz.length));
		if (!lista || Date.now() - lista.leido > 30 * DIA) Storage.removeItemSync(clave);
	}
}
/** Las últimas entregas leídas del aula virtual. */
export const entregasGuardadas = (codUsuario: string) =>
	lista<Entrega>(`cursos:${codUsuario}:entregas`, (x) => x?.datos);
// Se guardan aunque el aviso ya no esté: si una lectura falla y luego vuelve, no reaparece.
const recordar = (clave: string, ids: string[]) =>
	Storage.setItemSync(clave, JSON.stringify([...new Set(ids)].slice(-400)));
/** Avisos de la campana que el alumno ya abrió. */
export const avisosVistos = () => lista<string>(CLAVE_VISTOS, (x) => x);
export const marcarVisto = (id: string) => recordar(CLAVE_VISTOS, [...avisosVistos(), id]);
/** Avisos de la campana que el alumno borró. */
export const avisosBorrados = () => lista<string>(CLAVE_BORRADOS, (x) => x);
export const borrarAvisos = (ids: string[]) =>
	recordar(CLAVE_BORRADOS, [...avisosBorrados(), ...ids]);
export const devolverAvisos = (ids: string[]) =>
	recordar(
		CLAVE_BORRADOS,
		avisosBorrados().filter((id) => !ids.includes(id))
	);
