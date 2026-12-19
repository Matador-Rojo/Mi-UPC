import Storage from 'expo-sqlite/kv-store';
import { NativeModules, Platform } from 'react-native';
import { CLAVE_ICONO, ICONO_DEFECTO, normalizarIcono, type IdIcono } from './iconos';

type ModuloIconos = {
	obtenerIcono(): Promise<string>;
	cambiarIcono(id: IdIcono): Promise<string>;
};

const nativo: ModuloIconos | undefined =
	Platform.OS === 'android' ? (NativeModules.IconosApp as ModuloIconos | undefined) : undefined;

/** True cuando la app corre en su propio APK de Android con los alias nativos compilados. */
export const soportaCambioIcono = (): boolean => !!nativo;

/** Lee el ícono guardado localmente (o el predeterminado). */
export const leerIconoGuardado = (): IdIcono => {
	try {
		return normalizarIcono(Storage.getItemSync(CLAVE_ICONO));
	} catch {
		return ICONO_DEFECTO;
	}
};

/** Consulta al sistema operativo qué alias está activo y lo sincroniza en almacenamiento local. */
export async function sincronizarIconoActual(): Promise<IdIcono> {
	if (!nativo) return leerIconoGuardado();
	try {
		const activo = normalizarIcono(await nativo.obtenerIcono());
		Storage.setItemSync(CLAVE_ICONO, activo);
		return activo;
	} catch {
		return leerIconoGuardado();
	}
}

/** Cambia el ícono del aplicativo en Android y guarda la preferencia localmente. */
export async function aplicarIconoApp(id: IdIcono): Promise<IdIcono> {
	if (!nativo) {
		throw new Error('El cambio de ícono solo está disponible en el APK instalado de Android.');
	}
	const aplicado = normalizarIcono(await nativo.cambiarIcono(id));
	Storage.setItemSync(CLAVE_ICONO, aplicado);
	return aplicado;
}
