import { useContext, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type CursoAula } from '../../aula/blackboard';
import { ConAnimaciones } from '../../diseno/animacion';
import { decir } from '../../diseno/AvisoBreve';
import { Escena } from '../../diseno/Escena';
import { type NombreIcono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Grupo } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { iconoDeCurso } from '../../diseno/iconosCurso';
import { useTonoCurso, type NombreTono } from '../../diseno/tonos';
import { leerPreferencias } from '../../telefono/avisosTelefono';
import { bandeja, porDia, type AvisoBandeja } from '../../upc/bandeja';
import {
	avisosBorrados,
	avisosVistos,
	borrarAvisos,
	devolverAvisos,
	entregasGuardadas,
	marcarVisto,
	type Datos,
} from '../../upc/datosLocales';
import { cursoDe } from '../../upc/entregas';
import { type Pagina } from '../../web/PaginaWeb';
import { BotonBorrarTodo } from './BotonBorrarTodo';
import { FilaAviso } from './FilaAviso';

/** Con «Borrar todo» se van uno tras otro; los que siguen, a la vez que el último de estos. */
const EN_FILA = 7;
const TURNO = 70;
/** Lo que tarda uno en irse. */
const SALIDA = 540;

/** Lo que se ve si el aviso no es de un curso. */
const ICONOS: Record<AvisoBandeja['tipo'], [NombreIcono, NombreTono]> = {
	nota: ['exam', 'verde'],
	pago: ['credit-card', 'rojo'],
	entrega: ['file-text', 'naranja'],
	clase: ['clock', 'indigo'],
	upc: ['bell', 'rojo'],
};

const avisosDe = (datos: Datos, ahora: Date, borrados: string[]) =>
	bandeja(
		{
			notas: datos.notasNuevas,
			pagos: datos.ciclo?.pagos,
			upc: datos.ciclo?.avisos,
			entregas: entregasGuardadas(datos.alumno.codUsuario),
			horario: leerPreferencias().clases ? datos.horario : undefined,
		},
		ahora
	).filter((a) => !borrados.includes(a.id));
export function sinVer(datos: Datos, ahora: Date) {
	const vistos = avisosVistos();
	return avisosDe(datos, ahora, avisosBorrados()).filter((a) => !vistos.includes(a.id)).length;
}

const hora = (d: Date) =>
	`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** La bandeja de la campana: todo lo que se fue juntando. Qué avisa el teléfono se elige en Perfil. */
export function Avisos({
	datos,
	onPagina,
	onCurso,
	onCursos,
	onHorario,
	onServicios,
	onVolver,
}: {
	datos: Datos;
	onPagina: (p: Pagina) => void;
	onCurso: (c: CursoAula) => void;
	onCursos: () => void;
	onHorario: () => void;
	onServicios: () => void;
	onVolver: () => void;
}) {
	const { s } = useEstilos(estilos);
	const tonoDe = useTonoCurso();
	const [ahora] = useState(() => new Date());
	const [vistos, setVistos] = useState(avisosVistos);
	const [borrados, setBorrados] = useState(avisosBorrados);
	const avisos = avisosDe(datos, ahora, borrados);

	const borrar = (ids: string[]) => {
		borrarAvisos(ids);
		setBorrados(avisosBorrados());
		decir(ids.length > 1 ? 'Avisos borrados' : 'Aviso borrado', {
			texto: 'Deshacer',
			onPress: () => {
				devolverAvisos(ids);
				setBorrados(avisosBorrados());
			},
		});
	};

	const anima = useContext(ConAnimaciones);
	/** Los que se están yendo con «Borrar todo». */
	const [todos, setTodos] = useState<string[] | null>(null);
	const turno = (id: string) => todos && Math.min(todos.indexOf(id), EN_FILA) * TURNO;
	useEffect(() => {
		if (!todos) return;
		const reloj = setTimeout(
			() => {
				borrar(todos);
				setTodos(null);
			},
			Math.min(todos.length - 1, EN_FILA) * TURNO + SALIDA
		);
		return () => clearTimeout(reloj);
	}, [todos]);
	const borrarTodo = () => {
		const ids = avisos.map((a) => a.id);
		if (!anima) return borrar(ids);
		// Desde ya, por si sale de la pantalla antes de que terminen de irse.
		borrarAvisos(ids);
		setTodos(ids);
	};

	const abrir = (a: AvisoBandeja) => {
		switch (a.tipo) {
			case 'nota':
				return onCursos;
			case 'pago':
				return onServicios;
			case 'clase':
				return onHorario;
			case 'entrega': {
				const curso = cursoDe(a.entrega);
				return curso ? () => onCurso(curso) : onCursos;
			}
			case 'upc': {
				const { url } = a;
				return url ? () => onPagina({ titulo: 'Aviso', url }) : undefined;
			}
		}
	};
	return (
		<Subpantalla
			titulo="Avisos"
			derecha={avisos.length > 1 && <BotonBorrarTodo onBorrar={borrarTodo} />}
			onVolver={onVolver}
		>
			{!avisos.length && (
				<Escena
					dibujo="al-dia"
					titulo="Estás al día"
					texto="Aquí verás tus notas nuevas, entregas, pagos y los avisos de la UPC."
				/>
			)}
			{porDia(avisos, ahora).map((g) => (
				<Grupo key={g.titulo} titulo={g.titulo}>
					<View>
						{g.avisos.map((a) => {
							const [icono, tono] = ICONOS[a.tipo];
							const nuevo = !vistos.includes(a.id);
							// Un pago vale desde que empieza el día: su hora no dice nada.
							const conHora = a.fecha && a.tipo !== 'pago' && g.titulo !== 'Antes';
							return (
								<FilaAviso
									key={a.id}
									icono={a.curso ? iconoDeCurso(a.curso) : icono}
									tono={a.curso ? tonoDe(a.curso) : tono}
									titulo={a.titulo}
									sub={a.texto}
									leida={!nuevo}
									derecha={
										<View style={s.lado}>
											{conHora && (
												<T l="chico" c="suave">
													{hora(a.fecha!)}
												</T>
											)}
											<View
												style={[s.punto, nuevo && s.nuevo]}
												accessibilityLabel={nuevo ? 'Nuevo' : undefined}
											/>
										</View>
									}
									onPress={() => {
										marcarVisto(a.id);
										setVistos(avisosVistos());
										abrir(a)?.();
									}}
									seVa={turno(a.id) ?? undefined}
									onBorrar={() => borrar([a.id])}
								/>
							);
						})}
					</View>
				</Grupo>
			))}
		</Subpantalla>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		lado: { flexDirection: 'row', alignItems: 'center', gap: 10 },
		punto: { width: 9, height: 9, borderRadius: 5 },
		nuevo: { backgroundColor: C.boton },
	})
);
