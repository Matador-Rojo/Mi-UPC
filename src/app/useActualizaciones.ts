import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import appJson from '../../app.json';
import {
	consultarActualizacion,
	consultarNotas,
	HORAS_ENTRE_REVISIONES,
	leerNovedades,
	URL_RELEASES_WEB,
	type Actualizacion,
} from '../telefono/actualizador';
import Storage from '../telefono/almacen';
import { decir } from '../diseno/AvisoBreve';
import { avisar } from '../diseno/Dialogos';
import { guardados } from '../upc/datosLocales';
import {
	abrirPermisoInstalar,
	descargarEInstalarApk,
	limpiarCacheApk,
	puedeInstalarApk,
	soportaInstalacionApk,
	versionActual,
} from '../telefono/instalador';
import { type Pagina } from '../web/PaginaWeb';

const CLAVE_ACT_REVISADO = 'actualizacion:revisado';
const CLAVE_ACT_OMITIDA = 'actualizacion:omitida';
// Notas de la versión que se está instalando: se muestran una vez al abrirla.
const CLAVE_NOVEDADES = 'actualizacion:novedades';
// Última versión que ya mostró sus novedades (o que se instaló de cero).
export const CLAVE_VERSION_VISTA = 'actualizacion:vista';

const revisionPendiente = () =>
	Date.now() - Number(Storage.getItemSync(CLAVE_ACT_REVISADO) ?? 0) >=
	HORAS_ENTRE_REVISIONES * 3_600_000;

const mostrarNovedades = (version: string, notas: string, alCerrar?: () => void) => {
	const { resumen, puntos } = leerNovedades(notas);
	avisar(
		`Mi UPC ${version}`,
		resumen || `Ya tienes la versión ${version}.`,
		[{ text: 'Aceptar', onPress: alCerrar }],
		{ fijo: !!alCerrar, puntos }
	);
};

/** Busca versiones nuevas en GitHub, las instala y, al abrir una recién instalada, cuenta qué trae. */
export function useActualizaciones(entrando: boolean, abrirPagina: (pagina: Pagina) => void) {
	const [versionApp, setVersionApp] = useState(appJson.expo.version);
	const [nuevaVersion, setNuevaVersion] = useState<Actualizacion | null>(null);
	const [buscandoAct, setBuscandoAct] = useState(false);
	const [progresoAct, setProgresoAct] = useState<number | null>(null);
	const [actOmitida, setActOmitida] = useState(() => Storage.getItemSync(CLAVE_ACT_OMITIDA));
	/** Es la primera vez que se abre esta versión: hay novedades que contar. */
	const [conNovedades] = useState(
		() => !!guardados() && Storage.getItemSync(CLAVE_VERSION_VISTA) !== appJson.expo.version
	);

	const comprobar = async () => {
		const actual = await versionActual();
		return { actual, encontrada: await consultarActualizacion(actual) };
	};

	const aplicarResultado = (actual: { version: string }, encontrada: Actualizacion | null) => {
		setVersionApp(actual.version);
		// Con una pendiente se vuelve a mirar en cada apertura: solo se guarda en memoria.
		if (encontrada) Storage.removeItemSync(CLAVE_ACT_REVISADO);
		else Storage.setItemSync(CLAVE_ACT_REVISADO, String(Date.now()));
		setNuevaVersion(encontrada);
	};

	const buscarActualizacion = async () => {
		if (buscandoAct || progresoAct !== null) return;
		setBuscandoAct(true);
		try {
			const { actual, encontrada } = await comprobar();
			aplicarResultado(actual, encontrada);
			if (encontrada) {
				Storage.removeItemSync(CLAVE_ACT_OMITIDA);
				setActOmitida(null);
			} else decir(`Tienes la última versión (${actual.version}).`);
			return encontrada;
		} catch {
			decir('No se pudo revisar. Mira tu conexión e inténtalo de nuevo.');
		} finally {
			setBuscandoAct(false);
		}
	};

	useEffect(() => {
		if (entrando) return;
		let guardadas: { version?: string; notas?: string } = {};
		try {
			guardadas = JSON.parse(Storage.getItemSync(CLAVE_NOVEDADES) ?? '{}');
		} catch {}
		const vista = Storage.getItemSync(CLAVE_VERSION_VISTA);
		const marcarVista = () => {
			Storage.removeItemSync(CLAVE_NOVEDADES);
			Storage.setItemSync(CLAVE_VERSION_VISTA, versionApp);
		};
		const mostrar = (notas: string) => mostrarNovedades(versionApp, notas, marcarVista);
		// Si la instalación se canceló, la versión no coincide y se espera a la próxima.
		if (guardadas.version === versionApp) {
			mostrar(guardadas.notas ?? '');
			return;
		}
		if (vista === versionApp) return;
		// Instalación nueva (sin versión anterior ni sesión) o Nightly: sin aviso.
		if ((!vista && !guardados()) || appJson.expo.name !== 'Mi UPC') {
			marcarVista();
			return;
		}
		// Actualizada sin notas guardadas: desde una versión que no las guardaba o con el APK a mano.
		let cancelado = false;
		void consultarNotas(versionApp).then((notas) => {
			if (cancelado || notas === null) return; // Sin internet: se intenta en la próxima apertura.
			if (notas) mostrar(notas);
			else marcarVista();
		});
		return () => {
			cancelado = true;
		};
	}, [entrando, versionApp]);

	useEffect(() => {
		void limpiarCacheApk();
		void versionActual().then((v) => setVersionApp(v.version));
		let ocupada = false;
		const revisar = () => {
			if (ocupada || AppState.currentState !== 'active' || !revisionPendiente()) return;
			ocupada = true;
			comprobar()
				.then(({ actual, encontrada }) => aplicarResultado(actual, encontrada))
				.catch(() => {})
				.finally(() => {
					ocupada = false;
				});
		};
		revisar();
		// También mientras se usa la app y al volver a ella.
		const reloj = setInterval(revisar, 30 * 60_000);
		const sub = AppState.addEventListener('change', revisar);
		return () => {
			clearInterval(reloj);
			sub.remove();
		};
	}, []);

	const instalarActualizacion = async (nuevaVersion: Actualizacion | null | undefined) => {
		if (!nuevaVersion || progresoAct !== null) return;
		if (!soportaInstalacionApk()) {
			avisar(
				`Versión ${nuevaVersion.version} disponible`,
				'La instalación directa funciona en el APK propio de Android. Puedes ver el lanzamiento en GitHub.',
				[
					{ text: 'Cerrar', style: 'cancel' },
					{
						text: 'Ver release',
						onPress: () =>
							abrirPagina({ titulo: 'Actualización', url: URL_RELEASES_WEB }),
					},
				]
			);
			return;
		}
		const permitido = await puedeInstalarApk();
		if (!permitido) {
			avisar(
				'Permiso necesario',
				'Para actualizar Mi UPC, activa "Permitir desde esta fuente" en los ajustes de Android y vuelve aquí.',
				[
					{ text: 'Cancelar', style: 'cancel' },
					{
						text: 'Abrir ajustes',
						onPress: () => {
							void abrirPermisoInstalar();
						},
					},
				]
			);
			return;
		}
		setProgresoAct(0);
		Storage.setItemSync(
			CLAVE_NOVEDADES,
			JSON.stringify({ version: nuevaVersion.version, notas: nuevaVersion.notas })
		);
		try {
			await descargarEInstalarApk(nuevaVersion.urlApk, nuevaVersion.sha256, setProgresoAct);
		} catch (err) {
			avisar(
				'No se pudo actualizar',
				(err as Error).message || 'Inténtalo de nuevo más tarde.',
				[{ text: 'Aceptar' }]
			);
		} finally {
			setProgresoAct(null);
		}
	};

	const omitirActualizacion = () => {
		if (!nuevaVersion) return;
		Storage.setItemSync(CLAVE_ACT_OMITIDA, nuevaVersion.etiqueta);
		setActOmitida(nuevaVersion.etiqueta);
	};

	return {
		version: versionApp,
		nueva: nuevaVersion,
		buscando: buscandoAct,
		/** De 0 a 100 mientras descarga. */
		progreso: progresoAct,
		/** Etiqueta de la versión que se dejó para después. */
		omitida: actOmitida,
		conNovedades,
		buscar: () => void buscarActualizacion(),
		instalar: () => void instalarActualizacion(nuevaVersion),
		/** Al tocar la notificación: busca la versión y la instala. */
		ponerseAlDia: () => void buscarActualizacion().then(instalarActualizacion),
		verNovedades: () =>
			void consultarNotas(versionApp).then((notas) =>
				notas
					? mostrarNovedades(versionApp, notas)
					: decir(
							notas === null
								? 'Conéctate a internet para ver las novedades.'
								: 'Esta versión todavía no tiene novedades publicadas.'
						)
			),
		omitir: omitirActualizacion,
	};
}
export type Actualizaciones = ReturnType<typeof useActualizaciones>;
