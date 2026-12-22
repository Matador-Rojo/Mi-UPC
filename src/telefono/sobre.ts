export type Adjunto = { nombre: string; tipo: string; datos: Uint8Array };
type Comentario = {
	id: string;
	/** En milisegundos. */
	hora: number;
	mensaje: string;
	version: string;
	telefono: { modelo?: string; sistema: string; version: string };
	etiquetas: Record<string, string>;
	adjuntos: Adjunto[];
};

/** De la clave pública del proyecto (DSN) sale a dónde se envía. */
export function destino(dsn: string) {
	const [, clave, servidor, proyecto] =
		/^https:\/\/([a-z0-9]+)@([a-z0-9.-]+\.sentry\.io)\/(\d+)$/.exec(dsn) ?? [];
	return proyecto
		? `https://${servidor}/api/${proyecto}/envelope/?sentry_version=7&sentry_key=${clave}`
		: null;
}

/** Arma el envío que pide Sentry: https://develop.sentry.dev/sdk/telemetry/feedbacks/ */
export function sobre({ id, hora, mensaje, version, telefono, etiquetas, adjuntos }: Comentario) {
	const comentario = {
		event_id: id,
		timestamp: hora / 1000,
		// Con `javascript`, Sentry agrega por su cuenta la dirección de internet de quien envía.
		platform: 'other',
		sdk: { name: 'miupc.reportes', version, settings: { infer_ip: 'never' } },
		release: `miupc@${version}`,
		tags: etiquetas,
		contexts: {
			feedback: { message: mensaje },
			device: { model: telefono.modelo },
			os: { name: telefono.sistema, version: telefono.version },
		},
	};
	const letras = new TextEncoder();
	const partes: Uint8Array[] = [];
	const linea = (x: object) => partes.push(letras.encode(`${JSON.stringify(x)}\n`));
	linea({ event_id: id, sent_at: new Date(hora).toISOString() });
	const pieza = (cabecera: object, datos: Uint8Array) => {
		linea({ ...cabecera, length: datos.length });
		partes.push(datos, letras.encode('\n'));
	};
	pieza({ type: 'feedback' }, letras.encode(JSON.stringify(comentario)));
	for (const { nombre, tipo, datos } of adjuntos)
		pieza({ type: 'attachment', filename: nombre, content_type: tipo }, datos);
	return unir(partes);
}

function unir(partes: Uint8Array[]) {
	const todo = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
	let lugar = 0;
	for (const p of partes) {
		todo.set(p, lugar);
		lugar += p.length;
	}
	return todo;
}

/**
 * Quita de un JPEG los datos ocultos, que pueden traer dónde se tomó la foto. Deja solo hacia qué lado va.
 * Si no es un JPEG que se pueda leer entero, devuelve `null`.
 */
export function sinDatosOcultos(foto: Uint8Array, giro = 1) {
	if (foto[0] !== 0xff || foto[1] !== 0xd8) return null;
	// prettier-ignore
	const soloGiro = [0xff, 0xe1, 0, 0x22, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, giro, 0, 0, 0, 0, 0, 0];
	const partes = [foto.subarray(0, 2), Uint8Array.from(soloGiro)];
	let i = 2;
	while (i + 4 <= foto.length && foto[i] === 0xff) {
		const marca = foto[i + 1];
		// Desde aquí ya es la imagen.
		if (marca === 0xda) return unir([...partes, foto.subarray(i)]);
		const fin = i + 2 + foto[i + 2] * 256 + foto[i + 3];
		// De los bloques de información solo hacen falta el formato (E0), el color (E2) y el de Adobe (EE).
		const informativo = (marca >= 0xe0 && marca <= 0xef) || marca === 0xfe;
		if (!informativo || [0xe0, 0xe2, 0xee].includes(marca)) partes.push(foto.subarray(i, fin));
		i = fin;
	}
	return null;
}
