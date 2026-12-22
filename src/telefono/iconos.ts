type IconoTema = 'claro' | 'rojo' | 'oscuro' | 'negro';
export type IdIcono = IconoTema | `navidad_${IconoTema}`;

export const ICONO_DEFECTO: IdIcono = 'claro';
export const CLAVE_ICONO = 'icono_app';

/** `rojo` es el ícono del tema Carmesí: conserva su nombre para no perder lo guardado. */
export const ICONOS: readonly { id: IdIcono; nombre: string }[] = [
	{ id: 'claro', nombre: 'Claro' },
	{ id: 'rojo', nombre: 'Carmesí' },
	{ id: 'oscuro', nombre: 'Oscuro' },
	{ id: 'negro', nombre: 'Negro' },
	{ id: 'navidad_claro', nombre: 'Claro navideño' },
	{ id: 'navidad_rojo', nombre: 'Carmesí navideño' },
	{ id: 'navidad_oscuro', nombre: 'Oscuro navideño' },
	{ id: 'navidad_negro', nombre: 'Negro navideño' },
];

export const esIdIcono = (valor: unknown): valor is IdIcono =>
	typeof valor === 'string' && ICONOS.some((item) => item.id === valor);

export const normalizarIcono = (valor: unknown): IdIcono =>
	esIdIcono(valor) ? valor : ICONO_DEFECTO;

export const nombreIcono = (id: IdIcono): string =>
	ICONOS.find((item) => item.id === id)?.nombre ?? 'Claro';
