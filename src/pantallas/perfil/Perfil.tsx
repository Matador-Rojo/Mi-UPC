import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { type Ajustes } from '../../app/useAjustes';
import { type Sesion } from '../../app/useSesion';
import { type Actualizaciones } from '../../app/useActualizaciones';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Fila, Grupo, Lista } from '../../diseno/piezas';
import { T } from '../../diseno/Texto';
import { formatearTamano } from '../../telefono/actualizador';
import { nombreIcono } from '../../telefono/iconos';
import { leerIconoGuardado } from '../../telefono/iconosNativo';
import { type Datos } from '../../upc/datosLocales';
import { cuando } from '../../upc/miupc';
import { type Pagina } from '../../web/PaginaWeb';
import { AjustesAvisos } from './AjustesAvisos';
import { Ayuda } from './Ayuda';
import { BorrarDatos } from './BorrarDatos';
import { CambiarFoto } from './CambiarFoto';
import { IconoApp } from './IconoApp';
import { Identidad } from './Identidad';
import { RegistroEventos } from './RegistroEventos';
import { SelectorTema } from './SelectorTema';

type Vista = 'icono' | 'foto' | 'registro';

/** Quién eres, cómo se ve la app y a quién pedir ayuda. */
export function Perfil({
	datos,
	foto,
	ajustes,
	actualizaciones,
	onPagina,
	onSalir,
	onVolver,
}: {
	datos: Datos;
	foto: Sesion['foto'];
	ajustes: Ajustes;
	actualizaciones: Actualizaciones;
	onPagina: (p: Pagina) => void;
	onSalir: () => void;
	onVolver: () => void;
}) {
	const [vista, setVista] = useState<Vista | null>(null);
	const cerrar = () => setVista(null);
	const [icono, setIcono] = useState(leerIconoGuardado);
	const dentro: Record<Vista, ReactNode> = {
		icono: <IconoApp actual={icono} onCambiar={setIcono} onVolver={cerrar} />,
		foto: (
			<CambiarFoto
				actual={foto.elegida}
				onCambiar={(nueva) => {
					foto.elegir(nueva);
					cerrar();
				}}
				onVolver={cerrar}
			/>
		),
		registro: <RegistroEventos onVolver={cerrar} />,
	};
	return (
		<View style={s.todo}>
			{/* Sigue puesto por debajo para volver al mismo sitio. */}
			<View style={[s.todo, vista && s.tapado]}>
				<Subpantalla titulo="Perfil" onVolver={onVolver}>
					<Identidad alumno={datos.alumno} foto={foto.foto} />
					<AjustesAvisos datos={datos} />
					<Grupo titulo="Tema">
						<SelectorTema tema={ajustes.tema} onTema={ajustes.onTema} />
					</Grupo>
					<Grupo titulo="Ajustes">
						<Lista>
							<Fila
								icono="palette"
								tono="rosa"
								titulo="Ícono de la app"
								sub={nombreIcono(icono)}
								onPress={() => setVista('icono')}
							/>
							<Fila
								dibujo="copo"
								tono="azul"
								titulo="Modo navideño"
								sub={ajustes.navidad ? 'Activado' : 'Desactivado'}
								activo={ajustes.navidad}
								onPress={() => ajustes.onNavidad(!ajustes.navidad)}
							/>
							<Fila
								icono="clock"
								tono="indigo"
								titulo="Animaciones"
								sub={ajustes.animaciones ? 'Activadas' : 'Desactivadas'}
								activo={ajustes.animaciones}
								onPress={() => ajustes.onAnimaciones(!ajustes.animaciones)}
							/>
							<Fila
								icono="camera"
								tono="azul"
								titulo="Foto del TIU"
								sub={
									foto.elegida
										? 'La que elegiste tú'
										: foto.foto
											? 'La aprobada por la UPC'
											: (foto.aviso ?? 'Todavía sin foto')
								}
								onPress={() => setVista('foto')}
							/>
							<FilaActualizar {...actualizaciones} />
						</Lista>
					</Grupo>
					<Ayuda
						version={actualizaciones.version}
						onPagina={onPagina}
						onRegistro={() => setVista('registro')}
					/>
					<View style={s.final}>
						<Boton
							tipo="suave"
							icono="sign-out"
							texto="Cerrar sesión"
							onPress={onSalir}
						/>
						<BorrarDatos />
						<T l="detalle" c="suave" style={s.centro}>
							Datos de Mi UPC actualizados {cuando(datos.comprobado)}
						</T>
					</View>
				</Subpantalla>
			</View>
			{vista && dentro[vista]}
		</View>
	);
}

function FilaActualizar({ version, nueva, buscando, progreso, buscar, instalar }: Actualizaciones) {
	const ocupada = buscando || progreso !== null;
	const tamano = nueva && formatearTamano(nueva.tamano);
	const estado =
		progreso !== null
			? `Descargando y verificando… ${progreso}%`
			: buscando
				? 'Buscando actualizaciones…'
				: nueva
					? `Nueva versión ${nueva.version}${tamano ? ` (${tamano})` : ''}`
					: `Versión ${version}. Toca para buscar`;
	return (
		<Fila
			icono="arrows-clockwise"
			tono="verde"
			titulo="Actualizaciones"
			sub={estado}
			derecha={
				nueva && !ocupada ? (
					<T l="detalleFuerte" c="enlace">
						Instalar
					</T>
				) : undefined
			}
			onPress={ocupada ? undefined : nueva ? instalar : buscar}
		/>
	);
}

const s = StyleSheet.create({
	todo: { flex: 1 },
	tapado: { display: 'none' },
	final: { gap: 6 },
	centro: { textAlign: 'center', marginTop: 6 },
});
