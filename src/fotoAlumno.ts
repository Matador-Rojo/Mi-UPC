import Storage from 'expo-sqlite/kv-store';

// Las claves son compatibles con la foto elegida en 1.0.1 y la oficial guardada por el PR de Rodrigo.
export const claveFotoElegida = (cuenta: string) => `foto:${cuenta.toUpperCase()}`;
const claveFotoOficial = (cuenta: string) => `foto-upc:v1:${cuenta.toUpperCase()}`;
export const fotoOficialGuardada = (cuenta: string) =>
	Storage.getItemSync(claveFotoOficial(cuenta));
export const guardarFotoOficial = (cuenta: string, foto: string) =>
	Storage.setItemSync(claveFotoOficial(cuenta), foto);
export const fotoDelAlumno = (cuenta: string) =>
	Storage.getItemSync(claveFotoElegida(cuenta)) ?? fotoOficialGuardada(cuenta);
