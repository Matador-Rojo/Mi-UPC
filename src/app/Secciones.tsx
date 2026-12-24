import { Academico } from '../pantallas/academico/Academico';
import { Cursos } from '../pantallas/cursos/Cursos';
import { Inicio } from '../pantallas/inicio/Inicio';
import { Servicios } from '../pantallas/servicios/Servicios';
import { type Datos } from '../upc/datosLocales';
import { type Navegacion } from './useNavegacion';
import { type Sesion } from './useSesion';

/** Las cuatro secciones del menú. */
export function Secciones({
	datos,
	sesion: { refresco, foto, falla, companeros, guardarClasesIngles },
	navegacion: { seccion, curso, setCurso, abrir, irA },
}: {
	datos: Datos;
	sesion: Sesion;
	navegacion: Navegacion;
}) {
	switch (seccion) {
		case 'Inicio':
			return (
				<Inicio
					datos={datos}
					foto={foto.foto}
					refresco={refresco}
					sinInternet={!!falla?.sinRed}
					onClasesIngles={guardarClasesIngles}
					onPerfil={() => abrir('Perfil')}
					onAvisos={() => abrir('Avisos')}
					onHorario={() => abrir('Horario')}
					onSemana={() => abrir('Semana')}
					onComoLlegar={() => abrir('Cómo llegar')}
					onServicios={() => irA('Servicios')}
					onDetalle={abrir}
					onCurso={(c) => abrir({ curso: c })}
					onPagina={abrir}
				/>
			);
		case 'Cursos':
			return (
				<Cursos
					datos={datos}
					refresco={refresco}
					elegido={curso}
					onElegir={setCurso}
					leerCompaneros={companeros}
					onContenido={(c) => abrir({ curso: c })}
				/>
			);
		case 'Académico':
			return <Academico datos={datos} refresco={refresco} onDetalle={abrir} />;
		case 'Servicios':
			return (
				<Servicios
					datos={datos}
					refresco={refresco}
					onPagina={abrir}
					onCatalogo={() => abrir('Catálogo')}
				/>
			);
	}
}
