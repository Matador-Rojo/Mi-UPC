import { useEffect, useState } from 'react';
import { type CursoAula } from '../../aula/blackboard';
import { useLectura } from '../../aula/useLectura';
import { type NombreIcono } from '../../diseno/Icono';
import { Etiqueta, Fila, Grupo, Lista, Vacio } from '../../diseno/piezas';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import { programarAvisos } from '../../telefono/avisosTelefono';
import { pagosCerca } from '../../upc/bandeja';
import { type Datos } from '../../upc/datosLocales';
import { type Clase } from '../../upc/miupc';
import {
	aClasesIngles,
	aEntregas,
	cursoDe,
	LEER_ENTREGAS,
	plazo,
	type Entrega,
} from '../../upc/entregas';

const A_LA_VISTA = 3;
const DOS_DIAS = 48 * 3600_000;
const iconoDe = ({ nombre }: Entrega): NombreIcono =>
	/grupal|grupo/i.test(nombre)
		? 'users-three'
		: /cuestionario|control|test|quiz/i.test(nombre)
			? 'list-checks'
			: 'file-text';

/** Las entregas del aula virtual y, aparte, los pagos vencidos o por vencer. */
export function Pendientes({
	datos,
	ahora,
	onCurso,
	onServicios,
	onClasesIngles,
}: {
	datos: Datos;
	ahora: Date;
	onCurso: (c: CursoAula) => void;
	onServicios: () => void;
	onClasesIngles: (clases: Clase[]) => void;
}) {
	const tonoDe = useTonoCurso();
	const [todas, setTodas] = useState(false);
	// Va en silencio: si Microsoft pide algo, no tapa Inicio con su página.
	const { guardado, leyendo, error, leer, lector } = useLectura({
		alumno: datos.alumno,
		de: 'entregas',
		guion: LEER_ENTREGAS,
		convertir: (x) => {
			// El mismo calendario trae las clases de inglés.
			const clases = aClasesIngles(x);
			if (clases) onClasesIngles(clases);
			return aEntregas(x);
		},
		enSilencio: true,
	});
	// Al llegar entregas nuevas, se programan sus avisos.
	useEffect(() => void programarAvisos(datos), [datos, guardado]);
	const entregas = guardado?.datos.filter((x) => Date.parse(x.vence) > ahora.getTime()) ?? [];
	const pagos = pagosCerca(datos.ciclo?.pagos, ahora);
	const fallo = !!error && !guardado;
	const haySitio = entregas.length <= A_LA_VISTA;
	return (
		<>
			<Grupo
				titulo="Entregas"
				accion={haySitio ? undefined : todas ? 'Ver menos' : 'Ver todos'}
				onAccion={() => setTodas(!todas)}
			>
				{(entregas.length > 0 || fallo) && (
					<Lista>
						{entregas.slice(0, todas ? undefined : A_LA_VISTA).map((x, i) => {
							const curso = cursoDe(x);
							return (
								<Fila
									key={`${x.vence} ${i}`}
									icono={iconoDe(x)}
									tono={tonoDe(x.curso ?? '')}
									titulo={x.nombre}
									sub={x.curso}
									derecha={
										Date.parse(x.vence) - ahora.getTime() < DOS_DIAS ? (
											<Etiqueta texto={plazo(x.vence, ahora)} tono="ambar" />
										) : (
											<T l="detalle" c="suave">
												{plazo(x.vence, ahora)}
											</T>
										)
									}
									onPress={curso ? () => onCurso(curso) : undefined}
								/>
							);
						})}
						{fallo && (
							<Fila
								icono="arrows-clockwise"
								tono="azul"
								titulo="No se pudieron leer tus entregas"
								sub={`${error} Toca para reintentar.`}
								onPress={leer}
							/>
						)}
					</Lista>
				)}
				{!entregas.length && !fallo && (
					<Vacio>
						{leyendo
							? 'Buscando tus entregas…'
							: 'No tienes entregas en las próximas semanas.'}
					</Vacio>
				)}
				{lector}
			</Grupo>
			{pagos.length > 0 && (
				<Grupo titulo="Pagos">
					<Lista>
						{pagos.map((p) => (
							<Fila
								key={p.id}
								icono="credit-card"
								tono={p.vencido ? 'alerta' : 'indigo'}
								titulo={p.monto}
								sub={[p.concepto, p.vencido].filter(Boolean).join(', ')}
								derecha={
									<Etiqueta texto={p.plazo} tono={p.vencido ? 'rojo' : 'ambar'} />
								}
								onPress={onServicios}
							/>
						))}
					</Lista>
				</Grupo>
			)}
		</>
	);
}
