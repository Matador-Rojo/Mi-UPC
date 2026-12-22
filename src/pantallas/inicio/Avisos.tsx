import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type CursoAula } from '../../aula/blackboard';
import { Escena } from '../../diseno/Escena';
import { type NombreIcono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Fila, Grupo } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { dibujoDe, useTonoCurso, type NombreTono } from '../../diseno/tonos';
import { leerPreferencias } from '../../telefono/avisosTelefono';
import { bandeja, porDia, type AvisoBandeja } from '../../upc/bandeja';
import { avisosVistos, entregasGuardadas, guardarVistos, type Datos } from '../../upc/datosLocales';
import { cursoDe } from '../../upc/entregas';
import { type Pagina } from '../../web/PaginaWeb';

/** Lo que se ve si el aviso no es de un curso. */
const ICONOS: Record<AvisoBandeja['tipo'], [NombreIcono, NombreTono]> = {
	nota: ['exam', 'verde'],
	pago: ['credit-card', 'rojo'],
	entrega: ['file-text', 'naranja'],
	clase: ['clock', 'indigo'],
	upc: ['bell', 'rojo'],
};

const avisosDe = (datos: Datos, ahora: Date) =>
	bandeja(
		{
			notas: datos.notasNuevas,
			pagos: datos.ciclo?.pagos,
			upc: datos.ciclo?.avisos,
			entregas: entregasGuardadas(datos.alumno.codUsuario),
			horario: leerPreferencias().clases ? datos.horario : undefined,
		},
		ahora
	);
export function sinVer(datos: Datos, ahora: Date) {
	const vistos = avisosVistos();
	return avisosDe(datos, ahora).filter((a) => !vistos.includes(a.id)).length;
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
	// Los que eran nuevos al entrar siguen marcados mientras se leen.
	const [vistos] = useState(avisosVistos);
	const avisos = avisosDe(datos, ahora);
	const ids = JSON.stringify(avisos.map((a) => a.id));
	useEffect(() => guardarVistos(JSON.parse(ids)), [ids]);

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
		<Subpantalla titulo="Avisos" onVolver={onVolver}>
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
							const dibujo = a.curso ? dibujoDe(a.curso) : null;
							const nuevo = !vistos.includes(a.id);
							// Un pago vale desde que empieza el día: su hora no dice nada.
							const conHora = a.fecha && a.tipo !== 'pago' && g.titulo !== 'Antes';
							return (
								<Fila
									key={a.id}
									icono={dibujo ? undefined : icono}
									dibujo={dibujo ?? undefined}
									tono={a.curso ? tonoDe(a.curso) : tono}
									titulo={a.titulo}
									sub={a.texto}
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
									onPress={abrir(a)}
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
