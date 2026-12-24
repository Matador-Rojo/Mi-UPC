import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { borrarCursos } from '../aula/useLectura';
import { type Refresco } from '../diseno/Pantalla';
import { Acceso } from '../pantallas/entrada/Acceso';
import Storage from '../telefono/almacen';
import { limpiarBandeja, programarAvisos } from '../telefono/avisosTelefono';
import { registrar } from '../telefono/registro';
import { comprobarRelojTiu } from '../telefono/relojTiu';
import { conservar, leerCiclo, notasNuevas, type CursoCiclo } from '../upc/ciclo';
import { claveCurso, leerCompaneros } from '../upc/companeros';
import {
	borrarDatos,
	guardarCompaneros,
	guardarDatos,
	guardados,
	leidosHoy,
	olvidarCompanerosViejos,
	type Datos,
} from '../upc/datosLocales';
import { tieneFoto, useFotoAlumno } from '../upc/fotoAlumno';
import { FotosUpc } from '../upc/FotosUpc';
import { leerIngles } from '../upc/ingles';
import {
	aAlumno,
	ErrorRed,
	ErrorSesion,
	ErrorUpc,
	leerHistorial,
	leerHorario,
	leerPerfil,
	type Acceso as Permiso,
	type Clase,
	type Fila,
} from '../upc/miupc';

type Intento = { tipo: 'silencioso' | 'visible' };
/** Lo que no salió bien al leer. */
type Vivo = { permiso: Permiso; perfil: Fila };
export type Falla = { texto: string; entrar?: boolean; sinRed?: boolean };

/** Código de la última cuenta que cerró sesión; existe solo hasta que vuelve a entrar. */
const CLAVE_CUENTA = 'cuenta';
/** Hora en que se abrió Microsoft; existe solo mientras no termina. */
const CLAVE_ENTRANDO = 'entrando';
const MINUTO = 60_000;
/** Con poca memoria, el teléfono cierra la app mientras buscas tu código en otra. Al volver se sigue en Microsoft. */
const seguirEntrando = () =>
	Date.now() - Number(Storage.getItemSync(CLAVE_ENTRANDO) ?? 0) < 15 * MINUTO;

/** La cuenta del alumno: entrar, leer sus datos, mantenerlos al día y salir. */
export function useSesion() {
	const [datos, setDatos] = useState(guardados);
	const [intento, setIntento] = useState<Intento | null>(() =>
		seguirEntrando() ? { tipo: 'visible' } : datos ? { tipo: 'silencioso' } : null
	);
	const intentoActual = useRef(intento);
	const acceder = useCallback((tipo: Intento['tipo'] | null) => {
		const nuevo = tipo ? { tipo } : null;
		intentoActual.current = nuevo;
		setIntento(nuevo);
	}, []);
	const permiso = useRef<Permiso | null>(null);
	/** Con qué se lee algo suelto. El perfil completo trae datos personales: solo vive en memoria. */
	const vivo = useRef<Vivo | null>(null);
	const esperan = useRef<((v: Vivo | null) => void)[]>([]);
	const cambiarVivo = (v: Vivo | null) => {
		vivo.current = v;
		esperan.current.splice(0).forEach((seguir) => seguir(v));
	};
	const [cargando, setCargando] = useState(false);
	const [falla, setFalla] = useState<Falla | null>(null);
	/** Con qué permiso se está buscando la foto aprobada en Fotos UPC. */
	const [buscandoFoto, setBuscandoFoto] = useState<Permiso | null>(null);
	const [avisoFoto, setAvisoFoto] = useState<string | null>(null);
	const foto = useFotoAlumno(datos?.alumno.codUsuario ?? '');

	const guardar = (d: Datos) => {
		guardarDatos(d);
		setDatos(d);
	};

	/** Las clases de inglés llegan del aula mientras Mi UPC actualiza: ninguno pisa al otro. */
	const conClasesIngles = (d: Datos): Datos => ({
		...d,
		clasesIngles: guardados()?.clasesIngles,
	});
	const guardarClasesIngles = (clasesIngles: Clase[]) => {
		const ahora = guardados();
		if (ahora) guardar({ ...ahora, clasesIngles });
	};

	async function actualizar(p: Permiso, recienAbierta: boolean) {
		setCargando(true);
		setFalla(null);
		// Arranca Fotos UPC en paralelo con el perfil para tener la foto lista apenas entra.
		if (recienAbierta || !tieneFoto(p.codigo)) {
			setAvisoFoto(null);
			setBuscandoFoto(p);
		}
		try {
			const { perfil, horaServidor } = await leerPerfil(p);
			const comprobado = Date.now();
			const comprobacionTiu = await comprobarRelojTiu(horaServidor);
			if (permiso.current !== p) return; // Cerró sesión mientras cargaba.
			cambiarVivo({ permiso: p, perfil });
			const alumno = aAlumno(perfil);
			const anterior = guardados();
			const previo = anterior?.alumno.codUsuario === alumno.codUsuario ? anterior : null;
			const base: Datos = { ...previo, alumno, comprobado, comprobacionTiu };
			guardar(base);
			// Cada sección es independiente: si una falla, se conserva lo último guardado de ella.
			const resto = leerCiclo(p, perfil);
			// Si WeTalk falla, se conserva lo último y no se avisa: la mayoría de cursos no depende de él.
			const deIngles = leerIngles(p, base.ingles).catch((x: Error) => {
				registrar('WeTalk', `No se pudo leer inglés: ${x.message}`);
				return base.ingles;
			});
			const [h, n] = await Promise.allSettled([
				leerHorario(p, perfil),
				leerHistorial(p, perfil),
			]);
			if (permiso.current !== p) return;
			const leido = Date.now();
			const conNotas: Datos = {
				...base,
				...(h.status === 'fulfilled' && {
					// Entre ciclos puede llegar vacío: sin las fechas no se sabría cuándo fue la última clase.
					horario: h.value.clases.length || !base.horario ? h.value : base.horario,
					horarioLeido: leido,
				}),
				...(n.status === 'fulfilled' && { historial: n.value, historialLeido: leido }),
			};
			guardar(conClasesIngles(conNotas));
			const fallas = [
				h.status === 'rejected' && 'el horario',
				n.status === 'rejected' && 'las notas',
			].filter(Boolean);
			if (fallas.length) setFalla({ texto: `No se pudo actualizar ${fallas.join(' ni ')}.` });
			// Lo demás son muchas lecturas: el horario y las notas no las esperan.
			const { ciclo, fallas: pendientes } = await resto;
			if (ciclo.cursos) ciclo.cursos = conservar(base.ciclo?.cursos, ciclo.cursos);
			const ingles = (await deIngles) ?? undefined;
			if (permiso.current !== p) return;
			const publicadas = [
				...notasNuevas(base.ciclo?.cursos, ciclo.cursos),
				...notasNuevas(base.ingles && [base.ingles], ingles && [ingles]),
			];
			guardar({
				...conClasesIngles(conNotas),
				ingles,
				ciclo: { ...base.ciclo, ...ciclo },
				notasNuevas: [
					...publicadas.map((x) => ({ ...x, fecha: leido })),
					...(base.notasNuevas ?? []),
				].slice(0, 20),
			});
			void descargarCompaneros(p, perfil, ciclo.cursos ?? []);
			if (pendientes.length) registrar('MiUPC', `Sin actualizar: ${pendientes.join(', ')}`);
		} catch (x) {
			if (permiso.current !== p) return;
			registrar('MiUPC', `Error al actualizar: ${(x as Error).message}`);
			if (x instanceof ErrorSesion && !recienAbierta) {
				permiso.current = null;
				acceder('silencioso');
			} else {
				cambiarVivo(null);
				setFalla({
					texto: (x as Error).message,
					entrar: x instanceof ErrorSesion,
					sinRed: x instanceof ErrorRed,
				});
			}
		} finally {
			if (!permiso.current || permiso.current === p) setCargando(false);
		}
	}

	function refrescar() {
		if (cargando || intento) return;
		const p = permiso.current;
		if (p && p.vence > Date.now() + MINUTO) void actualizar(p, false);
		else acceder(datos ? 'silencioso' : 'visible');
	}
	/** Las de todos los cursos, una vez al día y de una en una: nadie las espera. */
	async function descargarCompaneros(p: Permiso, perfil: Vivo['perfil'], cursos: CursoCiclo[]) {
		olvidarCompanerosViejos(p.codigo);
		for (const curso of cursos) {
			if (leidosHoy(p.codigo, claveCurso(curso))) continue;
			try {
				const todos = await leerCompaneros(p, perfil, curso);
				if (permiso.current !== p) return; // Cerró sesión mientras llegaban.
				guardarCompaneros(p.codigo, claveCurso(curso), todos);
			} catch (x) {
				registrar('MiUPC', `Compañeros sin descargar: ${(x as Error).message}`);
				return;
			}
		}
	}
	/** Renueva la sesión si hace falta antes de pedir la lista. */
	async function companeros(curso: CursoCiclo, repetir = true) {
		const { current } = vivo;
		const v =
			current && current.permiso.vence > Date.now() + MINUTO
				? current
				: await new Promise<Vivo | null>((seguir) => {
						esperan.current.push(seguir);
						refrescar();
					});
		if (!v) throw new ErrorUpc('No se pudo entrar a Mi UPC. Intenta de nuevo.');
		try {
			const todos = await leerCompaneros(v.permiso, v.perfil, curso);
			if (permiso.current === v.permiso)
				guardarCompaneros(v.permiso.codigo, claveCurso(curso), todos);
			return todos;
		} catch (x) {
			registrar('MiUPC', `Error al leer compañeros: ${(x as Error).message}`);
			if (!(x instanceof ErrorSesion) || !repetir) throw x;
			vivo.current = null;
			permiso.current = null;
			acceder('silencioso');
			return companeros(curso, false);
		}
	}
	/** Actualiza solo si lo que hay tiene más de 15 minutos. */
	function ponerAlDia() {
		if (datos && Date.now() - datos.comprobado > 15 * MINUTO) refrescar();
	}
	const alVolver = useRef(ponerAlDia);
	useEffect(() => {
		alVolver.current = ponerAlDia;
	});
	useEffect(() => {
		const sub = AppState.addEventListener(
			'change',
			(estado) => estado === 'active' && alVolver.current()
		);
		return () => sub.remove();
	}, []);

	useEffect(() => {
		if (intento?.tipo !== 'visible') Storage.removeItemSync(CLAVE_ENTRANDO);
	}, [intento]);
	// Los avisos del teléfono siguen a los datos: al cerrar sesión no queda ninguno.
	useEffect(() => void programarAvisos(datos), [datos]);

	const salir = () => {
		permiso.current = null;
		cambiarVivo(null);
		setCargando(false);
		setBuscandoFoto(null);
		setAvisoFoto(null);
		borrarDatos();
		limpiarBandeja();
		if (datos) {
			// La foto del TIU se queda: va con el código del alumno, así que otra cuenta no la ve.
			borrarCursos(datos.alumno.codUsuario);
			Storage.setItemSync(CLAVE_CUENTA, datos.alumno.codUsuario);
		}
		acceder(null);
		setFalla(null);
		setDatos(null);
	};

	// Las cookies de Microsoft se conservan al cerrar sesión (guardan el "no volver a preguntar"); por eso se exige la contraseña.
	const cuenta = datos ? null : Storage.getItemSync(CLAVE_CUENTA);
	const refresco: Refresco = {
		cargando: cargando || !!intento,
		comprobado: datos?.comprobado ?? 0,
		onRefrescar: refrescar,
	};
	return {
		datos,
		falla,
		cargando,
		refresco,
		/** Se está viendo la página de Microsoft. */
		entrando: intento?.tipo === 'visible',
		foto: {
			...foto,
			aviso: buscandoFoto ? 'Buscando la foto aprobada en Fotos UPC…' : avisoFoto,
		},
		entrar: () => {
			setFalla(null);
			Storage.setItemSync(CLAVE_ENTRANDO, String(Date.now()));
			acceder('visible');
		},
		cancelar: () => acceder(null),
		cerrarFalla: () => setFalla(null),
		ponerAlDia,
		companeros,
		guardarClasesIngles,
		salir,
		/** Página de Microsoft: a la vista al entrar, oculta al renovar la sesión. */
		panelAcceso: intento && (
			<Acceso
				key={intento.tipo}
				silencioso={intento.tipo === 'silencioso'}
				pedirClave={!!cuenta}
				codigo={datos?.alumno.codUsuario ?? cuenta ?? undefined}
				onListo={(p) => {
					if (intentoActual.current !== intento) return;
					registrar(
						'Acceso',
						intento.tipo === 'silencioso'
							? 'Sesión renovada en silencio'
							: 'Inicio de sesión completado'
					);
					Storage.removeItemSync(CLAVE_CUENTA);
					permiso.current = p;
					acceder(null);
					void actualizar(p, true);
				}}
				onError={(motivo, mensaje) => {
					if (intentoActual.current !== intento) return;
					registrar('Acceso', `Error (${motivo}): ${mensaje}`);
					cambiarVivo(null);
					acceder(null);
					setFalla({
						texto: mensaje,
						entrar: motivo === 'sesion',
						// Sin datos guardados se vuelve a la portada, que muestra el mensaje.
						sinRed: motivo === 'red' && !!datos,
					});
				}}
			/>
		),
		buscadorFoto: buscandoFoto && (
			<FotosUpc
				key={buscandoFoto.vence}
				cuenta={buscandoFoto.codigo}
				onResultado={({ aviso, foto: aprobada }) => {
					setBuscandoFoto((actual) => (actual === buscandoFoto ? null : actual));
					if (permiso.current !== buscandoFoto) return;
					try {
						if (aprobada) foto.guardarOficial(buscandoFoto.codigo, aprobada);
						setAvisoFoto(aviso);
					} catch {
						setAvisoFoto(
							'La foto aprobada se encontró, pero no pudo guardarse en el teléfono.'
						);
					}
				}}
			/>
		),
	};
}
export type Sesion = ReturnType<typeof useSesion>;
