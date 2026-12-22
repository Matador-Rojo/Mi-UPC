import { useEffect, useState } from 'react';
import { NativeModules, Platform } from 'react-native';
import {
	estadoTiuAndroid,
	type ComprobacionTiu,
	type EstadoTiu,
	type LecturaRelojTiu,
} from '../upc/miupc';

type ModuloReloj = {
	leer(arranqueAnterior: number): Promise<LecturaRelojTiu>;
	proteger(si: boolean): void;
};
const modulo =
	Platform.OS === 'android' ? (NativeModules.RelojTiu as ModuloReloj | undefined) : undefined;

async function leerReloj(arranqueAnterior = -1): Promise<LecturaRelojTiu | null> {
	try {
		return (await modulo?.leer(arranqueAnterior)) ?? null;
	} catch {
		return null;
	}
}

/** Mientras el TIU está en pantalla no se puede capturar ni grabar, ni se ve en apps recientes. */
export function useSinCapturas() {
	useEffect(() => {
		modulo?.proteger(true);
		return () => modulo?.proteger(false);
	}, []);
}

export async function comprobarRelojTiu(
	horaServidor: number | null
): Promise<ComprobacionTiu | undefined> {
	const reloj = await leerReloj();
	if (reloj) {
		return {
			arranque: reloj.arranque,
			transcurrido: reloj.transcurrido,
			horaExterna: horaServidor ?? reloj.satelite,
		};
	}
}

export function useEstadoTiuAndroid(
	estado: string,
	comprobacion: ComprobacionTiu | undefined
): EstadoTiu | null {
	const [lectura, setLectura] = useState<{ comprobacion: ComprobacionTiu; estado: EstadoTiu }>();
	const activo = estado.toLowerCase() === 'activo';

	useEffect(() => {
		if (!modulo || !activo || !comprobacion) return;
		let abierto = true;
		let temporizador: ReturnType<typeof setTimeout>;
		async function revisar(referencia: ComprobacionTiu) {
			const resultado = estadoTiuAndroid(
				estado,
				referencia,
				await leerReloj(referencia.arranque)
			);
			if (!abierto) return;
			setLectura((anterior) =>
				anterior?.comprobacion === referencia && anterior.estado === resultado
					? anterior
					: { comprobacion: referencia, estado: resultado }
			);
			if (resultado !== 'vencida')
				temporizador = setTimeout(() => void revisar(referencia), 1000);
		}
		void revisar(comprobacion);
		return () => {
			abierto = false;
			clearTimeout(temporizador);
		};
	}, [activo, comprobacion, estado]);

	if (!activo) return 'inactivo';
	if (!modulo || !comprobacion) return 'sinReferencia';
	return lectura?.comprobacion === comprobacion ? lectura.estado : null;
}
