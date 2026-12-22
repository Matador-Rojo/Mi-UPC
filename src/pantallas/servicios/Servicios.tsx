import { Pressable, StyleSheet, View } from 'react-native';
import { Aro } from '../../diseno/Aro';
import { Icono } from '../../diseno/Icono';
import { Pantalla, type Refresco } from '../../diseno/Pantalla';
import {
	Accesos,
	Boton,
	Etiqueta,
	Fila,
	Grupo,
	Linea,
	Lista,
	Pastilla,
	Tarjeta,
	Vacio,
} from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonos } from '../../diseno/tonos';
import { useAhora } from '../../telefono/useAhora';
import { fechaCuota, montoCorto, type Pago, type Reserva, type Tramite } from '../../upc/ciclo';
import { entregasGuardadas, type Datos } from '../../upc/datosLocales';
import {
	AULA_VIRTUAL,
	COMPROBANTES,
	EXPLORA,
	MAS_SERVICIOS,
	PAGOS,
	PORTAL_ESTUDIANTE,
	RESERVAS,
	TRAMITES,
} from '../../upc/enlaces';
import { aIso, deIso } from '../../upc/miupc';
import { type Pagina } from '../../web/PaginaWeb';
import { Sede } from './Sede';

/** Todo lo que ofrece la UPC fuera de las clases. Muestra el estado; pagar, reservar o pedir se hace en la página de la UPC. */
export function Servicios({
	datos,
	refresco,
	onPagina,
	onCatalogo,
}: {
	datos: Datos;
	refresco: Refresco;
	onPagina: (p: Pagina) => void;
	onCatalogo: () => void;
}) {
	const ahora = useAhora();
	const { pagos, tramites, reservas, servicios } = datos.ciclo ?? {};
	const falta = (que: string) =>
		refresco.cargando ? `Buscando ${que}…` : `Todavía no se pudo leer ${que}.`;
	/** La dirección la da UPC en su lista de servicios; si no llegó, se abre la lista en el portal. */
	const servicio = (patron: RegExp) => () => {
		const x = servicios?.find((v) => patron.test(v.nombre));
		onPagina(x ? { titulo: x.nombre, url: x.url } : MAS_SERVICIOS);
	};
	const tareas = entregasGuardadas(datos.alumno.codUsuario).filter(({ vence }) => {
		const falta = Date.parse(vence) - ahora.getTime();
		return falta > 0 && falta < 7 * 864e5;
	}).length;
	return (
		<Pantalla titulo="Servicios" refresco={refresco}>
			<AulaVirtual tareas={tareas} onEntrar={() => onPagina(AULA_VIRTUAL)} />
			<Grupo titulo="Pagos">
				<Pagos pagos={pagos} vacio={falta('tus pagos')} ahora={ahora} onPagina={onPagina} />
			</Grupo>
			<Grupo titulo="Trámites y reservas">
				<TramitesYReservas
					tramites={tramites}
					reservas={reservas}
					vacio={falta('tus trámites y reservas')}
					onPagina={onPagina}
				/>
			</Grupo>
			<Grupo
				titulo="Más servicios"
				accion="Ver todos"
				onAccion={servicios?.length ? onCatalogo : () => onPagina(MAS_SERVICIOS)}
			>
				<Accesos
					accesos={[
						{
							icono: 'books',
							nombre: 'Biblioteca',
							tono: 'verde',
							onPress: servicio(/bibliotec|centro de informaci/i),
						},
						{
							icono: 'shopping-bag',
							nombre: 'Tienda',
							tono: 'indigo',
							onPress: servicio(/tienda/i),
						},
						{
							icono: 'globe',
							nombre: 'Explora UPC',
							tono: 'azul',
							onPress: () => onPagina(EXPLORA),
						},
						{
							icono: 'buildings',
							nombre: 'Portal',
							tono: 'naranja',
							onPress: () => onPagina(PORTAL_ESTUDIANTE),
						},
					]}
				/>
			</Grupo>
			<Sede datos={datos} ahora={ahora} onPagina={onPagina} />
		</Pantalla>
	);
}

function AulaVirtual({ tareas, onEntrar }: { tareas: number; onEntrar: () => void }) {
	const { modo, C, s } = useEstilos(estilos);
	const [titulo, texto, boton, letra] = {
		claro: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#C70812'],
		rojo: ['#14183A', '#4A5072', '#BE1030', '#FFFFFF'],
		oscuro: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#C70812'],
		negro: ['#000000', '#4A4C55', '#000000', '#FFFFFF'],
	}[modo];
	return (
		<Pressable
			onPress={onEntrar}
			style={({ pressed }) => [s.aula, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityLabel="Entrar al aula virtual"
		>
			<View style={s.dibujo}>
				<Icono n="laptop" tam={150} color={C.sobreBoton} />
			</View>
			<View>
				<T l="bloque" color={titulo}>
					Aula virtual
				</T>
				<T color={texto}>
					{tareas
						? `${tareas} ${tareas === 1 ? 'tarea' : 'tareas'} para esta semana`
						: 'Tus cursos, tareas y foros'}
				</T>
			</View>
			<Pastilla texto="Entrar" fondo={boton} letra={letra} />
		</Pressable>
	);
}

/** El que sigue, en grande y con los días que faltan; los demás, en filas. */
function Pagos({
	pagos,
	vacio,
	ahora,
	onPagina,
}: {
	pagos?: Pago[];
	vacio: string;
	ahora: Date;
	onPagina: (p: Pagina) => void;
}) {
	const { C, s } = useEstilos(estilos);
	const naranja = useTonos()('naranja').acento;
	const hoy = aIso(ahora);
	const abrir = () => onPagina(PAGOS);
	const comprobantes = (
		<Fila
			icono="file-text"
			tono="verde"
			titulo="Comprobantes"
			sub="Boletas de tus pagos"
			onPress={() => onPagina(COMPROBANTES)}
		/>
	);
	const [primero, ...resto] = pagos ?? [];
	if (!primero)
		return (
			<Lista>
				<Fila
					icono="credit-card"
					tono="rojo"
					titulo={pagos ? 'No tienes pagos pendientes' : 'Mis pagos'}
					sub={pagos ? null : vacio}
					onPress={abrir}
				/>
				{comprobantes}
			</Lista>
		);
	const dias =
		primero.vence &&
		Math.round((deIso(primero.vence).getTime() - deIso(hoy).getTime()) / 864e5);
	return (
		<Tarjeta style={s.pagos}>
			<Pressable
				onPress={abrir}
				style={({ pressed }) => [s.cuota, pressed && s.presionado]}
				accessibilityRole="button"
			>
				<View style={s.todo}>
					<T l="detalle" c="suave">
						{primero.nombre}
					</T>
					<T l="pantalla" numberOfLines={1} adjustsFontSizeToFit>
						{montoCorto(primero)}
					</T>
				</View>
				{typeof dias === 'number' && dias >= 0 && (
					// El aro cuenta el último mes.
					<Aro tam={62} grosor={8} parte={1 - dias / 30} color={naranja} via={C.linea}>
						<T l="seccion" maxFontSizeMultiplier={1}>
							{dias}
						</T>
					</Aro>
				)}
				{!!primero.vence && (
					<View>
						<T l="cuerpoFuerte">
							{Number(dias) < 0 ? 'Venció el' : dias === 1 ? 'día' : 'días'}
						</T>
						<T l="chico" c="suave">
							{fechaCuota(primero.vence)}
						</T>
					</View>
				)}
			</Pressable>
			{resto.map((p, i) => (
				<View key={i}>
					<Linea />
					<Fila
						icono="credit-card"
						tono="rojo"
						titulo={p.nombre}
						sub={
							p.vence &&
							`${p.vence < hoy ? 'Venció' : 'Vence'} el ${fechaCuota(p.vence)}`
						}
						derecha={<T l="principal">{montoCorto(p)}</T>}
						onPress={abrir}
					/>
				</View>
			))}
			<Linea />
			{comprobantes}
		</Tarjeta>
	);
}

function TramitesYReservas({
	tramites,
	reservas,
	vacio,
	onPagina,
}: {
	tramites?: Tramite[];
	reservas?: Reserva[];
	vacio: string;
	onPagina: (p: Pagina) => void;
}) {
	const { s } = useEstilos(estilos);
	const hay = !!tramites?.length || !!reservas?.length;
	return (
		<>
			<View style={s.botones}>
				<View style={s.todo}>
					<Boton
						chico
						tipo="suave"
						icono="file-text"
						texto="Nuevo trámite"
						onPress={() => onPagina(TRAMITES)}
					/>
				</View>
				<View style={s.todo}>
					<Boton
						chico
						tipo="suave"
						icono="users-three"
						texto="Reservar cubículo"
						onPress={() => onPagina(RESERVAS)}
					/>
				</View>
			</View>
			{hay ? (
				<Lista>
					{tramites?.map((t, i) => (
						<Fila
							key={`tramite ${i}`}
							icono="file-text"
							tono="naranja"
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
							onPress={() => onPagina(TRAMITES)}
						/>
					))}
					{reservas?.map((r, i) => (
						<Fila
							key={`reserva ${i}`}
							icono="users-three"
							tono="indigo"
							titulo={[r.nombre, r.lugar].filter(Boolean).join(', ')}
							sub={r.cuando}
							onPress={() => onPagina(RESERVAS)}
						/>
					))}
				</Lista>
			) : (
				<Vacio>
					{tramites && reservas ? 'No tienes trámites ni reservas en proceso.' : vacio}
				</Vacio>
			)}
		</>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		presionado: { opacity: 0.75 },
		aula: {
			minHeight: 158,
			borderRadius: 32,
			padding: 22,
			gap: 14,
			alignItems: 'flex-start',
			justifyContent: 'space-between',
			overflow: 'hidden',
			backgroundColor: C.boton,
			marginTop: -8,
		},
		dibujo: { position: 'absolute', right: -16, top: 18, opacity: 0.24 },
		pagos: { paddingVertical: 4 },
		cuota: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 92 },
		botones: { flexDirection: 'row', gap: 10 },
	})
);
