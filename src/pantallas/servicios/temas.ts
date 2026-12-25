import type { NombreIcono } from '../../diseno/glifos.ts';
import type { NombreTono } from '../../diseno/tonos';
import type { Servicio } from '../../upc/ciclo.ts';
import { PORTAL } from '../../upc/miupc.ts';
import { conIconos, masServicios, pagina } from './iconosServicio.ts';

const WEB = 'https://www.upc.edu.pe';
const VIDA = `${WEB}/servicios/vida-universitaria`;
const ORIENTACION = `${WEB}/servicios/orientacion-psicopedagogica`;
const BECAS = `${WEB}/servicios/becas-creditos-y-cobranzas`;
const CONTACTO = `${WEB}/servicios/contacto-para-alumnos-upc`;
const BIBLIOTECA = 'https://biblioteca.upc.edu.pe';
const EXPLORA = 'https://explora.upc.edu.pe';

type Propio = [NombreIcono, nombre: string, url: string];
type Tema = {
	id: string;
	nombre: string;
	icono: NombreIcono;
	tono: NombreTono;
	/** Los de la lista personal de Mi UPC que van aquí, por su nombre o su dirección. */
	suyos?: RegExp;
	/** Los que la UPC ofrece en sus páginas y no pone en esa lista. Revisados el 24/12/2026. */
	propios: Propio[];
};
/** Un servicio va en el primer tema que lo reconoce; si ninguno, en el último. */
const RECONOCE: IdTema[] = [
	'ingles',
	'apoyo',
	'biblioteca',
	'becas',
	'trabajo',
	'laboratorios',
	'tramites',
	'deportes',
	'salud',
	'vida',
	'noticias',
];
export type IdTema =
	| 'vida'
	| 'deportes'
	| 'biblioteca'
	| 'apoyo'
	| 'salud'
	| 'tramites'
	| 'trabajo'
	| 'laboratorios'
	| 'ingles'
	| 'becas'
	| 'noticias'
	| 'ayuda';
const TEMAS: (Tema & { id: IdTema })[] = [
	{
		id: 'vida',
		nombre: 'Vida universitaria',
		icono: 'confetti',
		tono: 'rosa',
		suyos: /vida.universitaria|cultur|extraacad/i,
		propios: [
			['mask-happy', 'Talleres extraacadémicos', `${VIDA}/talleres/`],
			['hand-heart', 'Voluntariado', `${VIDA}/voluntariado/`],
			['book-open-text', 'Clubes UPC', `${VIDA}/clubes-upc/`],
			['users-four', 'Grupos UPC', `${VIDA}/grupos-upc/`],
			['microphone-stage', 'Elencos UPC', `${VIDA}/elencos-upc/`],
			['music-notes', 'Viernes Culturales', `${VIDA}/viernes-culturales/`],
			['trophy', 'Semana Universitaria', `${VIDA}/semana-universitaria/`],
			[
				'stamp',
				'Pasaporte cultural',
				`${VIDA}/pasaporte-de-actividades-culturales-modalidad-semipresencial/`,
			],
			['paint-brush', 'UPC Cultural', 'https://cultural.upc.edu.pe/'],
			[
				'calendar-star',
				'Agenda de actividades',
				'https://blogs.upc.edu.pe/vida-universitaria/',
			],
			['leaf', 'Sostenibilidad', `${WEB}/nosotros/sostenibilidad-responsabilidad-social/`],
		],
	},
	{
		id: 'deportes',
		nombre: 'Deportes',
		icono: 'soccer-ball',
		tono: 'verde',
		suyos: /deport|cancha|gimnas/i,
		propios: [
			[
				'calendar-check',
				'Reservar una cancha',
				`${PORTAL}/crear-reserva-espacios-deportivos`,
			],
			['person-simple-run', 'Espacios deportivos', `${VIDA}/espacios-deportivos/`],
			['medal', 'Selecciones y becas deportivas', `${VIDA}/deportes-upc/soyalumnoupc/`],
		],
	},
	{
		id: 'biblioteca',
		nombre: 'Biblioteca',
		icono: 'books',
		tono: 'indigo',
		suyos: /bibli|librer[ií]a|editorial/i,
		propios: [
			['magnifying-glass', 'Buscar un libro', 'https://catalogo.upc.edu.pe'],
			['book-bookmark', 'Préstamo de libros', `${BIBLIOTECA}/portal/prestamolibro`],
			['device-mobile', 'Préstamo de iPads', `${BIBLIOTECA}/portal/prestamoipad`],
			['database', 'Bases de datos y revistas', `${BIBLIOTECA}/az.php`],
			['signpost', 'Guías por carrera', `${BIBLIOTECA}/guiastematicas`],
			['graduation-cap', 'Tesis de la UPC', 'https://repositorioacademico.upc.edu.pe/'],
			['lightbulb', 'Sala Creativa', `${BIBLIOTECA}/portal/salacreativa`],
			['cube', 'Zona de realidad virtual', `${BIBLIOTECA}/portal/zonavr`],
			['scan', 'Digitalizar documentos', `${BIBLIOTECA}/portal/digitalizacion-de-documentos`],
			['wheelchair', 'Servicios inclusivos', `${BIBLIOTECA}/servicios-inclusivos`],
			['headphones', 'Podcast', `${BIBLIOTECA}/podcast`],
			[
				'monitor-play',
				'Tutoriales de la biblioteca',
				`${BIBLIOTECA}/tutoriales-y-guias-de-acceso`,
			],
			['clock', 'Horarios de la biblioteca', `${BIBLIOTECA}/portal/horario`],
		],
	},
	{
		id: 'apoyo',
		nombre: 'Apoyo en tus estudios',
		icono: 'chalkboard-teacher',
		tono: 'turquesa',
		suyos: /similitud|asesor[ií]a especializada|riesgo acad|\bapa\b|tesis|turnitin|tutor[ií]a/i,
		propios: [
			['student', 'Tutorías gratuitas', `${EXPLORA}/79947-otros/como-reservo-una-tutoria`],
			[
				'users-three',
				'Equipo académico de tu campus',
				`${WEB}/servicios/equipos-academicos-de-campus/`,
			],
			['shield-check', 'Turnitin', `${BIBLIOTECA}/turnitin`],
			[
				'article',
				'Plantilla de tesis',
				`${BIBLIOTECA}/plantilla-de-tesis/portal/plantilla-de-tesis`,
			],
			['video-camera', 'Sustentación virtual', `${BIBLIOTECA}/sustentacion-virtual`],
			['strategy', 'Casos de estudio', `${BIBLIOTECA}/centro-de-casos-de-estudio`],
		],
	},
	{
		id: 'salud',
		nombre: 'Salud y bienestar',
		icono: 'heart',
		tono: 'cereza',
		suyos: /psico|salud|bienestar|m[eé]dic|t[oó]pico|seguro/i,
		propios: [
			[
				'stethoscope',
				'Centro Universitario de Salud',
				`${WEB}/centro-universitario-de-salud-upc/`,
			],
			['first-aid-kit', 'Seguro contra accidentes', `${EXPLORA}/79846-seguros`],
			[
				'chat-circle-dots',
				'Orientación individual',
				`${ORIENTACION}/servicios-atencion-individual/`,
			],
			['handshake', 'Orientación en grupo', `${ORIENTACION}/servicios-atencion-grupal/`],
			['heartbeat', 'Universidad cardiosegura', `${WEB}/servicios/universidad-cardiosegura/`],
		],
	},
	{
		id: 'tramites',
		nombre: 'Matrícula y trámites',
		icono: 'file-text',
		tono: 'azul',
		suyos: /convalida|traslado|desaprobado|tr[aá]mite|matr[ií]cula|documento|delegad/i,
		propios: [
			['note-pencil', 'Guía de matrícula', `${PORTAL}/matricula-pregrado/`],
			['list-checks', 'Estado de tus trámites', `${PORTAL}/estado-tramites`],
			['robot', 'Asistente de trámites', `${PORTAL}/tramites/asistente-ia?chat=true`],
			['monitor-play', 'Tutoriales de trámites', `${WEB}/servicios/tutoriales-de-tramites/`],
			['folder-open', 'Documentos', `${PORTAL}/repositorio-documento`],
			['identification-card', 'Carné universitario', `${EXPLORA}/79207-carne-universitario`],
			['megaphone', 'Acreditación de delegados', `${PORTAL}/acreditacion-delegados`],
		],
	},
	{
		id: 'trabajo',
		nombre: 'Trabajo e intercambio',
		icono: 'briefcase',
		tono: 'naranja',
		suyos: /trabajo|emple[oa]|laboral|pr[aá]cticas|internacional|intercambio/i,
		propios: [
			['identification-badge', 'Trabajar en la UPC como alumno', `${VIDA}/alumnos-de-apoyo/`],
			['globe-hemisphere-west', 'UPC Internacional', 'https://internacional.upc.edu.pe/'],
			['graduation-cap', 'UPC Alumni', 'https://noticias.upc.edu.pe/alumni/'],
		],
	},
	{
		id: 'laboratorios',
		nombre: 'Laboratorios y equipos',
		icono: 'flask',
		tono: 'oliva',
		suyos: /laborator|equipos? |reserva|software|licencia/i,
		propios: [
			[
				'microscope',
				'Reservar un laboratorio',
				`${PORTAL}/crear-reserva-laboratorio-especializado`,
			],
			['calendar-check', 'Otras reservas', `${PORTAL}/otras-reservas`],
			['chalkboard', 'Aulas y laboratorios', `${CONTACTO}/aulas-y-laboratorios/`],
			['cloud-arrow-down', 'Licencias de programas', `${EXPLORA}/licencias-programas`],
			['microsoft-outlook-logo', 'Correo UPC', 'https://outlook.cloud.microsoft/mail/'],
		],
	},
	{
		id: 'ingles',
		nombre: 'Inglés',
		icono: 'translate',
		tono: 'violeta',
		suyos: /ingl[eé]s|wetalk/i,
		propios: [
			['certificate', 'Convalidar inglés', `${WEB}/ingles-en-la-upc/convalidacion/`],
			['calendar-blank', 'Cronograma de inglés', `${WEB}/ingles-en-la-upc/cronograma/`],
		],
	},
	{
		id: 'becas',
		nombre: 'Becas y pensiones',
		icono: 'money',
		tono: 'dorado',
		suyos: /beca|pensi|financ|factura/i,
		propios: [
			['scales', 'Política de pensiones', `${BECAS}/politica-de-pensiones/`],
			['bank', 'Dónde y cómo pagar', `${BECAS}/sistema-de-pago-upc/`],
			['coins', 'Financiamiento externo', `${BECAS}/programa-de-financiamiento-externo/`],
			['invoice', 'Facturación', `${PORTAL}/facturacion-pregrado`],
			['crown', 'Grupo de Excelencia Académica', `${EXPLORA}/79847-gea`],
			['question', 'Dudas sobre becas y pagos', `${BECAS}/preguntas-frecuentes/`],
		],
	},
	{
		id: 'noticias',
		nombre: 'Noticias',
		icono: 'newspaper',
		tono: 'verde',
		suyos: /yammer|noticia|comunicado|novedad/i,
		propios: [
			['megaphone', 'Comunicados', `${PORTAL}/comunicados`],
			['newspaper', 'Noticias', `${PORTAL}/noticias`],
			['sparkle', 'Novedades', `${PORTAL}/novedades`],
			['globe', 'Blog de noticias UPC', 'https://noticias.upc.edu.pe/'],
		],
	},
	{
		id: 'ayuda',
		nombre: 'Ayuda y reglamentos',
		icono: 'lifebuoy',
		tono: 'rosa',
		propios: [
			['headset', 'Contacto para alumnos', `${CONTACTO}/`],
			['clock', 'Horarios de atención', `${CONTACTO}/horarios-de-atencion/`],
			['scroll', 'Reglamentos', 'https://sica.upc.edu.pe/publico/reglamentos-upc'],
			['shield-star', 'Prevención del hostigamiento', `${WEB}/landings/prevencion-hs/`],
			['fork-knife', 'Cafeterías', `${EXPLORA}/77791-cafeterias-y-dispensadoras`],
		],
	},
];

/** Todos los servicios que no se ven en la pantalla de Servicios, repartidos en temas y sin repetir ninguno. */
export function porTemas(deLaUpc?: Servicio[]) {
	const { vistos, otros } = masServicios(deLaUpc);
	const usadas = new Set([...vistos, ...otros].map((x) => pagina(x.url)));
	const temaDe = ({ nombre, url }: Servicio) =>
		RECONOCE.find((id) => TEMAS.find((t) => t.id === id)?.suyos?.test(`${nombre} ${url}`)) ??
		'ayuda';
	return TEMAS.map(({ propios, suyos: _, ...tema }) => ({
		...tema,
		servicios: conIconos([
			...otros.filter((x) => temaDe(x) === tema.id),
			...propios
				.filter(([, , url]) => !usadas.has(pagina(url)))
				.map(([icono, nombre, url]) => ({ icono, nombre, url })),
		]),
	}));
}
