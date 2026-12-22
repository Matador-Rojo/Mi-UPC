import { Pressable, StyleSheet, View } from 'react-native';
import { minutosDe, tituloDe } from '../../upc/ciclo';
import { aIso, type Clase } from '../../upc/miupc';
import { CuadroCurso, Etiqueta, Pastilla } from '../../diseno/piezas';
import { enModos, esOscuro, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso, type Tono } from '../../diseno/tonos';

type Momento = 'pasada' | 'ahora' | 'falta';
export function momentoDe(c: Clase, ahora: Date): Momento {
	const hoy = aIso(ahora),
		minuto = ahora.getHours() * 60 + ahora.getMinutes();
	if (c.fecha !== hoy) return c.fecha < hoy ? 'pasada' : 'falta';
	return minutosDe(c.fin) <= minuto
		? 'pasada'
		: minutosDe(c.inicio) <= minuto
			? 'ahora'
			: 'falta';
}

/** "Ahora" con el color del curso; sobre fondos oscuros va en blanco. */
function Ahora({ tono }: { tono: Tono }) {
	const { modo } = useEstilos(estilos);
	return esOscuro(modo) ? (
		<Pastilla texto="Ahora" fondo="#FFFFFF" letra="#101114" />
	) : (
		<Pastilla
			texto="Ahora"
			fondo={modo === 'rojo' ? tono.circulo : tono.solido}
			letra="#FFFFFF"
		/>
	);
}

/** Una clase en una fila teñida de su color: qué, dónde, a qué hora y si ya terminó. */
export function FilaClase({
	clase,
	sub,
	momento,
	onPress,
}: {
	clase: Clase;
	sub: string;
	momento: Momento;
	onPress: () => void;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const tono = useTonoCurso()(clase.curso);
	const pasada = momento === 'pasada',
		ahora = momento === 'ahora';
	const [texto, suave] = pasada ? [C.texto, C.suave] : [tono.filaTexto, tono.filaSuave];
	return (
		<Pressable
			onPress={onPress}
			style={({ pressed }) => [
				s.fila,
				{
					backgroundColor: pasada
						? modo === 'negro'
							? 'transparent'
							: C.tarjeta
						: tono.fila,
				},
				modo === 'negro' && { borderColor: C.linea },
				ahora && modo !== 'rojo' && { borderWidth: 2, borderColor: tono.acento },
				pressed && s.presionado,
			]}
			accessibilityRole="button"
			accessibilityLabel={`${tituloDe(clase)}, ${clase.inicio}. ${sub}${pasada ? '. Terminó' : ahora ? '. Ahora' : ''}`}
		>
			<CuadroCurso curso={clase.curso} />
			<View style={s.texto}>
				<T l="cuerpoFuerte" color={texto} numberOfLines={2}>
					{tituloDe(clase)}
				</T>
				<T l="detalle" color={suave}>
					{sub}
				</T>
			</View>
			{pasada ? (
				<Etiqueta texto="Terminó" tono="bien" visto />
			) : (
				<>
					{ahora && <Ahora tono={tono} />}
					{!!clase.examen && <Etiqueta texto="Examen" tono="rojo" />}
					{!ahora && (
						<T l="hora" color={texto} maxFontSizeMultiplier={1.3}>
							{clase.inicio}
						</T>
					)}
				</>
			)}
		</Pressable>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({
		fila: {
			flexDirection: 'row',
			alignItems: 'center',
			gap: 12,
			minHeight: 62,
			paddingVertical: 7,
			paddingLeft: 8,
			paddingRight: 14,
			borderRadius: 22,
			borderWidth: 1,
			borderColor: 'transparent',
		},
		texto: { flex: 1 },
		presionado: { opacity: 0.65 },
	})
);
