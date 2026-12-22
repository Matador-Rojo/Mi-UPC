import { useState } from 'react';
import Storage from '../telefono/almacen';
import { type Alumno } from '../upc/miupc';
import { Aula } from './Aula';

/** Lo guardado del aula son nombres y direcciones, nunca los archivos. */
const raiz = (codUsuario: string) => `cursos:${codUsuario}`;
export function borrarCursos(codUsuario: string) {
	for (const clave of Storage.getAllKeysSync())
		if (clave.startsWith(raiz(codUsuario))) Storage.removeItemSync(clave);
}

type Guardado<T> = { leido: number; datos: T };
type PropsLectura<T> = {
	alumno: Alumno;
	/** Distingue lo guardado de cada curso. */
	de: string;
	guion: string;
	convertir: (datos: any) => T;
	enSilencio?: boolean;
	/** Para datos de otras personas: se leen cada vez y no quedan en el teléfono. */
	sinGuardar?: boolean;
};

/** Lo último guardado del aula virtual. Se actualiza al entrar si tiene más de 15 minutos. `lector` va dibujado en la pantalla. */
export function useLectura<T>({
	alumno,
	de,
	guion,
	convertir,
	enSilencio,
	sinGuardar,
}: PropsLectura<T>) {
	const clave = `${raiz(alumno.codUsuario)}:${de}`;
	const [guardado, setGuardado] = useState<Guardado<T> | null>(() => {
		try {
			return JSON.parse(Storage.getItemSync(clave) ?? 'null');
		} catch {
			return null;
		}
	});
	const [leyendo, setLeyendo] = useState(
		() => !guardado || Date.now() - guardado.leido > 15 * 60_000
	);
	const [error, setError] = useState<string | null>(null);
	const leer = () => {
		setError(null);
		setLeyendo(true);
	};
	const lector = leyendo && (
		<Aula
			alumno={alumno}
			guion={guion}
			enSilencio={enSilencio}
			onDatos={(x) => {
				try {
					const nuevo = { leido: Date.now(), datos: convertir(x) };
					if (!sinGuardar) Storage.setItemSync(clave, JSON.stringify(nuevo));
					setGuardado(nuevo);
				} catch {
					setError('No se pudo actualizar el contenido del aula virtual.');
				}
				setLeyendo(false);
			}}
			onError={(mensaje) => {
				setError(mensaje);
				setLeyendo(false);
			}}
		/>
	);
	return { guardado, leyendo, error, leer, lector };
}
