import Storage from './almacen';
import { NativeModules, Platform } from 'react-native';
import { CLAVE_ICONO, ICONO_DEFECTO, normalizarIcono, type IdIcono } from './iconos';

type ModuloIconos = {
	obtenerIcono(): Promise<string>;
	programarIcono(id: IdIcono | null): Promise<void>;
};

const nativo: ModuloIconos | undefined =
	Platform.OS === 'android' ? (NativeModules.IconosApp as ModuloIconos | undefined) : undefined;

/** True cuando la app corre en su propio APK de Android con los alias nativos compilados. */
export const soportaCambioIcono = (): boolean => !!nativo;

/** El que se eligió y se pondrá al salir de la app. */
const CLAVE_PENDIENTE = 'icono_pendiente';

/** El último que se eligió, aunque el teléfono todavía muestre el anterior. */
export const leerIconoGuardado = (): IdIcono => {
	try {
		return normalizarIcono(
			Storage.getItemSync(CLAVE_PENDIENTE) ?? Storage.getItemSync(CLAVE_ICONO)
		);
	} catch {
		return ICONO_DEFECTO;
	}
};

/** Compara lo elegido con el ícono que muestra el teléfono. Si faltó cambiarlo, lo deja listo otra vez. */
export async function sincronizarIconoActual(): Promise<IdIcono> {
	if (!nativo) return leerIconoGuardado();
	try {
		const activo = normalizarIcono(await nativo.obtenerIcono());
		Storage.setItemSync(CLAVE_ICONO, activo);
		const elegido = leerIconoGuardado();
		if (elegido === activo) Storage.removeItemSync(CLAVE_PENDIENTE);
		else await nativo.programarIcono(elegido);
		return elegido;
	} catch {
		return leerIconoGuardado();
	}
}

/** Deja elegido el ícono: Android lo cambia cuando el alumno sale de la app, porque al hacerlo la cierra. */
export async function elegirIcono(id: IdIcono) {
	await nativo?.programarIcono(id);
	guardarIconoElegido(id);
}
export const guardarIconoElegido = (id: IdIcono) => Storage.setItemSync(CLAVE_PENDIENTE, id);

/** Sin sesión el ícono espera: al salir a buscar el código de Microsoft, el cambio cerraría la app a medio entrar. */
export async function prepararIcono(conSesion: boolean) {
	if (conSesion) await sincronizarIconoActual();
	else await nativo?.programarIcono(null).catch(() => {});
}
