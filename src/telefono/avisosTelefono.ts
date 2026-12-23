// Avisos que salen aunque la app esté cerrada. Los programa el propio teléfono: no pasan por ningún servidor.
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import Storage from './almacen';
import { conExamenes } from '../upc/ciclo';
import { entregasGuardadas, type Datos } from '../upc/datosLocales';
import { planAvisos, type Preferencias, type TipoAviso } from '../upc/planAvisos';
import { registrar } from './registro';

const CLAVE = 'avisos-telefono';
const APAGADOS: Preferencias = { clases: false, entregas: false, pagos: false };
const CANALES: Record<TipoAviso, string> = {
	clases: 'Clases y exámenes',
	entregas: 'Entregas',
	pagos: 'Pagos',
};
const CANAL_VERSION = 'version';

// Sin esto, un aviso que llega con la app abierta no se muestra.
Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldShowBanner: true,
		shouldShowList: true,
		shouldPlaySound: true,
		shouldSetBadge: false,
	}),
});

export function leerPreferencias(): Preferencias {
	try {
		return { ...APAGADOS, ...JSON.parse(Storage.getItemSync(CLAVE) ?? '{}') };
	} catch {
		return APAGADOS;
	}
}
export const guardarPreferencias = (p: Preferencias) =>
	Storage.setItemSync(CLAVE, JSON.stringify(p));

const crearCanales = async () => {
	if (Platform.OS !== 'android') return;
	for (const [id, name] of Object.entries(CANALES))
		await Notifications.setNotificationChannelAsync(id, {
			name,
			importance: id === 'clases' ? AndroidImportance.HIGH : AndroidImportance.DEFAULT,
		});
	await Notifications.setNotificationChannelAsync(CANAL_VERSION, {
		name: 'Versiones nuevas',
		importance: AndroidImportance.DEFAULT,
	});
};

export const tienePermiso = async () => (await Notifications.getPermissionsAsync()).granted;
/** Android muestra la pregunta solo si ya existe un canal. */
export async function pedirPermiso() {
	await crearCanales();
	return (await Notifications.requestPermissionsAsync()).granted;
}

async function programar(datos: Datos | null) {
	const quiere = leerPreferencias();
	const activo = datos && Object.values(quiere).some(Boolean) && (await tienePermiso());
	const plan = activo
		? planAvisos(
				{
					horario: conExamenes(datos.horario, datos.ciclo?.examenes),
					entregas: entregasGuardadas(datos.alumno.codUsuario),
					pagos: datos.ciclo?.pagos,
				},
				quiere,
				new Date()
			)
		: [];
	const siguen = new Set(plan.map((x) => x.id));
	for (const x of await Notifications.getAllScheduledNotificationsAsync())
		if (!siguen.has(x.identifier))
			await Notifications.cancelScheduledNotificationAsync(x.identifier);
	if (plan.length) await crearCanales();
	for (const { id, tipo, titulo, texto, fecha } of plan)
		await Notifications.scheduleNotificationAsync({
			identifier: id, // El mismo identificador reemplaza al anterior.
			content: { title: titulo, body: texto, data: { tipo }, sound: true },
			trigger: {
				type: Notifications.SchedulableTriggerInputTypes.DATE,
				date: fecha,
				channelId: tipo,
			},
		});
}

/** Quita de la bandeja los que ya salieron: llevan los cursos del alumno. */
export const limpiarBandeja = () =>
	void Notifications.dismissAllNotificationsAsync().catch(() => {});

let cola = Promise.resolve();
/** Deja programados solo los avisos que tocan con estos datos; sin datos, ninguno. De a una vez, para que no se crucen. */
export const programarAvisos = (datos: Datos | null) =>
	(cola = cola
		.then(() => programar(datos))
		.catch((x) => registrar('Avisos', `No se pudieron programar: ${(x as Error).message}`)));

export const DESCARGAR = 'descargar';
/** Avisa ahora mismo de una versión nueva. Al tocarlo se ve qué trae; «Descargar» además la baja. */
export async function avisarVersion(version: string, detalle: string) {
	if (!(await tienePermiso())) return false;
	await crearCanales();
	await Notifications.setNotificationCategoryAsync(CANAL_VERSION, [
		{ identifier: 'ver', buttonTitle: 'Ver qué trae' },
		{ identifier: DESCARGAR, buttonTitle: 'Descargar' },
	]);
	await Notifications.scheduleNotificationAsync({
		identifier: CANAL_VERSION,
		content: {
			title: `Ya salió la ${version}`,
			body: detalle,
			categoryIdentifier: CANAL_VERSION,
			data: { tipo: CANAL_VERSION },
		},
		trigger: { channelId: CANAL_VERSION },
	});
	return true;
}
