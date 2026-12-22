import { randomUUID } from 'expo-crypto';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { textoRegistro } from './registro';
import { destino, sinDatosOcultos, sobre, type Adjunto } from './sobre';

/** Clave del proyecto de Sentry. Es pública: solo sirve para enviar, no para leer los reportes. */
const DSN =
	'https://5cf52cdf97f75ceddf65a8ff27f99915@o4512647420313600.ingest.us.sentry.io/4512647426736128';

export type Foto = { uri: string; tipo: string; giro?: number };

/** Envía un reporte sin nombre, código ni correo. Si no llega, falla con un mensaje para mostrar. */
export async function enviarReporte(
	{ tipo, texto, fotos }: { tipo: 'error' | 'idea'; texto: string; fotos: Foto[] },
	{ version, tema }: { version: string; tema: string }
) {
	const url = destino(DSN);
	if (!url) throw new Error('Los reportes todavía no están disponibles.');
	const adjuntos: Adjunto[] = await Promise.all(
		fotos.map(async (foto, i) => {
			const datos = await new File(foto.uri).bytes();
			const jpeg = foto.tipo === 'image/jpeg';
			const limpia = jpeg ? sinDatosOcultos(datos, foto.giro) : datos;
			if (!limpia) throw new Error(`No se pudo leer la foto ${i + 1}. Quítala o elige otra.`);
			return {
				nombre: `foto-${i + 1}.${jpeg ? 'jpg' : foto.tipo.replace('image/', '')}`,
				tipo: foto.tipo,
				datos: limpia,
			};
		})
	);
	const registro = textoRegistro();
	if (registro)
		adjuntos.push({
			nombre: 'registro.txt',
			tipo: 'text/plain',
			datos: new TextEncoder().encode(registro),
		});
	const { Model, Release } = Platform.constants as { Model?: string; Release?: string };
	const corte = new AbortController();
	const reloj = setTimeout(() => corte.abort(), 60_000);
	const respuesta = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-sentry-envelope' },
		body: sobre({
			id: randomUUID().replaceAll('-', ''),
			hora: Date.now(),
			mensaje: `${tipo === 'error' ? 'Error' : 'Idea'}: ${texto}`,
			version,
			telefono: {
				modelo: Model,
				sistema: Platform.OS === 'android' ? 'Android' : 'iOS',
				version: Release ?? String(Platform.Version),
			},
			etiquetas: { tipo, tema },
			adjuntos,
		}),
		signal: corte.signal,
	})
		.catch(() => {
			throw new Error('No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.');
		})
		.finally(() => clearTimeout(reloj));
	if (!respuesta.ok) throw new Error('El reporte no llegó. Inténtalo de nuevo en unos minutos.');
}
