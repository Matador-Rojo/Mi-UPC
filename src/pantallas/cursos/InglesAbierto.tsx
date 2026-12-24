import { useState } from 'react';
import { Aula } from '../../aula/Aula';
import { type CursoAula } from '../../aula/blackboard';
import { useLectura } from '../../aula/useLectura';
import { type Profesor } from '../../upc/ciclo';
import { type Companero } from '../../upc/companeros';
import {
	aCompanerosIngles,
	aInglesEnElAula,
	leerCompanerosIngles,
	leerInglesEnElAula,
} from '../../upc/ingles';
import { type Alumno } from '../../upc/miupc';
import { useCursosDelAula, type ListaCompaneros } from './AulaDeCursos';
import { CursoAbierto, type PropsCurso } from './CursoAbierto';

type Espera = { listo: (c: Companero[]) => void; fallo: (e: Error) => void };

/** Un curso como los demás, pero con el docente, la asistencia y los compañeros que publica el aula virtual. */
export function InglesAbierto({
	alumno,
	contenido,
	curso,
	contactos,
	...resto
}: PropsCurso & {
	alumno: Alumno;
	contenido: CursoAula;
	contactos?: { docentes: Profesor[]; companeros: ListaCompaneros };
}) {
	const { guardarClases } = useCursosDelAula();
	const { guardado, leyendo, error, lector } = useLectura({
		alumno,
		de: `${contenido.id}:ingles`,
		guion: leerInglesEnElAula(contenido.id),
		convertir: (x) => {
			guardarClases(x);
			return aInglesEnElAula(x);
		},
		enSilencio: true,
	});
	const [espera, setEspera] = useState<Espera | null>(null);
	const { docentes, asistencia, tramos } = guardado?.datos ?? {};
	const profesores = contactos?.docentes.length
		? contactos.docentes
		: (curso.profesores ?? docentes);
	return (
		<>
			<CursoAbierto
				{...resto}
				contenido={contenido}
				curso={{ ...curso, profesores, asistencia, tramos }}
				buscandoClases={leyendo || !!contactos?.companeros.leyendo}
				avisoAsistencia={leyendo ? 'Buscando tu asistencia en el aula virtual…' : error}
				leerCompaneros={() => new Promise((listo, fallo) => setEspera({ listo, fallo }))}
				companerosPreparados={contactos?.companeros}
			/>
			{lector}
			{espera && (
				<Aula
					alumno={alumno}
					guion={leerCompanerosIngles(contenido.id)}
					onDatos={(x) => {
						espera.listo(aCompanerosIngles(x, alumno.codUsuario));
						setEspera(null);
					}}
					onError={(mensaje) => {
						espera.fallo(new Error(mensaje));
						setEspera(null);
					}}
				/>
			)}
		</>
	);
}
