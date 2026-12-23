import { type ComponentProps } from 'react';
import { StyleSheet } from 'react-native';
import { Aro } from './Aro';
import { useColores } from './tema';
import { T } from './Texto';
import { useCuenta } from './useCuenta';

/** Una nota que cuenta hasta su valor. Sin `desdeCero` solo cuenta si cambia mientras la ves. */
export function Cuenta({
	valor,
	desdeCero,
	espera,
	decimales = 1,
	...texto
}: Omit<ComponentProps<typeof T>, 'children'> & {
	valor: number;
	desdeCero?: boolean;
	espera?: number;
	decimales?: number;
}) {
	const visto = useCuenta(valor, desdeCero, espera);
	return (
		<T {...texto} accessibilityLabel={valor.toFixed(decimales)}>
			{visto.toFixed(decimales)}
		</T>
	);
}

/** Cuánto llevas de un total: al aparecer, el aro se llena y el número sube a la vez. */
export function AroCuenta({
	valor,
	total,
	color,
	tam = 92,
	decimales = 0,
	l = 'bloque',
}: {
	valor: number;
	total: number;
	color: string;
	tam?: number;
	decimales?: number;
	l?: ComponentProps<typeof T>['l'];
}) {
	const { C } = useColores();
	const visto = useCuenta(valor, true, 250);
	return (
		<Aro
			tam={tam}
			grosor={Math.round(tam * 0.118)}
			parte={total ? visto / total : 0}
			color={color}
			via={C.linea}
		>
			<T l={l} maxFontSizeMultiplier={1} accessibilityLabel={valor.toFixed(decimales)}>
				{visto.toFixed(decimales)}
			</T>
			<T l="chico" c="suave" style={s.pegado} maxFontSizeMultiplier={1}>
				de {total || '—'}
			</T>
		</Aro>
	);
}

const s = StyleSheet.create({ pegado: { marginTop: -4 } });
