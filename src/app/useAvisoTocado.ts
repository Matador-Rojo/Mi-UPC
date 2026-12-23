import { clearLastNotificationResponse, useLastNotificationResponse } from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { DESCARGAR } from '../telefono/avisosTelefono';
import { type Navegacion } from './useNavegacion';

/** Tocar un aviso del teléfono abre lo que anuncia, también si la app estaba cerrada. */
export function useAvisoTocado(
	conDatos: boolean,
	{ irA, abrir }: Navegacion,
	onVersion: (descargar: boolean) => void
) {
	const tocado = useLastNotificationResponse();
	const ir = useRef((_: unknown, __: string) => {});
	useEffect(() => {
		ir.current = (tipo, boton) => {
			if (tipo === 'version') return onVersion(boton === DESCARGAR);
			if (!conDatos) return;
			irA(tipo === 'pagos' ? 'Servicios' : 'Inicio');
			if (tipo === 'clases') abrir('Horario');
		};
	});
	useEffect(() => {
		if (!tocado) return;
		ir.current(tocado.notification.request.content.data?.tipo, tocado.actionIdentifier);
		clearLastNotificationResponse();
	}, [tocado]);
}
