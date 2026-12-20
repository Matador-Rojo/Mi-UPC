import { ENTRAR_AULA } from './blackboard';
import { PORTAL } from './miupc';
import { type Pagina } from './Perfil';

// Páginas oficiales de la UPC. Todas se abren dentro de la app.
const enlace = (titulo: string, url: string): Pagina => ({ titulo, url });
export const AULA_VIRTUAL = enlace('Aula virtual', ENTRAR_AULA);
export const EXPLORA = enlace('Explora UPC', 'https://explora.upc.edu.pe/');
export const PORTAL_ESTUDIANTE = enlace('Portal del Estudiante', PORTAL);
export const PAGOS = enlace('Pagos', `${PORTAL}/mis-pagos`);
export const COMPROBANTES = enlace('Comprobantes', `${PORTAL}/comprobantes-electronicos`);
export const MAS_SERVICIOS = enlace('Servicios', `${PORTAL}/mas-servicios`);
export const TRAMITES = enlace('Trámites', `${PORTAL}/listado-tramites`);
export const RESERVAS = enlace('Reservas', `${PORTAL}/mis-reservas`);
export const MALLA = enlace('Malla curricular', `${PORTAL}/malla-curricular`);
export const BUSES = enlace('Buses', 'https://www.upc.edu.pe/servicios/servicio-de-buses/');
export const MAPA_LICENCIA = enlace('OpenStreetMap', 'https://www.openstreetmap.org/copyright');

export const SEDES = ['Monterrico', 'Villa', 'San Miguel', 'San Isidro'];
export const paginaSede = (sede: string) =>
	enlace(
		`Campus ${sede}`,
		`https://www.upc.edu.pe/nosotros/campus/campus-${sede.toLowerCase().replace(' ', '-')}/`
	);
