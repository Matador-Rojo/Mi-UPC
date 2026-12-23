import { StyleSheet, View } from 'react-native';
import { type Estreno } from '../../app/useActualizaciones';
import { Icono, type NombreIcono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Fila, Lista } from '../../diseno/piezas';
import { bienSobre, useColores } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { type NombreTono } from '../../diseno/tonos';
import { contar } from '../../telefono/actualizador';
import { PARTES } from './partes';

/** A dónde puede llevar una novedad. En las notas se escribe `<!-- abre: Horario -->`. */
const SIGNOS: Record<string, [NombreIcono, NombreTono]> = {
	Inicio: ['house', 'indigo'],
	Cursos: ['books', 'azul'],
	Académico: ['graduation-cap', 'verde'],
	Servicios: ['squares-four', 'naranja'],
	Horario: ['calendar-blank', 'indigo'],
	Avisos: ['bell', 'naranja'],
	Perfil: ['identification-card', 'azul'],
	Versiones: ['sparkle', 'indigo'],
};

/** Lo primero que se ve al abrir una versión recién instalada: qué trae y dónde probarlo. */
export function Estrenada({
	estreno: { version, notas },
	onIr,
	onCerrar,
}: {
	estreno: Estreno;
	onIr: (destino: string) => void;
	onCerrar: () => void;
}) {
	const { modo, C } = useColores();
	const novedades = notas.secciones.find((x) => x.tipo === 'novedades')?.puntos ?? [];
	const resto = notas.secciones.filter((x) => x.tipo !== 'novedades');
	const seTocan = novedades.some((p) => p.abre && SIGNOS[p.abre]);
	return (
		<Subpantalla
			titulo="Lo nuevo"
			onVolver={onCerrar}
			pie={<Boton texto="Empezar" onPress={onCerrar} />}
		>
			<View style={s.arriba}>
				<Icono n="seal-check" tam={56} color={bienSobre(C, modo)} />
				<T l="pantalla" style={s.centro} accessibilityRole="header">
					Ya tienes la {version}
				</T>
				<T c="suave" style={s.centro}>
					{seTocan ? 'Toca una novedad para probarla' : notas.resumen}
				</T>
			</View>
			{novedades.length > 0 && (
				<Lista>
					{novedades.map((p, i) => {
						const signo = p.abre ? SIGNOS[p.abre] : undefined;
						return (
							<Fila
								key={i}
								icono={signo?.[0] ?? PARTES.novedades.icono}
								tono={signo?.[1] ?? PARTES.novedades.tono}
								titulo={(p.titulo || p.texto).replace(/\.$/, '')}
								sub={p.titulo ? p.texto : undefined}
								onPress={signo ? () => onIr(p.abre!) : undefined}
							/>
						);
					})}
				</Lista>
			)}
			{resto.length > 0 && (
				<Lista>
					<Fila
						icono={PARTES[resto[0].tipo].icono}
						tono={PARTES[resto[0].tipo].tono}
						titulo={contar([{ resumen: '', secciones: resto }])}
						sub="Mira el detalle"
						onPress={() => onIr('Versiones')}
					/>
				</Lista>
			)}
		</Subpantalla>
	);
}

const s = StyleSheet.create({
	arriba: { alignItems: 'center', gap: 6 },
	centro: { textAlign: 'center' },
});
