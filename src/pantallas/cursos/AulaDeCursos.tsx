import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Aula } from '../../aula/Aula';
import { aCursos, LEER_CURSOS, type CursoAula } from '../../aula/blackboard';
import { useLectura } from '../../aula/useLectura';
import Storage from '../../telefono/almacen';
import { esIngles, mismoCurso, type Profesor } from '../../upc/ciclo';
import { conCorreos, llavePersona, type Companero } from '../../upc/companeros';
import { companerosGuardados, guardarCompaneros, type Datos } from '../../upc/datosLocales';
import { type Clase } from '../../upc/miupc';
import {
	aClasesIngles,
	aCompanerosIngles,
	aDocentesIngles,
	aInglesEnElAula,
	leerCompanerosIngles,
	leerInglesEnElAula,
} from '../../upc/ingles';
import { OutlookIngles } from '../../upc/OutlookIngles';
import { codigoDeCorreo, faltaBuscar, type ConsultaOutlook } from '../../upc/portalOutlook';

type Personas = { docentes: Profesor[]; alumnos: Companero[]; error: string | null };
export type ListaCompaneros = {
	todos: Companero[];
	error: string | null;
	leyendo: boolean;
	reintentar: () => void;
};
type CursosAula = {
	aula: CursoAula[];
	leyendo: boolean;
	error: string | null;
	entrar: () => void;
	contactos?: { id: string; docentes: Profesor[]; companeros: ListaCompaneros };
	/** Saca de una lectura de inglés sus clases y las pone en el horario. */
	guardarClases: (leido: unknown) => void;
};

const Contexto = createContext<CursosAula | null>(null);
/** Caché cifrada por alumno y curso para el correo del docente. */
const claveDocentes = (codUsuario: string, id: string) => `cursos:${codUsuario}:${id}:docentes`;

function correosDocentesGuardados(codUsuario: string, id: string): Record<string, string> {
	try {
		const raw = JSON.parse(Storage.getItemSync(claveDocentes(codUsuario, id)) ?? '{}');
		return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
	} catch {
		return {};
	}
}

function guardarCorreoDocente(codUsuario: string, id: string, nombre: string, correo: string) {
	try {
		const mapa = correosDocentesGuardados(codUsuario, id);
		const k = llavePersona(nombre);
		if (mapa[k] === correo) return;
		mapa[k] = correo;
		Storage.setItemSync(claveDocentes(codUsuario, id), JSON.stringify(mapa));
	} catch {
		// Si falla la caché, se volverá a consultar en la próxima sesión.
	}
}

/** Docentes ya conocidos en caché local con su correo guardado para mostrarlos al instante al reabrir. */
function docentesIniciales(datos: Datos, id: string): Profesor[] {
	const guardados = correosDocentesGuardados(datos.alumno.codUsuario, id);
	const deWeTalk = datos.ingles?.profesores ?? [];
	let base: Profesor[] = [];
	try {
		const detalle = JSON.parse(
			Storage.getItemSync(`cursos:${datos.alumno.codUsuario}:${id}:ingles`) ?? 'null'
		);
		if (Array.isArray(detalle?.datos?.docentes)) base = detalle.datos.docentes;
	} catch {
		// Sin caché previa de detalle.
	}
	const lista = base.length ? base : deWeTalk;
	return lista.map((d) => ({
		...d,
		correo:
			d.correo ??
			deWeTalk.find((p) => llavePersona(p.nombre) === llavePersona(d.nombre))?.correo ??
			guardados[llavePersona(d.nombre)] ??
			null,
	}));
}
export function useCursosDelAula() {
	const cursos = useContext(Contexto);
	if (!cursos) throw new Error('Falta el Aula de Cursos.');
	return cursos;
}

const DE_EJEMPLO: CursosAula = {
	aula: [],
	leyendo: false,
	error: 'Es un curso de ejemplo: no está en el aula virtual.',
	entrar: () => {},
	guardarClases: () => {},
};
/** Mientras un tutorial usa el curso de ejemplo, esconde los del aula virtual. */
export function AulaDeEjemplo({ activa, children }: { activa: boolean; children: ReactNode }) {
	const suya = useContext(Contexto);
	return <Contexto.Provider value={activa ? DE_EJEMPLO : suya}>{children}</Contexto.Provider>;
}

/** Comparte el lector que ya usa Cursos y prepara solo los contactos del inglés actual. */
export function AulaDeCursos({
	datos,
	enCursos,
	onClasesIngles,
	children,
}: {
	datos: Datos;
	enCursos: boolean;
	onClasesIngles: (clases: Clase[]) => void;
	children: ReactNode;
}) {
	const [enSilencio, setEnSilencio] = useState(true);
	const { guardado, leyendo, error, leer, lector } = useLectura({
		alumno: datos.alumno,
		de: 'lista',
		guion: LEER_CURSOS,
		convertir: aCursos,
		enSilencio: !enCursos || enSilencio,
	});
	useEffect(() => {
		if (!enCursos || leyendo || (guardado && Date.now() - guardado.leido <= 15 * 60_000))
			return;
		const tarea = setTimeout(() => {
			setEnSilencio(true);
			leer();
		}, 0);
		return () => clearTimeout(tarea);
		// Mantiene la recarga al volver a Cursos sin repetir un intento fallido en la misma visita.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [enCursos]);
	const aula = guardado?.datos.filter((c) => c.grupo === 'Este ciclo') ?? [];
	const niveles = aula.filter((c) => esIngles(c.nombre));
	const exactos = niveles.filter(
		(c) =>
			datos.ingles &&
			mismoCurso(c.nombre, datos.ingles.nombre) &&
			(!datos.ingles.seccion ||
				c.detalle.split(' · ').includes(`Sección ${datos.ingles.seccion}`))
	);
	const ingles = niveles.length === 1 ? niveles[0] : exactos.length === 1 ? exactos[0] : null;
	const guardarClases = (leido: unknown) => {
		const clases = ingles ? aClasesIngles(leido, ingles.nombre) : [];
		// Si el calendario no llegó, quedan las que ya había.
		if (clases.length) onClasesIngles(clases);
	};
	const [recibido, setRecibido] = useState<{ id: string; personas: Personas } | null>(null);
	const [intento, setIntento] = useState(0);
	const personas = recibido?.id === ingles?.id ? recibido?.personas : null;
	const companeros = personas?.alumnos.length
		? personas.alumnos
		: ingles
			? (companerosGuardados(datos.alumno.codUsuario, ingles.id)?.todos ?? [])
			: [];
	const contactos = ingles
		? {
				id: ingles.id,
				// Sin internet la lectura llega vacía: queda lo guardado.
				docentes: personas?.docentes.length
					? personas.docentes
					: docentesIniciales(datos, ingles.id),
				companeros: {
					todos: companeros,
					error: companeros.length ? null : (personas?.error ?? null),
					leyendo: !personas,
					reintentar: () => {
						setRecibido(null);
						setIntento((i) => i + 1);
					},
				},
			}
		: undefined;

	return (
		<Contexto.Provider
			value={{
				aula,
				leyendo,
				error,
				contactos,
				guardarClases,
				entrar: () => {
					setEnSilencio(false);
					leer();
				},
			}}
		>
			{children}
			{(enCursos || !!datos.ingles) && lector}
			{ingles && (
				<PrepararContactos
					key={`${ingles.id}:${intento}`}
					id={ingles.id}
					datos={datos}
					onClases={guardarClases}
					onDatos={(personas) => {
						if (!personas.error)
							guardarCompaneros(datos.alumno.codUsuario, ingles.id, personas.alumnos);
						setRecibido({ id: ingles.id, personas });
					}}
				/>
			)}
		</Contexto.Provider>
	);
}

function PrepararContactos({
	id,
	datos: { alumno, ingles, clasesIngles },
	onClases,
	onDatos,
}: {
	id: string;
	datos: Datos;
	onClases: (leido: unknown) => void;
	onDatos: (x: Personas) => void;
}) {
	const claveDetalle = `cursos:${alumno.codUsuario}:${id}:ingles`;
	const [conDetalle] = useState(() => {
		if (!clasesIngles?.length) return true;
		try {
			const g = JSON.parse(Storage.getItemSync(claveDetalle) ?? 'null');
			return !g || Date.now() - Number(g.leido) > 15 * 60_000;
		} catch {
			return true;
		}
	});
	const [consultas, setConsultas] = useState<ConsultaOutlook[] | null>(null);
	const actuales = useRef<Personas | null>(null);

	return (
		<>
			{!consultas && (
				<Aula
					alumno={alumno}
					guion={conDetalle ? leerInglesEnElAula(id, true) : leerCompanerosIngles(id)}
					enSilencio
					onDatos={(datos) => {
						if (conDetalle) {
							onClases(datos);
							try {
								Storage.setItemSync(
									claveDetalle,
									JSON.stringify({
										leido: Date.now(),
										datos: aInglesEnElAula(datos),
									})
								);
							} catch {
								// Si falla la caché, InglesAbierto puede volver a leer del aula.
							}
						}
						const docentes = aDocentesIngles(datos, true);
						const correos = ingles?.profesores ?? [];
						const guardados = correosDocentesGuardados(alumno.codUsuario, id);
						const personas = {
							docentes: docentes.map((d) => ({
								...d,
								correo:
									d.correo ??
									correos.find(
										(p) => llavePersona(p.nombre) === llavePersona(d.nombre)
									)?.correo ??
									guardados[llavePersona(d.nombre)] ??
									null,
							})),
							alumnos: conCorreos(
								aCompanerosIngles(datos, alumno.codUsuario),
								companerosGuardados(alumno.codUsuario, id)?.todos ?? []
							),
							error: null,
						};
						const pendientes = (gente: Profesor[], esAlumno: boolean) =>
							gente
								.filter(
									(p) =>
										faltaBuscar(p.correo, guardados[llavePersona(p.nombre)]) &&
										gente.filter(
											(x) => llavePersona(x.nombre) === llavePersona(p.nombre)
										).length === 1
								)
								.map(({ nombre }) => ({ nombre, alumno: esAlumno }));
						actuales.current = personas;
						onDatos(personas);
						setConsultas([
							...pendientes(personas.docentes, false),
							...pendientes(personas.alumnos, true),
						]);
					}}
					onError={(error) => {
						const personas = { docentes: [], alumnos: [], error };
						onDatos(personas);
						setConsultas([]);
					}}
				/>
			)}
			<OutlookIngles
				cuenta={alumno.codUsuario}
				consultas={consultas}
				onCorreo={(consulta, correo) => {
					const personas = actuales.current;
					if (!personas) return;
					const nombre = llavePersona(consulta.nombre);
					const codigo = codigoDeCorreo(correo);
					if (consulta.alumno && (!codigo || codigo === alumno.codUsuario.toUpperCase()))
						return;
					if (!consulta.alumno)
						guardarCorreoDocente(alumno.codUsuario, id, consulta.nombre, correo);
					const siguiente = {
						...personas,
						alumnos: consulta.alumno
							? personas.alumnos.map((p) =>
									llavePersona(p.nombre) === nombre
										? { ...p, correo, codigo: p.codigo ?? codigo }
										: p
								)
							: personas.alumnos,
						docentes: consulta.alumno
							? personas.docentes
							: personas.docentes.map((p) =>
									llavePersona(p.nombre) === nombre ? { ...p, correo } : p
								),
					};
					actuales.current = siguiente;
					onDatos(siguiente);
				}}
			/>
		</>
	);
}
