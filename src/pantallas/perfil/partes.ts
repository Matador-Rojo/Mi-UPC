import { type NombreIcono } from '../../diseno/Icono';
import { type NombreTono } from '../../diseno/tonos';
import { type TipoSeccion } from '../../telefono/actualizador';

/** Las tres partes de una versión: cada una sale solo si trajo algo. */
export const PARTES: Record<TipoSeccion, { nombre: string; icono: NombreIcono; tono: NombreTono }> =
	{
		novedades: { nombre: 'Novedades', icono: 'sparkle', tono: 'indigo' },
		correcciones: { nombre: 'Correcciones', icono: 'hammer', tono: 'verde' },
		rendimiento: { nombre: 'Rendimiento', icono: 'lightning', tono: 'naranja' },
	};
