import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { programarAvisos } from './avisosTelefono';
import { type CursoAula } from './blackboard';
import { SIN_FOTO } from './CambiarFoto';
import { enTiempo, fechaEscrita, proximaClase, tituloDe } from './ciclo';
import { type Datos } from './datosLocales';
import { AULA_VIRTUAL, EXPLORA, PORTAL_ESTUDIANTE } from './enlaces';
import { aEntregas, LEER_ENTREGAS, plazo } from './entregas';
import { enModos, useEstilos } from './estilo';
import { Icono } from './Icono';
import { useLectura } from './Lectura';
import { aIso, deIso, sumarDias, type Clase } from './miupc';
import { FilasAvisos, hayAvisos } from './Novedades';
import { type Pagina } from './Perfil';
import {
	Circulo,
	Cuadro,
	Etiqueta,
	Fila,
	FilaHora,
	Grupo,
	Linea,
	Lista,
	lugarDe,
	Pantalla,
	Segmentos,
	T,
	Vacio,
	type Refresco,
} from './piezas';
import { useAhora } from './useAhora';

const primerNombre = (nombre: string) => {
	const n = nombre.split(' ')[0];
	return n[0] + n.slice(1).toLowerCase();
};
const ENTREGAS_A_LA_VISTA = 3;

type Props = {
	datos: Datos;
	foto: string | null;
	refresco: Refresco;
	onPerfil: () => void;
	onAvisos: () => void;
	onHorario: () => void;
	onCursos: () => void;
	onServicios: () => void;
	onCurso: (c: CursoAula) => void;
	onPagina: (p: Pagina) => void;
};

export function Inicio({
	datos,
	foto,
	refresco,
	onPerfil,
	onAvisos,
	onHorario,
	onCursos,
	onServicios,
	onCurso,
	onPagina,
}: Props) {
	const { modo, C, s } = useEstilos(estilos);
	const ahora = useAhora();
	const [dia, setDia] = useState<'hoy' | 'manana'>('hoy');
	const hoy = aIso(ahora),
		fecha = dia === 'hoy' ? hoy : sumarDias(hoy, 1);
	const { horario } = datos;
	const clases = horario?.clases.filter((c) => c.fecha === fecha) ?? [];
	const feriado = horario?.feriados[fecha];
	const proxima =
		horario &&
		proximaClase(
			horario.clases.filter((c) => !horario.feriados[c.fecha]),
			ahora
		);
	const pendientes = hayAvisos(datos, ahora);
	const hora = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;

	return (
		<Pantalla
			titulo={`Hola, ${primerNombre(datos.alumno.nombre)}`}
			sub={fechaEscrita(ahora)}
			refresco={refresco}
			derecha={
				<>
					<Circulo
						icono="bell"
						etiqueta={pendientes ? 'Avisos, tienes pendientes' : 'Avisos'}
						marca={pendientes}
						onPress={onAvisos}
					/>
					<Pressable
						onPress={onPerfil}
						style={({ pressed }) => pressed && s.presionado}
						accessibilityRole="button"
						accessibilityLabel="Perfil"
					>
						<Image
							source={foto ? { uri: foto } : SIN_FOTO[modo]}
							style={s.foto}
							accessibilityIgnoresInvertColors
						/>
					</Pressable>
				</>
			}
		>
			{proxima && <Proxima {...proxima} hoy={hoy} onPress={onHorario} />}

			<Grupo
				titulo="Horario"
				derecha={
					<Segmentos
						etiqueta="Día del horario"
						opciones={[
							['hoy', 'Hoy'],
							['manana', 'Mañana'],
						]}
						valor={dia}
						onCambiar={setDia}
					/>
				}
			>
				<Lista>
					{!horario ? (
						<Nota>Todavía no se pudo leer tu horario.</Nota>
					) : feriado ? (
						<Nota>{`Feriado: ${feriado}`}</Nota>
					) : (
						!clases.length && (
							<Nota>{`No tienes clases ${dia === 'hoy' ? 'hoy' : 'mañana'}.`}</Nota>
						)
					)}
					{clases.map((c, i) => {
						const terminada = c.fecha === hoy && c.fin <= hora;
						return (
							<FilaHora
								key={i}
								primera={!i && !feriado}
								horas={[c.inicio, c.fin]}
								titulo={tituloDe(c)}
								sub={`${lugarDe(c)}${terminada ? '. Terminó' : ''}`}
								terminada={terminada}
								onPress={onHorario}
							/>
						);
					})}
					<Linea />
					<Pressable
						onPress={onHorario}
						style={({ pressed }) => [s.completo, pressed && s.presionado]}
						accessibilityRole="button"
					>
						<Icono n="calendar-blank" color={C.rojo} />
						<T l="cuerpoFuerte" c="rojo">
							Ver horario completo
						</T>
					</Pressable>
				</Lista>
			</Grupo>

			<Entregas datos={datos} ahora={ahora} onCurso={onCurso} />

			{pendientes && (
				<Grupo titulo="Avisos" accion="Ver todos" onAccion={onAvisos}>
					<FilasAvisos
						datos={datos}
						ahora={ahora}
						tope={2}
						onPagina={onPagina}
						onCursos={onCursos}
						onServicios={onServicios}
					/>
				</Grupo>
			)}

			<Grupo titulo="Accesos rápidos">
				<View style={s.accesos}>
					<Cuadro
						icono="laptop"
						nombre="Aula virtual"
						onPress={() => onPagina(AULA_VIRTUAL)}
					/>
					<Cuadro icono="globe" nombre="Explora UPC" onPress={() => onPagina(EXPLORA)} />
					<Cuadro
						icono="buildings"
						nombre="Portal del Estudiante"
						onPress={() => onPagina(PORTAL_ESTUDIANTE)}
					/>
				</View>
			</Grupo>
		</Pantalla>
	);
}

function Nota({ children }: { children: string }) {
	const { s } = useEstilos(estilos);
	return (
		<T c="suave" style={s.nota}>
			{children}
		</T>
	);
}

function Proxima({
	clase,
	faltan,
	hoy,
	onPress,
}: {
	clase: Clase;
	faltan: number | null;
	hoy: string;
	onPress: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const enCurso = faltan !== null && faltan <= 0;
	const [antes, grande] = enCurso
		? ['Termina a las', clase.fin]
		: faltan !== null
			? ['Empieza en', enTiempo(faltan)]
			: ['Empieza', clase.fecha === sumarDias(hoy, 1) ? 'Mañana' : fechaCorta(clase.fecha)];
	return (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [s.proxima, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityHint="Abre el horario completo"
		>
			<Image
				source={require('../assets/logo-upc.png')}
				style={s.marcaAgua}
				tintColor={C.sobreBoton}
				importantForAccessibility="no"
			/>
			<T l="detalleFuerte" c="sobreBoton">
				{clase.examen
					? enCurso
						? 'Examen en curso'
						: 'Próximo examen'
					: enCurso
						? 'Clase en curso'
						: 'Próxima clase'}
			</T>
			<View style={s.g2}>
				<T l="pantalla" c="sobreBoton">
					{tituloDe(clase)}
				</T>
				<T c="sobreBoton">
					{clase.aula && 'Aula '}
					{lugarDe(clase)}
				</T>
			</View>
			<View style={s.proximaPie}>
				<View style={s.proximaTiempo}>
					<T l="detalle" c="sobreBoton">
						{antes}
					</T>
					<T l="cifraGrande" c="sobreBoton">
						{grande}
					</T>
				</View>
				<T l="hora" c="sobreBoton">
					{clase.inicio} a {clase.fin}
				</T>
			</View>
		</Pressable>
	);
}
/** "Lun 21": lo que cabe en grande. */
const fechaCorta = (iso: string) => {
	const d = deIso(iso);
	return `${['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d.getDay()]} ${d.getDate()}`;
};

function Entregas({ datos, ahora, onCurso }: Pick<Props, 'datos' | 'onCurso'> & { ahora: Date }) {
	const [todas, setTodas] = useState(false);
	// Va en silencio: si Microsoft pide algo, no tapa Inicio con su página.
	const { guardado, leyendo, error, leer, lector } = useLectura({
		alumno: datos.alumno,
		de: 'entregas',
		guion: LEER_ENTREGAS,
		convertir: aEntregas,
		enSilencio: true,
	});
	// Al llegar entregas nuevas, se programan sus avisos.
	useEffect(() => void programarAvisos(datos), [datos, guardado]);
	const entregas = guardado?.datos.filter((x) => Date.parse(x.vence) > ahora.getTime()) ?? [];
	return (
		<Grupo
			titulo="Entregas cercanas"
			accion={
				entregas.length > ENTREGAS_A_LA_VISTA
					? todas
						? 'Ver menos'
						: 'Ver todas'
					: undefined
			}
			onAccion={() => setTodas(!todas)}
		>
			{entregas.length > 0 ? (
				<Lista>
					{entregas.slice(0, todas ? undefined : ENTREGAS_A_LA_VISTA).map((x, i) => {
						const cerca = Date.parse(x.vence) - ahora.getTime() < 48 * 3600_000;
						const { idCurso } = x;
						return (
							<Fila
								key={i}
								primera={!i}
								icono={
									/grupal|grupo/i.test(x.nombre)
										? 'users-three'
										: /cuestionario|control|test|quiz/i.test(x.nombre)
											? 'list-checks'
											: 'file-text'
								}
								titulo={x.nombre}
								sub={x.curso}
								derecha={
									<Etiqueta
										texto={plazo(x.vence, ahora)}
										tono={cerca ? 'ambar' : 'suave'}
									/>
								}
								onPress={
									idCurso
										? () =>
												onCurso({
													id: idCurso,
													nombre: x.curso ?? 'Curso',
													detalle: '',
													grupo: 'Este ciclo',
												})
										: undefined
								}
							/>
						);
					})}
				</Lista>
			) : leyendo ? (
				<Vacio>Buscando tus entregas…</Vacio>
			) : error ? (
				<Lista>
					<Fila
						primera
						icono="arrows-clockwise"
						titulo="No se pudieron leer tus entregas"
						sub={`${error} Toca para reintentar.`}
						onPress={leer}
					/>
				</Lista>
			) : (
				<Vacio>No tienes entregas en las próximas semanas.</Vacio>
			)}
			{lector}
		</Grupo>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		presionado: { opacity: 0.7 },
		g2: { gap: 2 },
		foto: {
			width: 48,
			height: 48,
			borderRadius: 24,
			backgroundColor: C.lila,
			resizeMode: 'cover',
		},
		proxima: {
			backgroundColor: C.boton,
			borderRadius: 20,
			padding: 20,
			gap: 14,
			overflow: 'hidden',
		},
		marcaAgua: {
			position: 'absolute',
			right: -36,
			top: -18,
			width: 190,
			height: 190,
			opacity: 0.16,
		},
		proximaPie: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			alignItems: 'flex-end',
			columnGap: 12,
		},
		proximaTiempo: { flexGrow: 1 },
		completo: {
			flexDirection: 'row',
			alignItems: 'center',
			justifyContent: 'center',
			gap: 8,
			minHeight: 56,
		},
		nota: { paddingVertical: 18 },
		accesos: { flexDirection: 'row', gap: 10 },
	})
);
