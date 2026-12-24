import { useEffect, useRef, useState } from 'react';
import { Image } from 'react-native';
import { avisar } from '../diseno/Dialogos';
import { ofrecerGuia } from '../guias/useGuia';
import { esDiciembre, marcarPreguntado } from '../navidad/useAvisoNavidad';
import Storage from '../telefono/almacen';
import { guardarIconoElegido, soportaCambioIcono } from '../telefono/iconosNativo';
import { guardados } from '../upc/datosLocales';
import { CLAVE_VERSION_VISTA } from './useActualizaciones';

const CLAVE = 'primera-vez';
/** Quien actualiza ya eligió sus ajustes: a esa persona no se le pregunta. */
const esPrimeraVez = () =>
	!Storage.getItemSync(CLAVE) && !Storage.getItemSync(CLAVE_VERSION_VISTA) && !guardados();

type Pregunta = {
	titulo: string;
	texto: string;
	si: string;
	responder: (si: boolean) => void;
	conIcono?: boolean;
};

/**
 * En una instalación nueva pregunta si van las animaciones, antes de que se mueva nada, y en diciembre también
 * por el modo y el ícono navideños. «Conoce la app» se ofrece después, ya con la sesión iniciada. Devuelve si todavía falta responder.
 */
export function usePrimeraVez(
	listo: boolean,
	{
		onAnimaciones,
		onNavidad,
	}: { onAnimaciones: (si: boolean) => void; onNavidad: (si: boolean) => void }
) {
	const [preguntando, setPreguntando] = useState(esPrimeraVez);
	const empezo = useRef(false);
	useEffect(() => {
		if (!listo || !preguntando || empezo.current) return;
		empezo.current = true;
		const preguntas: Pregunta[] = [
			{
				titulo: '¿Activamos las animaciones?',
				texto: 'Si tu teléfono es lento, sin ellas la app irá más fluida.',
				si: 'Sí, activar',
				responder: onAnimaciones,
			},
		];
		if (esDiciembre()) {
			preguntas.push({
				titulo: '¿Ponemos el modo navideño?',
				texto: 'Verás nieve y luces en la app.',
				si: 'Sí, activar',
				responder: (si) => {
					onNavidad(si);
					marcarPreguntado();
				},
			});
			if (soportaCambioIcono())
				preguntas.push({
					titulo: '¿Cambiamos el ícono?',
					texto: 'Tendrás este cuando inicies sesión y salgas de la app.',
					si: 'Sí, cambiar',
					responder: (si) => si && guardarIconoElegido('navidad_claro'),
					conIcono: true,
				});
		}
		const preguntar = (i: number) => {
			const pregunta = preguntas[i];
			if (!pregunta) {
				Storage.setItemSync(CLAVE, 'hecha');
				ofrecerGuia();
				setPreguntando(false);
				return;
			}
			const con = (si: boolean) => () => {
				pregunta.responder(si);
				preguntar(i + 1);
			};
			avisar(
				pregunta.titulo,
				`${pregunta.texto} Puedes cambiarlo después en Perfil.`,
				[
					{ text: pregunta.si, onPress: con(true) },
					{ text: 'No, gracias', style: 'cancel', onPress: con(false) },
				],
				{
					fijo: true,
					arriba: pregunta.conIcono && (
						<Image
							source={require('../../assets/iconos/navidad-claro.png')}
							style={{ width: 88, height: 88, borderRadius: 24 }}
						/>
					),
				}
			);
		};
		preguntar(0);
	}, [listo, preguntando, onAnimaciones, onNavidad]);
	return preguntando;
}
