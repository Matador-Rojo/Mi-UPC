// Busca versiones nuevas con la app cerrada. Android decide cuándo la deja correr: el intervalo es un mínimo.
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { AppState } from 'react-native';
import { consultarActualizacion, enBreve } from './actualizador';
import Storage, { prepararAlmacen } from './almacen';
import { avisarVersion } from './avisosTelefono';
import { versionActual } from './instalador';
import { registrar } from './registro';

const TAREA = 'version-nueva';
const CLAVE = 'avisar-version';
const CLAVE_AVISADA = 'actualizacion:avisada';
const MINUTOS = 60;

export async function revisarVersion() {
	await prepararAlmacen();
	// Con la app a la vista, el aviso sale dentro.
	if (!avisaVersion() || AppState.currentState === 'active') return;
	const nueva = await consultarActualizacion(await versionActual());
	if (!nueva || Storage.getItemSync(CLAVE_AVISADA) === nueva.etiqueta) return;
	if (await avisarVersion(nueva.version, enBreve(nueva)))
		Storage.setItemSync(CLAVE_AVISADA, nueva.etiqueta);
}

// Android abre la app sin pantallas para correrla: tiene que quedar definida al cargar el código.
TaskManager.defineTask(TAREA, async () => {
	try {
		await revisarVersion();
		return BackgroundTask.BackgroundTaskResult.Success;
	} catch (x) {
		registrar('Versiones', `No se pudo buscar con la app cerrada: ${(x as Error).message}`);
		return BackgroundTask.BackgroundTaskResult.Failed;
	}
});

const registrarTarea = () => BackgroundTask.registerTaskAsync(TAREA, { minimumInterval: MINUTOS });
const quitarTarea = async () => {
	if (await TaskManager.isTaskRegisteredAsync(TAREA))
		await BackgroundTask.unregisterTaskAsync(TAREA);
};

export const avisaVersion = () => Storage.getItemSync(CLAVE) === 'si';
export async function guardarAvisaVersion(si: boolean) {
	Storage.setItemSync(CLAVE, si ? 'si' : 'no');
	await (si ? registrarTarea() : quitarTarea());
}
/** Hasta la 1.2.2 se buscaba cada 6 horas. Android conserva la espera anterior: hay que quitarla y ponerla de nuevo. */
export async function alDiaConElIntervalo() {
	if (!avisaVersion()) return;
	const puesta = await TaskManager.getTaskOptionsAsync<{ minimumInterval?: number }>(TAREA);
	if (puesta?.minimumInterval === MINUTOS) return;
	await quitarTarea();
	await registrarTarea();
}
