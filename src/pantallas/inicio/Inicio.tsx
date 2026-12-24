import { useContext } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { type CursoAula } from '../../aula/blackboard';
import { Blanco } from '../../diseno/foco';
import { Pantalla, type Refresco } from '../../diseno/Pantalla';
import { Accesos, Grupo, Redondo } from '../../diseno/piezas';
import { enModos, esOscuro, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ConNavidad } from '../../navidad/ajuste';
import { Luces } from '../../navidad/Luces';
import { useAhora } from '../../telefono/useAhora';
import { cursosDeAhora, fechaEscrita, lugarDe, proximaClase, sinFeriados } from '../../upc/ciclo';
import { type Datos } from '../../upc/datosLocales';
import { AULA_VIRTUAL } from '../../upc/enlaces';
import { aIso } from '../../upc/miupc';
import { type Pagina } from '../../web/PaginaWeb';
import { type DetalleAcademico } from '../academico/Academico';
import { FilaClase, momentoDe } from '../horario/FilaClase';
import { SIN_FOTO } from '../perfil/CambiarFoto';
import { sinVer } from './Avisos';
import { AvisoSinInternet } from './AvisoSinInternet';
import { Pendientes } from './Pendientes';
import { Proxima } from './Proxima';

const primerNombre = (nombre: string) => {
	const n = nombre.split(' ')[0];
	return n[0] + n.slice(1).toLowerCase();
};

/** Lo de hoy de un vistazo: a qué aula ir, las clases que faltan y lo que está por vencer. */
export function Inicio({
	datos,
	foto,
	refresco,
	sinInternet,
	onPerfil,
	onAvisos,
	onHorario,
	onSemana,
	onComoLlegar,
	onServicios,
	onDetalle,
	onCurso,
	onPagina,
}: {
	datos: Datos;
	foto: string | null;
	refresco: Refresco;
	sinInternet: boolean;
	onPerfil: () => void;
	onAvisos: () => void;
	onHorario: () => void;
	onSemana: () => void;
	onComoLlegar: () => void;
	onServicios: () => void;
	onDetalle: (d: DetalleAcademico) => void;
	onCurso: (c: CursoAula) => void;
	onPagina: (p: Pagina) => void;
}) {
	const { modo, s } = useEstilos(estilos);
	const navidad = useContext(ConNavidad);
	const ahora = useAhora();
	const { horario } = datos;
	const hoy = aIso(ahora);
	const feriado = horario?.feriados[hoy];
	const clases = horario?.clases.filter((c) => c.fecha === hoy && (!feriado || c.examen)) ?? [];
	const abiertas = horario ? sinFeriados(horario) : [];
	const { terminado } = cursosDeAhora(datos, ahora);
	const nuevos = sinVer(datos, ahora);
	return (
		<Pantalla
			refresco={refresco}
			cabeza={
				<View style={s.saludo}>
					<Blanco n="foto">
						<Pressable
							onPress={onPerfil}
							style={({ pressed }) => pressed && s.presionado}
							accessibilityRole="button"
							accessibilityLabel="Perfil"
						>
							<Image
								source={
									foto
										? { uri: foto }
										: SIN_FOTO[esOscuro(modo) ? 'oscuro' : 'claro']
								}
								style={s.foto}
								accessibilityIgnoresInvertColors
							/>
						</Pressable>
					</Blanco>
					<View style={s.todo}>
						<T l="seccion" numberOfLines={1} accessibilityRole="header">
							Hola, {primerNombre(datos.alumno.nombre)}
						</T>
						<T l="detalle" c="suave">
							{fechaEscrita(ahora)}
						</T>
					</View>
					<Blanco n="campana">
						<Redondo
							icono="bell"
							aviso={nuevos > 0}
							etiqueta={nuevos ? `Avisos, ${nuevos} sin leer` : 'Avisos'}
							onPress={onAvisos}
						/>
					</Blanco>
				</View>
			}
		>
			{sinInternet && (
				<AvisoSinInternet
					comprobado={refresco.comprobado}
					onReintentar={refresco.onRefrescar}
				/>
			)}
			<Blanco n="proxima" style={s.proxima}>
				<Proxima
					horario={horario}
					ahora={ahora}
					terminado={terminado}
					cargando={refresco.cargando}
					onHorario={onHorario}
					onComoLlegar={onComoLlegar}
					onAula={() => onPagina(AULA_VIRTUAL)}
				/>
				{navidad && <Luces />}
			</Blanco>
			{/* Aula virtual, pagos y cubículos están en Servicios: aquí no se repiten. */}
			<Accesos
				accesos={[
					{
						icono: 'clock',
						nombre: 'Horario',
						tono: 'violeta',
						onPress: onHorario,
					},
					{
						icono: 'exam',
						nombre: 'Historial',
						tono: 'verde',
						onPress: () => onDetalle('Historial'),
					},
					{
						icono: 'tree-structure',
						nombre: 'Malla',
						tono: 'azul',
						onPress: () => onDetalle('Malla'),
					},
					{
						icono: 'calendar-star',
						nombre: 'Calendario',
						tono: 'naranja',
						onPress: () => onDetalle('Calendario'),
					},
				]}
			/>
			{clases.length > 0 && (
				<Grupo titulo="Tu día" accion="Ver semana" onAccion={onSemana}>
					<View style={s.dia}>
						{clases.map((c, i) => {
							const momento = momentoDe(c, ahora);
							return (
								<FilaClase
									key={i}
									clase={c}
									sub={
										momento === 'ahora'
											? `${c.aula ?? lugarDe(c)}, hasta las ${c.fin}`
											: lugarDe(c)
									}
									momento={momento}
									onPress={onHorario}
								/>
							);
						})}
					</View>
				</Grupo>
			)}
			<Pendientes
				datos={datos}
				ahora={ahora}
				acabo={!proximaClase(abiertas, ahora) && (terminado || abiertas.length > 0)}
				onCurso={onCurso}
				onServicios={onServicios}
			/>
		</Pantalla>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		presionado: { opacity: 0.65 },
		saludo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
		foto: {
			width: 48,
			height: 48,
			borderRadius: 24,
			backgroundColor: C.tarjeta,
			resizeMode: 'cover',
		},
		proxima: { marginTop: -8 },
		dia: { gap: 7 },
	})
);
