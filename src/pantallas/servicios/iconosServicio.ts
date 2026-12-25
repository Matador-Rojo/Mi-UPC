import { type NombreIcono } from '../../diseno/glifos.ts';
import type { NombreTono } from '../../diseno/tonos';
import { mismoCurso, type Servicio } from '../../upc/ciclo.ts';
import {
	AULA_VIRTUAL,
	BUSES,
	COMPROBANTES,
	EXPLORA,
	MAS_SERVICIOS,
	PAGOS,
	PORTAL_ESTUDIANTE,
	RESERVAS,
	TRAMITES,
} from '../../upc/enlaces.ts';

const REGLAS: [NombreIcono, RegExp][] = [
	['laptop', /aula virtual|blackboard/i],
	['books', /bibliotec|centro de informaci/i],
	['shopping-bag', /tienda|merch/i],
	['compass', /explora/i],
	['buildings', /portal/i],
	['envelope-simple', /correo|outlook|gmail/i],
	['briefcase', /empleab|bolsa de trabajo|laboral|pr[aá]cticas|carrera profesional/i],
	['airplane-tilt', /internacional|intercambio|movilidad|viaj/i],
	['first-aid', /m[eé]dic|t[oó]pico|enfermer|seguro|accidente/i],
	['heart', /bienestar|psicol|orientaci[oó]n|emocional|consejer/i],
	['soccer-ball', /deport|gimnas|fitness/i],
	['confetti', /extraacad|actividades|evento|cultura/i],
	['chalkboard-teacher', /tutor|asesor|refuerzo|reforzamiento/i],
	['translate', /ingl[eé]s|idioma|language/i],
	['scales', /defensor|reglament|normas|denuncia|hostigamiento/i],
	['headset', /soporte|mesa de ayuda|help|contacto|atenci[oó]n/i],
	['microsoft-teams-logo', /teams/i],
	['microsoft-word-logo', /office|microsoft|365/i],
	['cloud-arrow-down', /software|descarga|licencia|adobe|autodesk/i],
	['printer', /impres|imprim|copias/i],
	['users-three', /cub[ií]culo|salas? de estudio/i],
	['calendar-check', /reserva|cita/i],
	['lockers', /locker|casillero/i],
	['bus', /\bbus|transporte/i],
	['car', /estacionamiento|cochera|parking|veh[ií]culo/i],
	['fork-knife', /cafeter|comedor|alimenta/i],
	['credit-card', /pago|pensi[oó]n|cuota/i],
	['invoice', /comprobante|boleta|factura/i],
	['money', /beca|financ|cr[eé]dito|recategoriz/i],
	['file-text', /tr[aá]mite|constancia|solicitud/i],
	['certificate', /certific|t[ií]tulo|grado|diploma/i],
	['note-pencil', /matr[ií]cula|inscripci/i],
	['magnifying-glass', /investiga|tesis|repositorio/i],
	['seal-check', /turnitin|originalidad|integridad/i],
	['presentation-chart', /linkedin|coursera|curso|capacita|learning|taller/i],
	['microphone', /podcast|radio/i],
	['newspaper', /noticia|bolet[ií]n|revista|blog/i],
	['user-list', /delegad|representante|directorio/i],
	['identification-card', /carn[eé]|\btiu\b|credencial/i],
	['hand-heart', /volunt|responsabilidad social|inclusi/i],
	['rocket-launch', /emprend|start ?up|innova/i],
	['ticket', /beneficio|descuento|convenio|club/i],
	['trophy', /concurso|premio|reto/i],
	['chat-text', /encuesta|opini|sugerencia|experiencia/i],
	['student', /alumni|egresad|graduad/i],
	['map-trifold', /mapa|campus|sede/i],
	['lifebuoy', /emergencia|seguridad/i],
	['question', /ayuda|pregunta|faq/i],
];
/** Para los que no coinciden con nada o cuando el suyo ya lo tomó otro. */
const LIBRES: NombreIcono[] = [
	'star',
	'sparkle',
	'lightbulb',
	'globe-hemisphere-west',
	'book-bookmark',
	'flag',
	'gift',
	'key',
	'planet',
	'cube',
	'signpost',
	'notebook',
	'chats-teardrop',
	'bicycle',
	'coffee',
	'tree',
	'video-camera',
	'medal',
	'push-pin',
	'users-four',
	'handbag',
	'wallet',
	'stamp',
	'chart-donut',
	'shield-star',
	'hands-clapping',
	'clipboard-text',
	'chalkboard',
	'asterisk',
];
/** En este orden, dos vecinos nunca se parecen: ni en la lista ni en las dos filas de cuatro. */
const TONOS: NombreTono[] = [
	'indigo',
	'naranja',
	'verde',
	'rosa',
	'dorado',
	'azul',
	'cereza',
	'turquesa',
	'violeta',
	'oliva',
];

/** El ícono de cada servicio, sin repetir ninguno en la lista. Quien ya trae el suyo se lo queda. */
export function conIconos(servicios: (Servicio & { icono?: NombreIcono })[]) {
	const usados = new Set<NombreIcono>();
	for (const { icono } of servicios) if (icono) usados.add(icono);
	const propio = servicios.map(({ nombre, icono: elegido }) => {
		if (elegido) return elegido;
		const icono = REGLAS.find(([n, r]) => r.test(nombre) && !usados.has(n))?.[0];
		if (icono) usados.add(icono);
		return icono;
	});
	const libres = [...LIBRES, ...REGLAS.map(([n]) => n)].filter((n) => !usados.has(n));
	let siguiente = 0;
	return servicios.map((x, i) => ({
		...x,
		icono: propio[i] ?? libres[siguiente++ % libres.length],
		tono: TONOS[i % TONOS.length],
	}));
}

export const pagina = (url: string) => url.replace(/\/+$/, '').toLowerCase();
/** Lo que ya tiene su propio sitio en la pantalla de Servicios, por su nombre o por la página que abre. */
const CON_SITIO =
	/aula virtual|blackboard|^(mis )?pagos$|comprobantes|^(mis )?tr[aá]mites$|cub[ií]culo|^(mis )?reservas$|\bbus(es)?\b/i;
const PAGINAS_CON_SITIO = [
	AULA_VIRTUAL,
	PAGOS,
	COMPROBANTES,
	TRAMITES,
	RESERVAS,
	BUSES,
	MAS_SERVICIOS,
].map((x) => pagina(x.url));
const PRIMERO = [/bibliotec|centro de informaci/i, /tienda/i, /explora/i, /portal/i];

/** Los ocho que se ven en Servicios y, aparte, los demás de la UPC. Ninguno sale dos veces. */
export function masServicios(deLaUpc: Servicio[] = []) {
	const unicos: Servicio[] = [];
	// Explora y el portal se conocen aunque la lista de la UPC no haya llegado.
	const propios = [EXPLORA, PORTAL_ESTUDIANTE].map((x) => ({ nombre: x.titulo, url: x.url }));
	for (const x of [...deLaUpc, ...propios])
		if (
			!CON_SITIO.test(x.nombre.trim()) &&
			!PAGINAS_CON_SITIO.includes(pagina(x.url)) &&
			!unicos.some((v) => mismoCurso(v.nombre, x.nombre))
		)
			unicos.push(x);
	const primeros = PRIMERO.flatMap((r) => unicos.find((x) => r.test(x.nombre)) ?? []);
	const todos = [...new Set([...primeros, ...unicos])];
	return { vistos: conIconos(todos.slice(0, 8)), otros: todos.slice(8) };
}
