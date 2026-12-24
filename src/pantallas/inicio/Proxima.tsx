import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Aro } from '../../diseno/Aro';
import { Dibujo } from '../../diseno/Dibujo';
import { Icono, type NombreIcono } from '../../diseno/Icono';
import { L } from '../../diseno/letras';
import { SignoCurso, useAparece } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import {
	claseFinal,
	cuandoAcabo,
	minutosDe,
	pabellonDe,
	proximaClase,
	sedeEn,
	sinFeriados,
	tituloDe,
} from '../../upc/ciclo';
import { aIso, deIso, DIAS, sumarDias, type Clase, type Horario } from '../../upc/miupc';

type Props = {
	horario?: Horario;
	ahora: Date;
	/** Los cursos del ciclo ya dejaron de mostrarse. */
	terminado: boolean;
	cargando: boolean;
	onHorario: () => void;
	onComoLlegar: () => void;
	onAula: () => void;
};

/** La clase que sigue hoy; si no hay más, cuándo es la próxima. */
export function Proxima(props: Props) {
	const { horario, ahora } = props;
	const hoy = aIso(ahora);
	const abiertas = horario ? sinFeriados(horario) : [];
	const proxima = proximaClase(abiertas, ahora);
	if (proxima && proxima.faltan !== null)
		return <DeHoy {...props} clase={proxima.clase} faltan={proxima.faltan} />;
	const final = claseFinal(abiertas, ahora);
	if (!proxima && (final || props.terminado))
		return props.terminado || !final ? (
			<Libre
				{...props}
				acabo
				titulo={'Ciclo\nterminado'}
				detalle="Cuando empiece el próximo, aquí verás tu próxima clase."
			/>
		) : (
			<Libre
				{...props}
				acabo
				titulo={'Clases\nterminadas'}
				detalle={cuandoAcabo(final, ahora)}
			/>
		);
	return (
		<Libre
			{...props}
			titulo={
				!horario
					? props.cargando
						? 'Buscando\ntu horario'
						: 'Falta\ntu horario'
					: horario.feriados[hoy]
						? 'Hoy es\nferiado'
						: abiertas.some((c) => c.fecha === hoy)
							? 'Terminaste\npor hoy'
							: 'Hoy no\ntienes clases'
			}
			siguiente={proxima?.clase}
		/>
	);
}

/** Cuánto falta, dentro del aro: minutos la última hora y horas antes. */
function reloj(clase: Clase, faltan: number) {
	if (faltan > 0) {
		const horas = Math.floor(faltan / 60),
			minutos = faltan % 60;
		return faltan < 60
			? { cifra: `${faltan}`, unidad: 'min', parte: 1 - faltan / 60 }
			: {
					cifra: minutos ? `${horas}:${String(minutos).padStart(2, '0')}` : `${horas}`,
					unidad: faltan === 60 ? 'hora' : 'horas',
					parte: 0,
				};
	}
	const dura = minutosDe(clase.fin) - minutosDe(clase.inicio);
	return { cifra: `${dura + faltan}`, unidad: 'quedan', parte: dura ? -faltan / dura : 1 };
}

function DeHoy({
	clase,
	faltan,
	onHorario,
	onComoLlegar,
	onAula,
}: Props & { clase: Clase; faltan: number }) {
	const { s } = useEstilos(estilos);
	const { width } = useWindowDimensions();
	const tono = useTonoCurso()(clase.curso);
	const lugar = clase.aula ?? 'Virtual';
	const { cifra, unidad, parte } = reloj(clase, faltan);
	const aparece = useAparece(500, 900);
	/** El ícono del curso se balancea una vez al abrir la app. */
	const gesto = {
		transform: [
			{
				rotate: aparece.interpolate({
					inputRange: [0, 0.35, 0.7, 1],
					outputRange: ['0deg', '-16deg', '10deg', '0deg'],
				}),
			},
		],
	};
	const pabellon = pabellonDe(clase);
	const donde = clase.aula
		? pabellon
			? `Pabellón ${pabellon}`
			: clase.campus && sedeEn(clase.campus)
		: null;
	// En Solano, cada letra ocupa cerca de 0.42 de su alto: así un aula de nombre largo entra sin partirse.
	const tam = Math.min(73, (width - 40 - 44 - 112 - 10) / (lugar.length * 0.42));
	const [boton, icono, accion]: [string, NombreIcono, () => void] = clase.aula
		? ['Cómo llegar', 'map-pin', onComoLlegar]
		: ['Aula virtual', 'laptop', onAula];
	return (
		<Pressable
			onPress={onHorario}
			style={({ pressed }) => [s.tarjeta, tono.tarjeta, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityLabel={`${tituloDe(clase)}, ${lugar}, de ${clase.inicio} a ${clase.fin}. ${
				faltan > 0 ? `Empieza en ${cifra} ${unidad}` : `Quedan ${cifra} minutos`
			}`}
			accessibilityHint="Abre el horario completo"
		>
			<View style={s.arriba}>
				<View style={s.todo}>
					<View style={s.curso}>
						<Animated.View style={gesto}>
							<SignoCurso curso={clase.curso} tam={24} color={tono.cifra} />
						</Animated.View>
						<T l="tarjeta" color={tono.sobre} style={s.todo} numberOfLines={2}>
							{tituloDe(clase)}
						</T>
					</View>
					<T
						style={{ ...L.aula, fontSize: tam, lineHeight: Math.max(48, tam * 0.94) }}
						color={tono.sobre}
						maxFontSizeMultiplier={1}
						numberOfLines={1}
					>
						{lugar}
					</T>
					<T color={tono.sobreSuave}>
						{clase.inicio} a {clase.fin}
					</T>
				</View>
				<Aro tam={112} grosor={11} parte={parte} color={tono.cifra} via={tono.via}>
					<T
						l="pantalla"
						color={tono.sobre}
						style={cifra.length > 3 && s.cifraLarga}
						maxFontSizeMultiplier={1}
					>
						{cifra}
					</T>
					<T
						l="chicoFuerte"
						color={tono.sobreSuave}
						style={s.unidad}
						maxFontSizeMultiplier={1}
					>
						{unidad}
					</T>
				</Aro>
			</View>
			<View style={s.abajo}>
				<Pressable
					onPress={accion}
					style={({ pressed }) => [s.boton, pressed && s.presionado]}
					hitSlop={4}
					accessibilityRole="button"
				>
					<Icono n={icono} tam={20} color="#14183A" />
					<T l="detalleFuerte" color="#14183A" maxFontSizeMultiplier={1.3}>
						{boton}
					</T>
				</Pressable>
				{!!donde && (
					<T l="detalle" color={tono.sobreSuave} style={s.todo} numberOfLines={2}>
						{donde}
					</T>
				)}
			</View>
		</Pressable>
	);
}

function Libre({
	titulo,
	detalle = 'No hay más clases en tu horario.',
	acabo,
	siguiente,
	ahora,
	onHorario,
}: Props & {
	titulo: string;
	/** Lo que dice si no hay una clase siguiente. */
	detalle?: string;
	/** Ya no quedan clases en el ciclo. */
	acabo?: boolean;
	siguiente?: Clase;
}) {
	const { C, s } = useEstilos(estilos);
	const cuando =
		siguiente &&
		(siguiente.fecha === sumarDias(aIso(ahora), 1)
			? 'mañana'
			: `el ${DIAS[deIso(siguiente.fecha).getDay()].toLowerCase()} ${deIso(siguiente.fecha).getDate()}`);
	return (
		<Pressable
			onPress={onHorario}
			style={({ pressed }) => [s.tarjeta, C.panel, pressed && s.presionado]}
			accessibilityRole="button"
			accessibilityHint="Abre el horario completo"
		>
			<View style={s.arriba}>
				{/* Con letra grande se achica: si no, «terminadas» se parte. */}
				<T l="pantalla" style={[s.todo, s.libre]} numberOfLines={2} adjustsFontSizeToFit>
					{titulo}
				</T>
				<Dibujo n={acabo ? 'mochila' : 'sol'} tam={96} color={C.sol} />
			</View>
			<View>
				<T color={C.panelSuave}>
					{siguiente ? `La próxima es ${cuando} a las ${siguiente.inicio}.` : detalle}
				</T>
				{siguiente && (
					<T l="cuerpoFuerte">
						{tituloDe(siguiente)}, {siguiente.aula ?? 'Virtual'}
					</T>
				)}
			</View>
		</Pressable>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		todo: { flex: 1 },
		presionado: { opacity: 0.75 },
		tarjeta: {
			minHeight: 218,
			borderRadius: 32,
			padding: 22,
			gap: 14,
			justifyContent: 'space-between',
		},
		arriba: { flexDirection: 'row', gap: 10 },
		curso: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 6 },
		cifraLarga: { fontSize: 32, lineHeight: 38 },
		unidad: { marginTop: -4 },
		abajo: { flexDirection: 'row', alignItems: 'center', gap: 14 },
		boton: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 7,
			minHeight: 42,
			borderRadius: 21,
			paddingLeft: 13,
			paddingRight: 17,
			backgroundColor: '#FFFFFF',
		},
		libre: { fontSize: 46, lineHeight: 47 },
	})
);
