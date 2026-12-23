import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { T } from '../../diseno/Texto';
import { useCuenta } from '../../diseno/useCuenta';

/** Lo principal de Historial, Malla o Requisitos, directo sobre el fondo. Un número sube desde cero al entrar. */
export function Cabeza({
	rotulo,
	valor,
	resto,
	derecha,
}: {
	rotulo: string;
	valor: number | string;
	/** Sigue al número: "de 55". */
	resto?: string;
	derecha?: ReactNode;
}) {
	return (
		<View style={s.cabeza}>
			<View
				style={s.todo}
				accessible
				accessibilityLabel={`${rotulo}: ${valor} ${resto ?? ''}`}
			>
				<T l="detalle" c="suave">
					{rotulo}
				</T>
				<View style={s.renglon}>
					{typeof valor === 'number' ? (
						<Numero valor={valor} />
					) : (
						<T l="pantalla" maxFontSizeMultiplier={1.2}>
							{valor}
						</T>
					)}
					{!!resto && <T c="suave">{resto}</T>}
				</View>
			</View>
			{!!derecha && (
				<T l="detalle" c="suave" style={s.derecha}>
					{derecha}
				</T>
			)}
		</View>
	);
}

function Numero({ valor }: { valor: number }) {
	return (
		<T l="cabeza" maxFontSizeMultiplier={1.2}>
			{Math.round(useCuenta(valor, true, 250))}
		</T>
	);
}

const s = StyleSheet.create({
	todo: { flex: 1 },
	cabeza: {
		flexDirection: 'row',
		alignItems: 'flex-end',
		gap: 12,
		marginHorizontal: 4,
		marginBottom: -10,
	},
	renglon: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 },
	derecha: { textAlign: 'right', paddingBottom: 4 },
});
