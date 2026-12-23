import { useState } from 'react';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { avisar } from '../../diseno/Dialogos';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Fila, Grupo, Lista } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useAhora } from '../../telefono/useAhora';
import { diaEscrito, lugarDe, pabellonDe, proximaClase } from '../../upc/ciclo';
import { type Datos } from '../../upc/datosLocales';
import { BUSES, MAPA_LICENCIA, paginaSede, SEDES } from '../../upc/enlaces';
import { aIso, deIso } from '../../upc/miupc';
import { type Pagina } from '../../web/PaginaWeb';
import { ANCHO_PLANO, PLANOS, type Plano } from './planos';

type Props = { datos: Datos; ahora: Date; onPagina: (p: Pagina) => void };

/** «Cómo llegar» desde Inicio: solo el plano, con el pabellón de la próxima clase. */
export function ComoLlegar({
	onVolver,
	...props
}: Omit<Props, 'ahora'> & { onVolver: () => void }) {
	const ahora = useAhora();
	return (
		<Subpantalla titulo="Cómo llegar" onVolver={onVolver}>
			<Sede {...props} ahora={ahora} />
		</Subpantalla>
	);
}

/** Plano de la sede, dónde es la próxima clase y los buses. */
export function Sede({ datos, ahora, onPagina }: Props) {
	const { modo, C, s } = useEstilos(estilos);
	const { horario } = datos;
	const proxima =
		horario &&
		proximaClase(
			horario.clases.filter((c) => c.aula && !horario.feriados[c.fecha]),
			ahora
		)?.clase;
	const sedeDe = (campus?: string | null) =>
		SEDES.find((x) => campus?.toLowerCase().includes(x.toLowerCase()));
	const [elegida, setElegida] = useState<string | null>(null);
	const sede = elegida ?? sedeDe(proxima?.campus) ?? sedeDe(datos.alumno.campus) ?? SEDES[0];
	const pabellon = proxima && sedeDe(proxima.campus) === sede ? pabellonDe(proxima) : null;
	const cuando =
		proxima &&
		(proxima.fecha === aIso(ahora)
			? `Hoy a las ${proxima.inicio}`
			: `${diaEscrito(deIso(proxima.fecha))} a las ${proxima.inicio}`);
	const elegir = () =>
		avisar(
			'Elige tu sede',
			'Verás su plano y cómo llegar.',
			SEDES.map((x) => ({ text: x, onPress: () => setElegida(x) }))
		);
	return (
		<Grupo
			titulo="Tu sede"
			derecha={
				<Pressable
					onPress={elegir}
					hitSlop={8}
					style={({ pressed }) => [s.elegir, pressed && s.presionado]}
					accessibilityRole="button"
					accessibilityLabel={`Sede ${sede}. Cambiar`}
				>
					<T l="detalleFuerte">{sede}</T>
					<Icono n="caret-down" tam={16} color={C.suave} />
				</Pressable>
			}
		>
			<Mapa plano={PLANOS[sede]} pabellon={pabellon} />
			{proxima && (
				<View style={s.clase}>
					<Icono
						n="map-pin"
						tam={24}
						color={modo === 'claro' || modo === 'oscuro' ? C.rojo : C.texto}
					/>
					<T l="cuerpoFuerte" style={s.todo}>
						{pabellon
							? `Tu próxima clase es en el pabellón ${pabellon}, aula ${proxima.aula}. ${cuando}.`
							: `Tu próxima clase es en ${lugarDe(proxima)}. ${cuando}.`}
					</T>
				</View>
			)}
			<Lista>
				<Fila
					icono="buildings"
					tono="oliva"
					titulo={`Campus ${sede}`}
					sub="Dirección y cómo llegar"
					onPress={() => onPagina(paginaSede(sede))}
				/>
				<Fila
					icono="bus"
					tono="naranja"
					titulo="Buses de la UPC"
					sub="Rutas, paraderos y horarios"
					onPress={() => onPagina(BUSES)}
				/>
			</Lista>
			<View style={s.pie}>
				<Pressable
					onPress={() => onPagina(MAPA_LICENCIA)}
					hitSlop={15}
					style={s.todo}
					accessibilityRole="link"
				>
					<T l="chico" c="suave">
						© colaboradores de OpenStreetMap
					</T>
				</Pressable>
				<View style={{ transform: [{ rotate: `${PLANOS[sede].norte + 90}deg` }] }}>
					<Icono n="arrow-left" tam={16} color={C.suave} />
				</View>
				<T l="chico" c="suave">
					Norte
				</T>
			</View>
		</Grupo>
	);
}

/** El pabellón de la próxima clase va en rojo. */
function Mapa({ plano, pabellon }: { plano: Plano; pabellon: string | null }) {
	const { C, s } = useEstilos(estilos);
	const [fondo, zona, caminos, edificios, letra] = C.mapa;
	const marcado = plano.pabellones.find((p) => p.letra === pabellon);
	const capa = (source: ImageSourcePropType, color: string) => (
		<Image source={source} tintColor={color} style={s.capa} />
	);
	const letras = plano.pabellones.map((p) => p.letra).join(', ');
	return (
		<View
			style={[s.mapa, { aspectRatio: ANCHO_PLANO / plano.alto, backgroundColor: fondo }]}
			accessible
			accessibilityRole="image"
			accessibilityLabel={`Plano de la sede${letras && `. Pabellones ${letras}`}`}
		>
			{capa(plano.zona, zona)}
			{capa(plano.caminos, caminos)}
			{capa(plano.edificios, edificios)}
			{marcado && capa(marcado.silueta, C.rojo)}
			{plano.pabellones.map((p) => (
				<View
					key={p.letra}
					style={[
						s.letra,
						{
							left: `${(p.x / ANCHO_PLANO) * 100}%`,
							top: `${(p.y / plano.alto) * 100}%`,
						},
					]}
				>
					<T
						l="detalleFuerte"
						color={p === marcado ? '#FFFFFF' : letra}
						maxFontSizeMultiplier={1.15}
					>
						{p.letra}
					</T>
				</View>
			))}
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		presionado: { opacity: 0.65 },
		mapa: { borderRadius: 24, overflow: 'hidden' },
		capa: { position: 'absolute', width: '100%', height: '100%' },
		letra: {
			position: 'absolute',
			width: 30,
			height: 20,
			marginLeft: -15,
			marginTop: -10,
			alignItems: 'center',
			justifyContent: 'center',
		},
		clase: { flexDirection: 'row', alignItems: 'center', gap: 10 },
		pie: { flexDirection: 'row', alignItems: 'center', gap: 6 },
		elegir: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 6,
			minHeight: 40,
			paddingHorizontal: 16,
			borderRadius: 20,
			backgroundColor: C.tarjeta,
		},
	})
);
