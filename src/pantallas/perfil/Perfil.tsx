import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { type Ajustes } from '../../app/useAjustes';
import { type Sesion } from '../../app/useSesion';
import { type Actualizaciones } from '../../app/useActualizaciones';
import { Blanco } from '../../diseno/foco';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Fila, Grupo, Lista } from '../../diseno/piezas';
import { T } from '../../diseno/Texto';
import { contar, formatearTamano, leerNotas } from '../../telefono/actualizador';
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
import { Informar } from './Informar';
import { SelectorTema } from './SelectorTema';
import { Versiones } from './Versiones';

type Vista = 'icono' | 'foto' | 'informar' | 'versiones';

/** Quién eres, cómo se ve la app y a quién pedir ayuda. */
export function Perfil({
	datos,
	cargando,
	foto,
	ajustes,
	actualizaciones,
	onPagina,
	onTutoriales,
	onSalir,
	onVolver,
}: {
	datos: Datos;
	cargando: boolean;
	foto: Sesion['foto'];
	ajustes: Ajustes;
	actualizaciones: Actualizaciones;
	onPagina: (p: Pagina) => void;
	onTutoriales: () => void;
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
		informar: (
			<Informar version={actualizaciones.version} tema={ajustes.tema} onVolver={cerrar} />
		),
		versiones: <Versiones actualizaciones={actualizaciones} onVolver={cerrar} />,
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
							<Blanco n="foto-tiu">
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
							</Blanco>
							<Fila
								icono="signpost"
								tono="verde"
								titulo="Tutoriales"
								sub="Aprende a usar la app paso a paso"
								onPress={onTutoriales}
							/>
						</Lista>
					</Grupo>
					<Actualizar
						actualizaciones={actualizaciones}
						onVersiones={() => setVista('versiones')}
						onInformar={() => setVista('informar')}
					/>
					<Ayuda version={actualizaciones.version} onPagina={onPagina} />
					<View style={s.final}>
						<Boton
							tipo="suave"
							icono="sign-out"
							texto="Cerrar sesión"
							onPress={onSalir}
						/>
						<BorrarDatos />
						<T l="detalle" c="suave" style={s.centro}>
							{cargando
								? 'Actualizando tus datos…'
								: `Datos de Mi UPC actualizados ${cuando(datos.comprobado)}`}
						</T>
					</View>
				</Subpantalla>
			</View>
			{vista && dentro[vista]}
		</View>
	);
}

function Actualizar({
	actualizaciones: { version, nueva, buscando, progreso, lista, buscar },
	onVersiones,
	onInformar,
}: {
	actualizaciones: Actualizaciones;
	onVersiones: () => void;
	onInformar: () => void;
}) {
	return (
		<Grupo titulo="Actualizaciones">
			<Lista>
				<Fila
					icono={nueva ? 'cloud-arrow-down' : 'arrows-clockwise'}
					tono="verde"
					titulo={nueva ? `Ya salió la ${nueva.version}` : 'Buscar actualizaciones'}
					sub={
						progreso !== null
							? `Descargando… ${progreso}%`
							: lista
								? 'Lista para instalar'
								: buscando
									? 'Buscando…'
									: nueva
										? [
												contar([leerNotas(nueva.notas)]),
												formatearTamano(nueva.tamano),
											]
												.filter(Boolean)
												.join('. ')
										: `Tienes la versión ${version}`
					}
					onPress={nueva ? onVersiones : buscando ? undefined : buscar}
				/>
				<Fila
					icono="sparkle"
					tono="indigo"
					titulo="Versiones"
					sub="Qué trajo cada una"
					onPress={onVersiones}
				/>
				<Fila
					icono="chat-text"
					tono="naranja"
					titulo="Informar un problema"
					sub="O contarnos una idea"
					onPress={onInformar}
				/>
			</Lista>
		</Grupo>
	);
}

const s = StyleSheet.create({
	todo: { flex: 1 },
	tapado: { display: 'none' },
	final: { gap: 6 },
	centro: { textAlign: 'center', marginTop: 6 },
});
