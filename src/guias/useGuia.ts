import { useEffect, useEffectEvent, useState } from 'react';
import { avisar } from '../diseno/Dialogos';
import { type Navegacion } from '../app/useNavegacion';
import Storage from '../telefono/almacen';
import { type Datos } from '../upc/datosLocales';
import { cursoDeEjemplo, cursoPara, GUIAS, guiaDe, type IdGuia } from './guias';

const CLAVE_VISTAS = 'guias-vistas';
const CLAVE_OFRECER = 'guia-por-ofrecer';

export function guiasVistas(): IdGuia[] {
	try {
		const v = JSON.parse(Storage.getItemSync(CLAVE_VISTAS) ?? '[]');
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}
/** En una instalación nueva, «Conoce la app» se ofrece al entrar por primera vez. */
export const ofrecerGuia = () => Storage.setItemSync(CLAVE_OFRECER, 'si');

export type EnGuia = {
	id: IdGuia;
	/** Después del último paso sale el final. */
	paso: number;
	/** El curso que se muestra. */
	curso: string;
	ejemplo: boolean;
	/** Al terminar vuelve a la lista de tutoriales; si no, a Inicio. */
	desdeLista: boolean;
};

/** El tutorial en marcha: en qué paso va y la pantalla que le toca. */
export function useGuia(datos: Datos, { irA, abrir }: Navegacion, listo: boolean) {
	const [guia, setGuia] = useState<EnGuia | null>(null);

	const poner = (g: EnGuia) => {
		const { pasos } = guiaDe(g.id);
		const en = pasos[g.paso]?.en;
		if (en) {
			irA(en.seccion, en.curso ? g.curso : null);
			if (en.perfil) abrir('Perfil');
		} else if (!guiasVistas().includes(g.id))
			Storage.setItemSync(CLAVE_VISTAS, JSON.stringify([...guiasVistas(), g.id]));
		setGuia(g);
	};
	const empezar = (id: IdGuia, desdeLista = true) => {
		const suyo = cursoPara(id, datos, new Date());
		poner({
			id,
			paso: 0,
			curso: (suyo ?? cursoDeEjemplo(new Date())).nombre,
			ejemplo: !suyo && guiaDe(id).pasos.some((p) => p.en.curso),
			desdeLista,
		});
	};
	const salir = () => {
		irA('Inicio');
		if (guia?.desdeLista) {
			abrir('Perfil');
			abrir('Tutoriales');
		}
		setGuia(null);
	};

	const ofrecer = useEffectEvent(() => {
		if (!Storage.getItemSync(CLAVE_OFRECER)) return;
		Storage.removeItemSync(CLAVE_OFRECER);
		avisar(
			'¿Te enseñamos la app?',
			'Dura menos de un minuto. Después la encuentras en Perfil, en Tutoriales.',
			[
				{ text: 'Sí, vamos', onPress: () => empezar('conoce', false) },
				{ text: 'Ahora no', style: 'cancel' },
			]
		);
	});
	useEffect(() => {
		if (!listo) return;
		// Primero se ve Inicio.
		const espera = setTimeout(() => ofrecer(), 1200);
		return () => clearTimeout(espera);
	}, [listo]);

	return {
		guia,
		empezar,
		salir,
		siguiente: () => guia && poner({ ...guia, paso: guia.paso + 1 }),
		atras: () => guia && poner({ ...guia, paso: guia.paso - 1 }),
		/** La primera que falta ver, para ofrecerla al terminar otra. */
		sigue: guia
			? GUIAS.find((g) => g.id !== guia.id && !guiasVistas().includes(g.id))
			: undefined,
	};
}
