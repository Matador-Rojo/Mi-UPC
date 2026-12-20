import { useState } from 'react';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { avisar } from './Avisos';
import { diaEscrito, fechaCuota, pabellonDe, proximaClase, type Servicio } from './ciclo';
import { type Datos } from './datosLocales';
import {
	AULA_VIRTUAL,
	BUSES,
	COMPROBANTES,
	EXPLORA,
	MAPA_LICENCIA,
	MAS_SERVICIOS,
	PAGOS,
	paginaSede,
	PORTAL_ESTUDIANTE,
	RESERVAS,
	SEDES,
	TRAMITES,
} from './enlaces';
import { enModos, useEstilos } from './estilo';
import { Icono, type NombreIcono } from './Icono';
import { aIso, deIso } from './miupc';
import { type Pagina } from './Perfil';
import { ANCHO_PLANO, PLANOS, type Plano } from './planos';
import {
	Circulo,
	Cuadro,
	Etiqueta,
	Fila,
	Grupo,
	Lista,
	lugarDe,
	Pantalla,
	Subpantalla,
	T,
	Tarjeta,
	Vacio,
	type Refresco,
} from './piezas';
import { useAhora } from './useAhora';

const iconoDe = (nombre: string): NombreIcono =>
	/bibliotec/i.test(nombre)
		? 'books'
		: /cub[ií]culo|reserva|sala/i.test(nombre)
			? 'users-three'
			: /tienda/i.test(nombre)
				? 'shopping-bag'
				: /aula/i.test(nombre)
					? 'laptop'
					: 'globe';
const aPagina = (x: Servicio): Pagina => ({ titulo: x.nombre, url: x.url });

/** Todo lo que ofrece la UPC fuera de las clases. Muestra el estado; pagar, reservar o pedir se hace en la página de la UPC. */
export function Servicios({
	datos,
	refresco,
	onPagina,
	onTodos,
}: {
	datos: Datos;
	refresco: Refresco;
	onPagina: (p: Pagina) => void;
	onTodos: () => void;
}) {
	const { s } = useEstilos(estilos);
	const ahora = useAhora();
	const { pagos, tramites, reservas, servicios } = datos.ciclo ?? {};
	const falta = (que: string) =>
		refresco.cargando ? `Buscando ${que}…` : `Todavía no se pudo leer ${que}.`;
	/** La dirección la da UPC en su lista de servicios; si no llegó, se abre la lista en el portal. */
	const servicio = (patron: RegExp, otra = MAS_SERVICIOS) => {
		const x = servicios?.find((v) => patron.test(v.nombre));
		return () => onPagina(x ? aPagina(x) : otra);
	};

	return (
		<Pantalla
			titulo="Servicios"
			sub="Pagos, trámites, reservas y más"
			refresco={refresco}
			derecha={
				<Circulo
					icono="question"
					etiqueta="Ayuda en Explora UPC"
					onPress={() => onPagina(EXPLORA)}
				/>
			}
		>
			<View style={s.g10}>
				<Lista>
					<Fila
						primera
						icono="laptop"
						tinta="rojo"
						titulo="Aula virtual"
						sub="Completa, dentro de la app"
						onPress={() => onPagina(AULA_VIRTUAL)}
					/>
				</Lista>
				<View style={s.cuadros}>
					<Cuadro
						icono="buildings"
						nombre="Portal del Estudiante"
						onPress={() => onPagina(PORTAL_ESTUDIANTE)}
					/>
					<Cuadro
						icono="users-three"
						nombre="Cubículos"
						onPress={servicio(/cub[ií]culo/i, RESERVAS)}
					/>
					<Cuadro
						icono="books"
						nombre="Biblioteca"
						onPress={servicio(/bibliotec|centro de informaci/i)}
					/>
				</View>
				<View style={s.cuadros}>
					<Cuadro
						icono="shopping-bag"
						nombre="Tienda online"
						onPress={servicio(/tienda/i)}
					/>
					<Cuadro icono="globe" nombre="Explora UPC" onPress={() => onPagina(EXPLORA)} />
					<Cuadro
						icono="squares-four"
						nombre="Todos los servicios"
						onPress={servicios?.length ? onTodos : () => onPagina(MAS_SERVICIOS)}
					/>
				</View>
			</View>

			<Grupo titulo="Pagos">
				<Lista>
					{pagos?.map((p, i) => (
						<Fila
							key={i}
							primera={!i}
							icono="credit-card"
							titulo={p.nombre}
							sub={
								p.vence &&
								`${p.vence < aIso(ahora) ? 'Venció' : 'Vence'} el ${fechaCuota(p.vence)}`
							}
							derecha={<T l="cifra">{p.monto.replace(/\.00$/, '')}</T>}
							onPress={() => onPagina(PAGOS)}
						/>
					))}
					{!pagos?.length && (
						<Fila
							primera
							icono="credit-card"
							titulo={pagos ? 'No tienes pagos pendientes' : 'Mis pagos'}
							sub={pagos ? null : falta('tus pagos')}
							onPress={() => onPagina(PAGOS)}
						/>
					)}
					<Fila
						icono="file-text"
						titulo="Comprobantes"
						sub="Boletas de tus pagos"
						onPress={() => onPagina(COMPROBANTES)}
					/>
				</Lista>
			</Grupo>

			<Grupo titulo="Trámites" accion="Nuevo trámite" onAccion={() => onPagina(TRAMITES)}>
				{!tramites ? (
					<Vacio>{falta('tus trámites')}</Vacio>
				) : !tramites.length ? (
					<Vacio>No tienes trámites en proceso.</Vacio>
				) : (
					<Lista>
						{tramites.map((t, i) => (
							<Fila
								key={i}
								primera={!i}
								icono="file-text"
								titulo={t.nombre}
								sub={t.pedido && `Pedido el ${fechaCuota(t.pedido)}`}
								derecha={
									<Etiqueta
										texto={t.estado}
										tono={
											/atendid|entregad|listo|finaliz|descarg/i.test(t.estado)
												? 'bien'
												: 'ambar'
										}
									/>
								}
							/>
						))}
					</Lista>
				)}
			</Grupo>

			<Grupo titulo="Reservas" accion="Reservar" onAccion={() => onPagina(RESERVAS)}>
				{!reservas ? (
					<Vacio>{falta('tus reservas')}</Vacio>
				) : !reservas.length ? (
					<Vacio>No tienes reservas.</Vacio>
				) : (
					<Lista>
						{reservas.map((r, i) => (
							<Fila
								key={i}
								primera={!i}
								icono="users-three"
								titulo={[r.nombre, r.lugar].filter(Boolean).join(', ')}
								sub={r.cuando}
								onPress={() => onPagina(RESERVAS)}
							/>
						))}
					</Lista>
				)}
			</Grupo>

			<Sede datos={datos} ahora={ahora} onPagina={onPagina} />
		</Pantalla>
	);
}

/** Plano de la sede con sus pabellones; el de la próxima clase va en rojo. */
function Mapa({ plano, pabellon }: { plano: Plano; pabellon: string | null }) {
	const { C, s } = useEstilos(estilos);
	const marcado = plano.pabellones.find((p) => p.letra === pabellon);
	const capa = (source: ImageSourcePropType, color: string) => (
		<Image source={source} tintColor={color} style={s.capa} />
	);
	const letras = plano.pabellones.map((p) => p.letra).join(', ');
	return (
		<View
			style={[s.mapa, { aspectRatio: ANCHO_PLANO / plano.alto }]}
			accessible
			accessibilityRole="image"
			accessibilityLabel={`Plano de la sede${letras && `. Pabellones ${letras}`}`}
		>
			{capa(plano.zona, C.bienSuave)}
			{capa(plano.caminos, C.tarjeta)}
			{capa(plano.edificios, C.lila)}
			{marcado && capa(marcado.silueta, C.boton)}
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
						c={p === marcado ? 'sobreBoton' : 'texto'}
						maxFontSizeMultiplier={1.15}
					>
						{p.letra}
					</T>
				</View>
			))}
		</View>
	);
}

/** Mapa y buses. */
function Sede({
	datos,
	ahora,
	onPagina,
}: {
	datos: Datos;
	ahora: Date;
	onPagina: (p: Pagina) => void;
}) {
	const { C, s } = useEstilos(estilos);
	const [sede, setSede] = useState(
		() =>
			SEDES.find((x) => datos.alumno.campus.toLowerCase().includes(x.toLowerCase())) ??
			SEDES[0]
	);
	const { horario } = datos;
	const proxima =
		horario &&
		proximaClase(
			horario.clases.filter((c) => c.aula && !horario.feriados[c.fecha]),
			ahora
		)?.clase;
	const aqui = !!proxima?.campus?.toLowerCase().includes(sede.toLowerCase());
	const pabellon = proxima && aqui ? pabellonDe(proxima) : null;
	const cuando =
		proxima &&
		(proxima.fecha === aIso(ahora)
			? `Hoy a las ${proxima.inicio}`
			: `${diaEscrito(deIso(proxima.fecha))} a las ${proxima.inicio}`);
	const elegir = () =>
		avisar('Elige tu sede', 'Verás su plano y cómo llegar.', [
			...SEDES.map((x) => ({ text: x, onPress: () => setSede(x) })),
		]);
	return (
		<Grupo
			titulo="Mapa y buses de tu sede"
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
			<Tarjeta style={s.sede}>
				<Mapa plano={PLANOS[sede]} pabellon={pabellon} />
				{proxima && (
					<View style={s.pin}>
						<Icono n="map-pin" color={C.rojo} />
						<T l="detalleFuerte" style={{ flex: 1 }}>
							{pabellon
								? `Tu próxima clase es en el pabellón ${pabellon}, aula ${proxima.aula}. ${cuando}.`
								: `Tu próxima clase es en ${lugarDe(proxima)}. ${cuando}.`}
						</T>
					</View>
				)}
				<View>
					<Fila
						icono="buildings"
						titulo={`Campus ${sede}`}
						sub="Dirección y cómo llegar"
						onPress={() => onPagina(paginaSede(sede))}
					/>
					<Fila
						icono="bus"
						titulo="Buses de la UPC"
						sub="Rutas, paraderos y horarios"
						onPress={() => onPagina(BUSES)}
					/>
				</View>
			</Tarjeta>
			<View style={s.pie}>
				<Pressable
					onPress={() => onPagina(MAPA_LICENCIA)}
					hitSlop={15}
					style={{ flex: 1 }}
					accessibilityRole="link"
				>
					<T l="detalle" c="suave">
						© colaboradores de OpenStreetMap
					</T>
				</Pressable>
				<View style={{ transform: [{ rotate: `${PLANOS[sede].norte + 90}deg` }] }}>
					<Icono n="arrow-left" tam={16} color={C.suave} />
				</View>
				<T l="detalle" c="suave">
					Norte
				</T>
			</View>
		</Grupo>
	);
}

/** La lista completa de servicios que publica Mi UPC. */
export function TodosLosServicios({
	servicios,
	onPagina,
	onVolver,
}: {
	servicios: Servicio[];
	onPagina: (p: Pagina) => void;
	onVolver: () => void;
}) {
	return (
		<Subpantalla titulo="Todos los servicios" onVolver={onVolver}>
			<Lista>
				{servicios.map((x, i) => (
					<Fila
						key={x.nombre}
						primera={!i}
						icono={iconoDe(x.nombre)}
						titulo={x.nombre}
						onPress={() => onPagina(aPagina(x))}
					/>
				))}
			</Lista>
		</Subpantalla>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		presionado: { opacity: 0.65 },
		g10: { gap: 10 },
		cuadros: { flexDirection: 'row', gap: 10 },
		sede: { paddingBottom: 4 },
		mapa: { borderRadius: 12, overflow: 'hidden', backgroundColor: C.recuadro },
		capa: { position: 'absolute', width: '100%', height: '100%' },
		pie: { flexDirection: 'row', alignItems: 'center', gap: 6 },
		letra: {
			position: 'absolute',
			width: 30,
			height: 20,
			marginLeft: -15,
			marginTop: -10,
			alignItems: 'center',
			justifyContent: 'center',
		},
		pin: { flexDirection: 'row', alignItems: 'center', gap: 8 },
		elegir: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 6,
			paddingVertical: 7,
			paddingHorizontal: 12,
			borderRadius: 10,
			borderWidth: 1,
			borderColor: C.linea,
			backgroundColor: C.tarjeta,
		},
	})
);
