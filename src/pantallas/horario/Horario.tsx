import { useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { Pantalla, type Refresco } from '../../diseno/Pantalla';
import { Grupo, Segmentos, Vacio } from '../../diseno/piezas';
import { T } from '../../diseno/Texto';
import { useAhora } from '../../telefono/useAhora';
import { diaEscrito, lugarDe, type CursoCiclo } from '../../upc/ciclo';
import { aIso, deIso, sumarDias, type Horario as Datos } from '../../upc/miupc';
import { Dia } from './Dia';
import { FilaClase, momentoDe } from './FilaClase';
import { Semana } from './Semana';

type Vista = 'dia' | 'semana' | 'lista';
const DIAS_LISTA = 14;
/** Lo que reciben las tres vistas. */
export type Comun = {
	datos: Datos;
	cursos?: CursoCiclo[];
	ahora: Date;
	/** Abre el curso en Cursos. */
	onCurso: (nombre: string) => void;
};
export type PropsDia = Comun & { dia: string; onDia: (d: string) => void };

/** El horario completo, en tres vistas: un día, la semana en cuadrícula o las próximas dos semanas en lista. */
export function Horario({
	vistaInicial,
	datos,
	cursos,
	refresco,
	onCurso,
	onVolver,
}: {
	vistaInicial: Vista;
	datos?: Datos;
	cursos?: CursoCiclo[];
	refresco: Refresco;
	onCurso: (nombre: string) => void;
	onVolver: () => void;
}) {
	const ahora = useAhora();
	const [vista, setVista] = useState(vistaInicial);
	const [dia, setDia] = useState(() => aIso(new Date()));
	const volver = useRef(onVolver);
	useEffect(() => {
		volver.current = onVolver;
	});
	useEffect(() => {
		const atras = BackHandler.addEventListener('hardwareBackPress', () => {
			volver.current();
			return true;
		});
		return () => atras.remove();
	}, []);
	const comun = datos && { datos, cursos, ahora, onCurso };
	return (
		<Pantalla
			titulo="Horario"
			refresco={refresco}
			derecha={
				<Segmentos
					etiqueta="Vista del horario"
					opciones={[
						['dia', 'Día'],
						['semana', 'Semana'],
						['lista', 'Lista'],
					]}
					valor={vista}
					onCambiar={setVista}
				/>
			}
		>
			{!comun ? (
				<Vacio>
					{refresco.cargando
						? 'Buscando tu horario…'
						: 'Todavía no se pudo leer tu horario.'}
				</Vacio>
			) : vista === 'dia' ? (
				<Dia {...comun} dia={dia} onDia={setDia} />
			) : vista === 'semana' ? (
				<Semana {...comun} dia={dia} onDia={setDia} />
			) : (
				<Lista {...comun} />
			)}
		</Pantalla>
	);
}

function Lista({ datos, ahora, onCurso }: Comun) {
	const hoy = aIso(ahora);
	const dias = Array.from({ length: DIAS_LISTA }, (_, i) => sumarDias(hoy, i)).filter(
		(d) => datos.feriados[d] || datos.clases.some((c) => c.fecha === d)
	);
	if (!dias.length) return <Vacio>No tienes clases en las próximas dos semanas.</Vacio>;
	return dias.map((d) => {
		const escrito = diaEscrito(deIso(d));
		return (
			<Grupo key={d} titulo={d === hoy ? `Hoy, ${escrito.toLowerCase()}` : escrito}>
				{!!datos.feriados[d] && <T c="suave">Feriado: {datos.feriados[d]}</T>}
				<View style={{ gap: 7 }}>
					{datos.clases
						.filter((c) => c.fecha === d)
						.map((c, i) => (
							<FilaClase
								key={i}
								clase={c}
								sub={`${c.aula ?? lugarDe(c)}, hasta las ${c.fin}`}
								momento={momentoDe(c, ahora)}
								onPress={() => onCurso(c.curso)}
							/>
						))}
				</View>
			</Grupo>
		);
	});
}
