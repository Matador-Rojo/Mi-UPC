export type IdIcono = 'claro' | 'oscuro' | 'navidad_claro' | 'navidad_oscuro';

export type OpcionIcono = {
	id: IdIcono;
	nombre: string;
	etiqueta: string;
};

export const ICONO_DEFECTO: IdIcono = 'claro';
export const CLAVE_ICONO = 'icono_app';

export const ICONOS: readonly OpcionIcono[] = [
	{ id: 'claro', nombre: 'Claro', etiqueta: 'Predeterminado' },
	{ id: 'oscuro', nombre: 'Oscuro', etiqueta: 'Clásico' },
	{ id: 'navidad_claro', nombre: 'Claro navideño', etiqueta: 'Navidad' },
	{ id: 'navidad_oscuro', nombre: 'Oscuro navideño', etiqueta: 'Navidad' },
] as const;

export const esIdIcono = (valor: unknown): valor is IdIcono =>
	typeof valor === 'string' && ICONOS.some((item) => item.id === valor);

export const normalizarIcono = (valor: unknown): IdIcono =>
	esIdIcono(valor) ? valor : ICONO_DEFECTO;

export const nombreIcono = (id: IdIcono): string =>
	ICONOS.find((item) => item.id === id)?.nombre ?? 'Claro';
