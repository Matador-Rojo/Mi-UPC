import { Text, type TextProps } from 'react-native';
import { L } from './letras';
import { useColores } from './tema';

type Tinta =
	| 'texto'
	| 'suave'
	| 'enlace'
	| 'bien'
	| 'ambar'
	| 'sobreBoton'
	| 'sobreElegido'
	| 'sobreDestacado'
	| 'destacadoSuave';
type PropsTexto = TextProps & {
	/** Tamaño, de `letras.ts`. */
	l?: keyof typeof L;
	/** Color, de `tema.ts`. */
	c?: Tinta;
	/** Color suelto, para lo que va sobre el color de un curso. */
	color?: string;
};

/** Todo el texto de la app pasa por aquí. */
export function T({ l = 'cuerpo', c = 'texto', color, style, ...resto }: PropsTexto) {
	const { C } = useColores();
	return <Text {...resto} style={[L[l], { color: color ?? C[c] }, style]} />;
}
