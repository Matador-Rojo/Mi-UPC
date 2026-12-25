import { avisar } from '../diseno/Dialogos';
import { Calendario } from '../pantallas/academico/Calendario';
import { Historial } from '../pantallas/academico/Historial';
import { Malla } from '../pantallas/academico/Malla';
import { Requisitos } from '../pantallas/academico/Requisitos';
import { Contenido } from '../pantallas/cursos/Contenido';
import { Horario } from '../pantallas/horario/Horario';
import { Avisos } from '../pantallas/inicio/Avisos';
import { Perfil } from '../pantallas/perfil/Perfil';
import { Tutoriales } from '../pantallas/perfil/Tutoriales';
import { Versiones } from '../pantallas/perfil/Versiones';
import { Catalogo, TemaDeServicios } from '../pantallas/servicios/Catalogo';
import { Descuentos } from '../pantallas/servicios/Descuentos';
import { ComoLlegar } from '../pantallas/servicios/Sede';
import { type IdGuia } from '../guias/guias';
import { type Datos } from '../upc/datosLocales';
import { PaginaWeb } from '../web/PaginaWeb';
import { type Actualizaciones } from './useActualizaciones';
import { type Ajustes } from './useAjustes';
import { type Encima, type Navegacion } from './useNavegacion';
import { type Sesion } from './useSesion';

/** La pantalla que se abrió encima de una sección. El TIU va aparte, en `Aplicacion.tsx`. */
export function Abierto({
	que,
	datos,
	sesion,
	ajustes,
	actualizaciones,
	navegacion: { abrir, volver, irA },
	onTutorial,
}: {
	que: Exclude<Encima, 'TIU'>;
	datos: Datos;
	sesion: Sesion;
	ajustes: Ajustes;
	actualizaciones: Actualizaciones;
	navegacion: Navegacion;
	onTutorial: (id: IdGuia) => void;
}) {
	const { ciclo } = datos;
	switch (que) {
		case 'Perfil':
			return (
				<Perfil
					datos={datos}
					cargando={sesion.refresco.cargando}
					foto={sesion.foto}
					ajustes={ajustes}
					actualizaciones={actualizaciones}
					onPagina={abrir}
					onTutoriales={() => abrir('Tutoriales')}
					onSalir={() =>
						confirmarSalida(() => {
							irA('Inicio');
							sesion.salir();
						})
					}
					onVolver={volver}
				/>
			);
		case 'Horario':
		case 'Semana':
			return (
				<Horario
					vistaInicial={que === 'Semana' ? 'semana' : 'dia'}
					datos={datos.horario}
					cursos={ciclo?.cursos}
					refresco={sesion.refresco}
					onCurso={(nombre) => irA('Cursos', nombre)}
					onVolver={volver}
				/>
			);
		case 'Avisos':
			return (
				<Avisos
					datos={datos}
					onPagina={abrir}
					onCurso={(curso) => abrir({ curso })}
					onCursos={() => irA('Cursos')}
					onHorario={() => abrir('Horario')}
					onServicios={() => irA('Servicios')}
					onVolver={volver}
				/>
			);
		case 'Versiones':
			return <Versiones actualizaciones={actualizaciones} onVolver={volver} />;
		case 'Tutoriales':
			return <Tutoriales onEmpezar={onTutorial} onVolver={volver} />;
		case 'Cómo llegar':
			return <ComoLlegar datos={datos} onPagina={abrir} onVolver={volver} />;
		case 'Catálogo':
			return (
				<Catalogo
					servicios={ciclo?.servicios}
					onPagina={abrir}
					onTema={(tema) => abrir({ tema })}
					onDescuentos={() => abrir('Descuentos')}
					onVolver={volver}
				/>
			);
		case 'Descuentos':
			return <Descuentos onPagina={abrir} onVolver={volver} />;
		case 'Historial':
			return <Historial programas={datos.historial} onVolver={volver} />;
		case 'Malla':
			return <Malla datos={datos} onPagina={abrir} onVolver={volver} />;
		case 'Calendario':
			return <Calendario fechas={ciclo?.calendario} onVolver={volver} />;
		case 'Requisitos':
			return <Requisitos situacion={ciclo?.situacion} onVolver={volver} />;
	}
	if ('tema' in que)
		return (
			<TemaDeServicios
				id={que.tema}
				servicios={ciclo?.servicios}
				onPagina={abrir}
				onVolver={volver}
			/>
		);
	return 'curso' in que ? (
		<Contenido alumno={datos.alumno} curso={que.curso} onVolver={volver} />
	) : (
		<PaginaWeb {...que} codUsuario={datos.alumno.codUsuario} onVolver={volver} />
	);
}

const confirmarSalida = (onSalir: () => void) =>
	avisar(
		'¿Cerrar sesión?',
		'Se borrarán de este teléfono tus datos, notas y cursos. Tu correo y la foto de tu TIU quedarán guardados para cuando vuelvas.',
		[
			{ text: 'Cancelar', style: 'cancel' },
			{ text: 'Cerrar sesión', style: 'destructive', onPress: onSalir },
		]
	);
