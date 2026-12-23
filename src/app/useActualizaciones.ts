import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import appJson from '../../app.json';
import {
	consultarActualizacion,
	consultarNotas,
	HORAS_ENTRE_REVISIONES,
	leerNotas,
	loQueFalta,
	URL_RELEASES_WEB,
	type Actualizacion,
	type Notas,
} from '../telefono/actualizador';
import Storage from '../telefono/almacen';
import { pedirPermiso } from '../telefono/avisosTelefono';
import { decir } from '../diseno/AvisoBreve';
import { avisar } from '../diseno/Dialogos';
import { registrar } from '../telefono/registro';
import { guardados } from '../upc/datosLocales';
import {
	abrirPermisoInstalar,
	descargarApk,
	instalarApk,
	limpiarCacheApk,
	puedeInstalarApk,
	seCancelo,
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

/** Una versión que se abre por primera vez. */
export type Estreno = { version: string; notas: Notas };
const marcarVista = (version: string) => {
	Storage.removeItemSync(CLAVE_NOVEDADES);
	Storage.setItemSync(CLAVE_VERSION_VISTA, version);
};

/** Busca versiones nuevas en GitHub, las instala y, al abrir una recién instalada, cuenta qué trae. */
export function useActualizaciones(entrando: boolean, abrirPagina: (pagina: Pagina) => void) {
	const [versionApp, setVersionApp] = useState(appJson.expo.version);
	const [nuevaVersion, setNuevaVersion] = useState<Actualizacion | null>(null);
	const [buscandoAct, setBuscandoAct] = useState(false);
	const [progresoAct, setProgresoAct] = useState<number | null>(null);
	const [falta, setFalta] = useState('');
	/** En cuánto iba cuando se cortó. */
	const [cortada, setCortada] = useState<number | null>(null);
	const [lista, setLista] = useState(false);
	const [instalando, setInstalando] = useState(false);
	const [avisara, setAvisara] = useState(false);
	const [estreno, setEstreno] = useState<Estreno | null>(null);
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
		const mostrar = (notas: string) =>
			setEstreno({ version: versionApp, notas: leerNotas(notas) });
		// Si la instalación se canceló, la versión no coincide y se espera a la próxima.
		if (guardadas.version === versionApp) {
			mostrar(guardadas.notas ?? '');
			return;
		}
		if (vista === versionApp) return;
		// Instalación nueva (sin versión anterior ni sesión) o Nightly: sin aviso.
		if ((!vista && !guardados()) || appJson.expo.name !== 'Mi UPC') {
			marcarVista(versionApp);
			return;
		}
		// Actualizada sin notas guardadas: desde una versión que no las guardaba o con el APK a mano.
		let cancelado = false;
		void consultarNotas(versionApp).then((notas) => {
			if (cancelado || notas === null) return; // Sin internet: se intenta en la próxima apertura.
			if (notas) mostrar(notas);
			else marcarVista(versionApp);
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

	const instalar = async () => {
		if (instalando) return;
		// Android cierra la app para terminar: un aviso dice cuándo volver.
		setAvisara(await pedirPermiso().catch(() => false));
		setInstalando(true);
		try {
			await instalarApk();
		} catch (err) {
			if (seCancelo(err)) decir('Quedó lista. Puedes instalarla cuando quieras.');
			else {
				setLista(false);
				avisar('No se pudo instalar', (err as Error).message);
			}
		} finally {
			setInstalando(false);
		}
	};

	const descargarActualizacion = async (nuevaVersion: Actualizacion | null | undefined) => {
		if (!nuevaVersion || progresoAct !== null || lista) return;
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
		setFalta('');
		setCortada(null);
		const inicio = Date.now();
		let parte = 0;
		Storage.setItemSync(
			CLAVE_NOVEDADES,
			JSON.stringify({ version: nuevaVersion.version, notas: nuevaVersion.notas })
		);
		try {
			await descargarApk(nuevaVersion.urlApk, nuevaVersion.sha256, (x) => {
				parte = x;
				setProgresoAct(x);
				setFalta(loQueFalta(Date.now() - inicio, x));
			});
			setLista(true);
			// Sin sesión no se ve la pantalla de la descarga.
			if (!guardados())
				avisar(`Mi UPC ${nuevaVersion.version} está lista`, 'Tus ajustes se conservan.', [
					{ text: 'Instalar', onPress: () => void instalar() },
					{ text: 'Ahora no', style: 'cancel' },
				]);
		} catch (err) {
			registrar('Actualización', `Se cortó en ${parte}%: ${(err as Error).message}`);
			setCortada(parte);
			if (!guardados())
				avisar('No se pudo actualizar', 'Revisa tu conexión e inténtalo de nuevo.');
		} finally {
			setProgresoAct(null);
		}
	};

	const omitirActualizacion = () => {
		if (!nuevaVersion) return;
		setCortada(null);
		Storage.setItemSync(CLAVE_ACT_OMITIDA, nuevaVersion.etiqueta);
		setActOmitida(nuevaVersion.etiqueta);
	};

	return {
		version: versionApp,
		nueva: nuevaVersion,
		buscando: buscandoAct,
		/** De 0 a 100 mientras descarga. */
		progreso: progresoAct,
		/** "falta cerca de 1 minuto". Vacío mientras no se sabe. */
		falta,
		cortada,
		instalando,
		/** Al terminar de instalar saldrá un aviso del teléfono. */
		avisara,
		/** Hay una descarga en curso, cortada o lista. */
		enMarcha: progresoAct !== null || cortada !== null || lista,
		/** Ya está en el teléfono y comprobada: falta instalarla. */
		lista,
		/** Etiqueta de la versión que se dejó para después. */
		omitida: actOmitida,
		conNovedades,
		/** La versión recién instalada, mientras no se cierre lo que trae. */
		estreno,
		cerrarEstreno: () => {
			marcarVista(versionApp);
			setEstreno(null);
		},
		buscar: () => void buscarActualizacion(),
		descargar: () => void descargarActualizacion(nuevaVersion),
		instalar: () => void instalar(),
		/** Desde la notificación, sin nada en memoria: busca la versión y la descarga. */
		ponerseAlDia: () => void buscarActualizacion().then(descargarActualizacion),
		omitir: omitirActualizacion,
	};
}
export type Actualizaciones = ReturnType<typeof useActualizaciones>;
