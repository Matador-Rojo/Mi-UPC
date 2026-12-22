import { useEffect, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { type Onda } from '../diseno/OndaTema';
import { fondoDe, TEMAS, type ModoColor, type Tema } from '../diseno/tema';
import Storage from '../telefono/almacen';
import { guardarArranque } from '../telefono/arranque';

const CLAVE_TEMA = 'modo';
const CLAVE_ANIMACIONES = 'animaciones';
const CLAVE_NAVIDAD = 'navidad';

const temaGuardado = (): Tema => {
	const guardado = Storage.getItemSync(CLAVE_TEMA);
	return TEMAS.find(([id]) => id === guardado)?.[0] ?? 'claro';
};
const guardar = (clave: string, valor: boolean) => Storage.setItemSync(clave, valor ? 'si' : 'no');

/** El teléfono tiene un ajuste propio para quitar las animaciones, y manda sobre el de la app. */
function useTelefonoSinAnimaciones() {
	const [reducido, setReducido] = useState(false);
	useEffect(() => {
		void AccessibilityInfo.isReduceMotionEnabled().then(setReducido, () => {});
		const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducido);
		return () => sub.remove();
	}, []);
	return reducido;
}

/** Lo que el alumno elige en Perfil sobre cómo se ve la app. */
export function useAjustes() {
	const [tema, setTema] = useState(temaGuardado);
	const [animaciones, setAnimaciones] = useState(
		() => Storage.getItemSync(CLAVE_ANIMACIONES) !== 'no'
	);
	const [navidad, setNavidad] = useState(() => Storage.getItemSync(CLAVE_NAVIDAD) === 'si');
	const delTelefono = useColorScheme();
	const quieto = useTelefonoSinAnimaciones();
	useEffect(() => guardarArranque(tema), [tema]);
	const verse = (t: Tema): ModoColor =>
		t === 'sistema' ? (delTelefono === 'dark' ? 'oscuro' : 'claro') : t;
	const modo = verse(tema);
	const seMueve = animaciones && !quieto;
	/** El tema que llega con su onda, mientras dura. */
	const [onda, setOnda] = useState<(Onda & { tema: Tema }) | null>(null);
	const aplicar = (nuevo: Tema) => {
		Storage.setItemSync(CLAVE_TEMA, nuevo);
		setTema(nuevo);
	};
	return {
		tema,
		/** El tema que se ve: `sistema` ya resuelto. */
		modo,
		animaciones,
		/** Si de verdad hay movimiento, contando el ajuste del teléfono. */
		seMueve,
		navidad,
		onda,
		onOndaCubre: () => onda && aplicar(onda.tema),
		onOndaFin: () => setOnda(null),
		/** `desde` es donde tocó el dedo. */
		onTema: (nuevo: Tema, desde: { x: number; y: number }) => {
			if (onda) return;
			if (!seMueve || verse(nuevo) === modo) aplicar(nuevo);
			else setOnda({ ...desde, color: fondoDe(verse(nuevo)), tema: nuevo });
		},
		onAnimaciones: (si: boolean) => {
			guardar(CLAVE_ANIMACIONES, si);
			setAnimaciones(si);
		},
		onNavidad: (si: boolean) => {
			guardar(CLAVE_NAVIDAD, si);
			setNavidad(si);
		},
	};
}
export type Ajustes = ReturnType<typeof useAjustes>;
