import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import appJson from '../app.json';
import { type VersionLocal } from './actualizador';

type ModuloNativo = {
  versionInstalada(): Promise<{ version: string; versionCode: number }>;
  puedeInstalar(): Promise<boolean>;
  abrirPermisoInstalar(): Promise<boolean>;
  limpiarCache(): Promise<boolean>;
  descargarEInstalar(urlApk: string, sha256: string): Promise<boolean>;
};

const nativo: ModuloNativo | undefined =
  Platform.OS === 'android' ? (NativeModules.ActualizadorApk as ModuloNativo | undefined) : undefined;

const VERSION_RESPALDO: { version: string; versionCode: number } = {
  version: appJson.expo.version,
  versionCode: appJson.expo.android.versionCode,
};

/** True cuando la app corre en su propio APK de Android (no en Expo Go ni iOS). */
export const soportaInstalacionApk = (): boolean => !!nativo;

/** Devuelve la versión real instalada en Android o, como respaldo, la de app.json. */
export async function versionActual(): Promise<{ version: string; versionCode: number }> {
  if (!nativo) return VERSION_RESPALDO;
  try {
    return await nativo.versionInstalada();
  } catch {
    return VERSION_RESPALDO;
  }
}

export async function limpiarCacheApk(): Promise<void> {
  if (!nativo) return;
  try {
    await nativo.limpiarCache();
  } catch {
    // Limpieza silenciosa: nunca interrumpe la app.
  }
}

export async function puedeInstalarApk(): Promise<boolean> {
  if (!nativo) return false;
  return nativo.puedeInstalar();
}

export async function abrirPermisoInstalar(): Promise<void> {
  if (!nativo) return;
  await nativo.abrirPermisoInstalar();
}

/** Descarga el APK, verifica su SHA-256 en nativo y abre el instalador de Android. */
export async function descargarEInstalarApk(
  urlApk: string,
  sha256: string,
  onProgreso?: (porcentaje: number) => void,
): Promise<void> {
  if (!nativo) {
    throw new Error('La instalación automática solo funciona en el APK propio de Android.');
  }
  const emisor = new NativeEventEmitter(NativeModules.ActualizadorApk);
  const sub = onProgreso
    ? emisor.addListener('actualizacionProgreso', (pct: unknown) => {
        if (typeof pct === 'number') onProgreso(pct);
      })
    : null;
  try {
    await nativo.descargarEInstalar(urlApk, sha256);
  } finally {
    sub?.remove();
  }
}
