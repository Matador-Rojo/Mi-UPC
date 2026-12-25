import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { type CursoAula } from '../aula/blackboard';
import { SECCIONES, type Seccion } from '../diseno/Menu';
import { type DetalleAcademico } from '../pantallas/academico/Academico';
import { type IdTema } from '../pantallas/servicios/temas';
import { type Pagina } from '../web/PaginaWeb';

/** Lo que se abre encima de una sección. */
export type Encima =
	| 'TIU'
	| 'Perfil'
	| 'Horario'
	| 'Semana'
	| 'Avisos'
	| 'Versiones'
	| 'Tutoriales'
	| 'Catálogo'
	| 'Descuentos'
	| 'Cómo llegar'
	| DetalleAcademico
	| Pagina
	| { curso: CursoAula }
	| { tema: IdTema };

const lugar = (s: Seccion) => SECCIONES.indexOf(s);

/** En qué sección estás y qué se abrió encima. Se ve lo último; al volver aparece lo anterior. */
export function useNavegacion() {
	const [seccion, setSeccion] = useState<Seccion>('Inicio');
	const [pila, setPila] = useState<Encima[]>([]);
	/** Curso abierto en Cursos. */
	const [curso, setCurso] = useState<string | null>(null);
	/** De qué lado llega lo que se abre. Ver `Sentido`. */
	const [sentido, setSentido] = useState(0);
	const abrir = useCallback((x: Encima) => {
		setSentido(0);
		setPila((p) => [...p, x]);
	}, []);
	const volver = useCallback(() => {
		setSentido(0);
		setPila((p) => p.slice(0, -1));
	}, []);
	const irA = useCallback(
		(s: Seccion, nombre: string | null = null) => {
			setPila([]);
			setCurso(nombre);
			setSentido(Math.sign(lugar(s) - lugar(seccion)));
			setSeccion(s);
		},
		[seccion]
	);

	// El botón atrás vuelve primero a Inicio. Lo que se abre encima registra el suyo después, y por eso va antes.
	useEffect(() => {
		if (seccion === 'Inicio') return;
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			setSentido(-1);
			setSeccion('Inicio');
			return true;
		});
		return () => atras.remove();
	}, [seccion]);
	return { seccion, encima: pila.at(-1) ?? null, sentido, curso, setCurso, abrir, volver, irA };
}
export type Navegacion = ReturnType<typeof useNavegacion>;
