import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { type Actualizaciones } from '../../app/useActualizaciones';
import { Dibujo } from '../../diseno/Dibujo';
import { Icono } from '../../diseno/Icono';
import { L } from '../../diseno/letras';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, CuadroIcono, Etiqueta, Linea, Tarjeta, Vacio } from '../../diseno/piezas';
import { bienSobre, enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import {
	consultarVersiones,
	contar,
	cuantos,
	esVersionMayor,
	formatearTamano,
	leerNotas,
	type Seccion,
	type Version,
} from '../../telefono/actualizador';
import Storage from '../../telefono/almacen';
import { fechaConAno } from '../../upc/ciclo';
import { Descarga } from './Descarga';
import { PARTES } from './partes';

const CLAVE = 'versiones';
const guardadas = (): Version[] => {
	try {
		return JSON.parse(Storage.getItemSync(CLAVE) ?? '[]');
	} catch {
		return [];
	}
};

/** Todas las versiones de la app, con lo que trajo cada una. Se puede leer antes de actualizar. */
export function Versiones({
	actualizaciones,
	onVolver,
}: {
	actualizaciones: Actualizaciones;
	onVolver: () => void;
}) {
	const { version, nueva, buscando, descargar, ponerseAlDia } = actualizaciones;
	const { s } = useEstilos(estilos);
	const [leidas, setLeidas] = useState(guardadas);
	const [intento, setIntento] = useState(0);
	const [fallo, setFallo] = useState(false);
	/** Lo que se tocó. Lo demás empieza abierto solo si es la última. */
	const [tocadas, setTocadas] = useState<Record<string, boolean>>({});
	useEffect(() => {
		let vivo = true;
		consultarVersiones().then(
			(todas) => {
				Storage.setItemSync(CLAVE, JSON.stringify(todas));
				if (vivo) setLeidas(todas);
			},
			() => vivo && setFallo(true)
		);
		return () => {
			vivo = false;
		};
	}, [intento]);

	if (actualizaciones.enMarcha)
		return <Descarga actualizaciones={actualizaciones} onVolver={onVolver} />;

	// La nueva se conoce antes que la lista completa: sus notas ya vienen con ella.
	const lista =
		!nueva || leidas.some((v) => v.version === nueva.version)
			? leidas
			: [{ version: nueva.version, fecha: null, ...leerNotas(nueva.notas) }, ...leidas];
	const nuevas = lista.filter((v) => esVersionMayor(v.version, version));
	const antiguas = lista.filter((v) => esVersionMayor(version, v.version));
	const actual = lista.filter((v) => v.version === version);
	const ultima = nuevas[0]?.version ?? (lista.length ? version : null);
	const una = (v: Version, i: number, grupo: Version[]) => {
		const abierta = tocadas[v.version] ?? v.version === ultima;
		return (
			<Una
				key={v.version}
				version={v}
				estado={
					v.version === version ? 'Instalada' : v.version === ultima ? 'Última' : null
				}
				abierta={abierta}
				esFinal={i === grupo.length - 1}
				onTocar={() => setTocadas({ ...tocadas, [v.version]: !abierta })}
			/>
		);
	};
	return (
		<Subpantalla
			titulo={nuevas.length ? 'Versión nueva' : 'Versiones'}
			onVolver={onVolver}
			pie={
				nuevas.length > 0 && (
					<Boton
						texto={
							buscando
								? 'Buscando…'
								: ['Actualizar', nueva && formatearTamano(nueva.tamano)]
										.filter(Boolean)
										.join(', ')
						}
						apagado={buscando}
						onPress={nueva ? descargar : ponerseAlDia}
					/>
				)
			}
		>
			<Portada
				numero={ultima ?? version}
				sobre={
					!nuevas.length
						? lista.length
							? 'Tienes la última versión'
							: 'Tienes la versión'
						: nuevas.length === 1
							? `Tienes la ${version}`
							: `Tienes la ${version}. Son ${nuevas.length} versiones nuevas`
				}
				resumen={(nuevas[0] ?? actual[0])?.resumen}
				versiones={nuevas.length ? nuevas : actual}
			/>
			{nuevas.length + actual.length > 0 && <View>{[...nuevas, ...actual].map(una)}</View>}
			{antiguas.length > 0 && (
				<View style={s.grupo}>
					<T l="seccion" accessibilityRole="header">
						Versiones anteriores
					</T>
					<View>{antiguas.map(una)}</View>
				</View>
			)}
			{!leidas.length &&
				(fallo ? (
					<View style={s.grupo}>
						<Vacio>Conéctate a internet para ver qué trajo cada versión.</Vacio>
						<Boton
							tipo="suave"
							icono="arrows-clockwise"
							texto="Reintentar"
							onPress={() => {
								setFallo(false);
								setIntento(intento + 1);
							}}
						/>
					</View>
				) : (
					<Vacio>Buscando las versiones…</Vacio>
				))}
		</Subpantalla>
	);
}

/** El número en grande y cuánto trae de cada cosa. */
function Portada({
	numero,
	sobre,
	resumen,
	versiones,
}: {
	numero: string;
	sobre: string;
	resumen?: string;
	versiones: Version[];
}) {
	const { C, s } = useEstilos(estilos);
	const cuentas = cuantos(versiones);
	return (
		<View style={s.portada}>
			<View style={s.marca} accessible={false}>
				<Dibujo n="logo" tam={210} color={C.sobreDestacado} />
			</View>
			<T l="detalle" color={C.destacadoSuave}>
				{sobre}
			</T>
			<T style={s.numero} maxFontSizeMultiplier={1.1}>
				{numero}
			</T>
			{!!resumen && (
				<T color={C.sobreDestacado} style={s.resumen}>
					{resumen}
				</T>
			)}
			{cuentas.length > 0 && (
				<View style={s.cuentas}>
					{cuentas.map(({ tipo, n }) => (
						<View key={tipo} style={s.cuenta} accessible>
							<View style={s.cuentaNumero}>
								<Icono n={PARTES[tipo].icono} tam={20} color={C.sobreDestacado} />
								<T l="seccion" color={C.sobreDestacado} maxFontSizeMultiplier={1.2}>
									{n}
								</T>
							</View>
							<T
								l="chico"
								color={C.sobreDestacado}
								numberOfLines={1}
								maxFontSizeMultiplier={1.1}
							>
								{PARTES[tipo].nombre}
							</T>
						</View>
					))}
				</View>
			)}
		</View>
	);
}

/** Una versión en la línea de tiempo: su número, su día y, al tocarla, lo que trajo. */
function Una({
	version: v,
	estado,
	abierta,
	esFinal,
	onTocar,
}: {
	version: Version;
	estado: 'Instalada' | 'Última' | null;
	abierta: boolean;
	esFinal: boolean;
	onTocar: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const cuenta = contar([v]);
	return (
		<View style={s.una}>
			<View style={s.riel}>
				<View
					style={[
						s.nodo,
						estado === 'Última' && s.nodoUltima,
						estado === 'Instalada' && s.nodoInstalada,
					]}
				/>
				{!esFinal && <View style={s.linea} />}
			</View>
			<View style={s.todo}>
				<Pressable
					onPress={onTocar}
					style={({ pressed }) => [s.cabeza, pressed && s.presionado]}
					accessibilityRole="button"
					accessibilityState={{ expanded: abierta }}
				>
					<View style={s.todo}>
						<View style={s.nombre}>
							<T l="seccion">{v.version}</T>
							{estado && (
								<Etiqueta
									texto={estado}
									tono={estado === 'Instalada' ? 'bien' : 'rojo'}
								/>
							)}
						</View>
						{!!v.fecha && (
							<T l="detalle" c="suave">
								{fechaConAno(new Date(v.fecha))}
							</T>
						)}
						{!!cuenta && !abierta && <T l="detalleFuerte">{cuenta}</T>}
					</View>
					<Icono n={abierta ? 'caret-up' : 'caret-down'} tam={20} color={C.suave} />
				</Pressable>
				{abierta && (
					<View style={s.dentro}>
						{v.secciones.map((x) => (
							<Parte key={x.tipo} seccion={x} />
						))}
						{!cuenta && <T c="suave">{v.resumen || 'Esta versión no dejó notas.'}</T>}
					</View>
				)}
			</View>
		</View>
	);
}

const A_LA_VISTA = 5;
function Parte({ seccion: { tipo, puntos } }: { seccion: Seccion }) {
	const { C, s } = useEstilos(estilos);
	const { nombre, icono, tono } = PARTES[tipo];
	const [todos, setTodos] = useState(false);
	// Esconder uno solo ocuparía lo mismo que mostrarlo.
	const corta = !todos && puntos.length > A_LA_VISTA + 1;
	return (
		<Tarjeta style={s.parte}>
			<View style={s.parteTitulo}>
				<CuadroIcono icono={icono} tono={tono} tam={36} />
				<T l="tarjeta" style={s.todo}>
					{nombre}
				</T>
				<Etiqueta texto={String(puntos.length)} />
			</View>
			{(corta ? puntos.slice(0, A_LA_VISTA) : puntos).map((p, i) => (
				<View key={i}>
					<Linea />
					<T c={p.titulo ? 'suave' : 'texto'} style={s.punto}>
						{!!p.titulo && <T l="cuerpoFuerte">{p.titulo} </T>}
						{p.texto}
					</T>
				</View>
			))}
			{corta && (
				<View>
					<Linea />
					<Pressable
						onPress={() => setTodos(true)}
						style={({ pressed }) => [s.mas, pressed && s.presionado]}
						accessibilityRole="button"
					>
						<T l="cuerpoFuerte" c="enlace">
							Ver las {puntos.length}
						</T>
						<Icono n="caret-down" tam={16} color={C.enlace} />
					</Pressable>
				</View>
			)}
		</Tarjeta>
	);
}

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		todo: { flex: 1 },
		presionado: { opacity: 0.65 },
		grupo: { gap: 12 },
		portada: {
			padding: 20,
			borderRadius: 32,
			overflow: 'hidden',
			backgroundColor: C.destacado,
		},
		marca: {
			position: 'absolute',
			right: -34,
			top: -26,
			opacity: modo === 'claro' ? 0.1 : 0.08,
		},
		numero: { ...L.nota, color: C.sobreDestacado, marginTop: 4 },
		resumen: { marginTop: 4, maxWidth: 310 },
		cuentas: { flexDirection: 'row', gap: 8, marginTop: 16 },
		cuenta: {
			flex: 1,
			alignItems: 'center',
			paddingVertical: 9,
			paddingHorizontal: 4,
			borderRadius: 18,
			backgroundColor:
				modo === 'rojo' || modo === 'negro'
					? 'rgba(20, 24, 58, 0.08)'
					: 'rgba(255, 255, 255, 0.12)',
		},
		cuentaNumero: { flexDirection: 'row', alignItems: 'center', gap: 6 },
		una: { flexDirection: 'row', gap: 14 },
		riel: { width: 16, alignItems: 'center' },
		nodo: {
			width: 16,
			height: 16,
			marginTop: 17,
			borderRadius: 8,
			borderWidth: 3,
			borderColor: C.suave,
		},
		nodoUltima: { borderColor: C.boton, backgroundColor: C.boton },
		nodoInstalada: { borderColor: bienSobre(C, modo), backgroundColor: bienSobre(C, modo) },
		linea: { flex: 1, width: 2, marginTop: 6, marginBottom: -11, backgroundColor: C.linea },
		cabeza: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
		nombre: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 },
		dentro: { gap: 12, paddingTop: 4, paddingBottom: 20 },
		parte: { paddingBottom: 6 },
		parteTitulo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
		punto: { paddingVertical: 10 },
		mas: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 },
	})
);
