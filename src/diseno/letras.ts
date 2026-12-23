/** Solano Gothic, la letra del TIU, para títulos y cifras grandes; Public Sans para todo lo que se lee. */
export const F = {
	texto: 'PublicSans',
	rotulo: 'SolanoProBold',
	/** Solo para el nombre en el TIU. */
	tiu: 'SolanoBold',
	iconos: 'Phosphor',
	iconosRellenos: 'PhosphorFill',
};

const letra = (fontSize: number, lineHeight: number, fontWeight: '500' | '700') => ({
	fontFamily: F.texto,
	fontSize,
	lineHeight,
	fontWeight,
});
/** Solano solo tiene un grosor: sin `fontWeight`, para que Android no la engorde. */
const rotulo = (fontSize: number, lineHeight: number) => ({
	fontFamily: F.rotulo,
	fontSize,
	lineHeight,
	includeFontPadding: false,
});

export const L = {
	/** La nota de un curso, el aula de tu próxima clase y tu promedio. */
	nota: rotulo(95, 90),
	aula: rotulo(73, 72),
	/** Lo principal de una pantalla de Académico. */
	cabeza: rotulo(48, 50),
	pantalla: rotulo(39, 44),
	cifra: rotulo(38, 42),
	bloque: rotulo(32, 36),
	seccion: rotulo(27, 32),
	principal: letra(20, 26, '700'),
	boton: letra(17, 22, '700'),
	tarjeta: letra(17.5, 23, '700'),
	hora: { ...letra(18, 23, '700'), fontVariant: ['tabular-nums' as const] },
	cuerpo: letra(16, 22, '500'),
	cuerpoFuerte: letra(16, 21, '700'),
	detalle: letra(14, 19, '500'),
	detalleFuerte: letra(14, 19, '700'),
	chico: letra(13, 17, '500'),
	chicoFuerte: letra(13, 17, '700'),
};
