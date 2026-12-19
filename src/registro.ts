import Storage from 'expo-sqlite/kv-store';
import { limpiarEvento } from './portalFotos';

export type Evento = { hora: string; modulo: string; mensaje: string };

const CLAVE = 'registro-eventos:v1';
const MAX_EVENTOS = 80;

const dos = (n: number) => String(n).padStart(2, '0');
const horaActual = () => {
	const d = new Date();
	return `${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
};

function cargar(): Evento[] {
	try {
		const raw = Storage.getItemSync(CLAVE);
		const lista = raw ? JSON.parse(raw) : [];
		return Array.isArray(lista) ? lista.slice(0, MAX_EVENTOS) : [];
	} catch {
		return [];
	}
}

let memoria: Evento[] | null = null;

/** Guarda un evento técnico (nunca datos personales, contraseñas ni tokens) para diagnóstico en Ajustes. */
export function registrar(modulo: string, mensaje: string) {
	const actual = memoria ?? cargar();
	const entrada: Evento = {
		hora: horaActual(),
		modulo: modulo.slice(0, 20),
		mensaje: limpiarEvento(mensaje),
	};
	memoria = [entrada, ...actual].slice(0, MAX_EVENTOS);
	try {
		Storage.setItemSync(CLAVE, JSON.stringify(memoria));
	} catch {
		// Si falla el almacenamiento local no bloquea el flujo principal.
	}
}

export function leerRegistro(): Evento[] {
	memoria = memoria ?? cargar();
	return memoria;
}

export function textoRegistro(): string {
	return leerRegistro()
		.map((ev) => `[${ev.hora}] ${ev.modulo}: ${ev.mensaje}`)
		.join('\n');
}

export function limpiarRegistro() {
	memoria = [];
	try {
		Storage.removeItemSync(CLAVE);
	} catch {
		// Ignorar si no existe.
	}
}
