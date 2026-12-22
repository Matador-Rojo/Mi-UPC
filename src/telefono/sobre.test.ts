import assert from 'node:assert/strict';
import test from 'node:test';
import { destino, sinDatosOcultos, sobre } from './sobre.ts';

const bytes = (...x: number[]) => Uint8Array.from(x);

test('la clave de Sentry da la dirección, y una mal copiada no', () => {
	assert.equal(
		destino('https://abc123@o45.ingest.us.sentry.io/678'),
		'https://o45.ingest.us.sentry.io/api/678/envelope/?sentry_version=7&sentry_key=abc123'
	);
	assert.equal(destino(''), null);
	assert.equal(destino('https://abc123@otro.com/678'), null);
	assert.equal(destino('http://abc123@o45.ingest.us.sentry.io/678'), null);
});

test('el sobre se puede volver a leer, con tildes y saltos dentro de los adjuntos', () => {
	const foto = bytes(1, 10, 10, 255, 0);
	const todo = sobre({
		id: 'a'.repeat(32),
		hora: 1_000_500,
		mensaje: '¿Qué pasó?\nSe cerró 😀',
		version: '1.2.1',
		telefono: { modelo: 'Pixel', sistema: 'Android', version: '16' },
		etiquetas: { tipo: 'error' },
		adjuntos: [
			{ nombre: 'foto-1.jpg', tipo: 'image/jpeg', datos: foto },
			{ nombre: 'registro.txt', tipo: 'text/plain', datos: new TextEncoder().encode('ñ\n') },
		],
	});
	let i = 0;
	const linea = () => {
		const fin = todo.indexOf(10, i);
		const x = JSON.parse(new TextDecoder().decode(todo.subarray(i, fin)));
		i = fin + 1;
		return x;
	};
	assert.equal(linea().event_id, 'a'.repeat(32));
	const piezas = [];
	while (i < todo.length) {
		const cabecera = linea();
		piezas.push({ cabecera, datos: todo.subarray(i, i + cabecera.length) });
		i += cabecera.length;
		assert.equal(todo[i++], 10);
	}
	assert.deepEqual(
		piezas.map((p) => p.cabecera.type),
		['feedback', 'attachment', 'attachment']
	);
	const comentario = JSON.parse(new TextDecoder().decode(piezas[0].datos));
	assert.equal(comentario.contexts.feedback.message, '¿Qué pasó?\nSe cerró 😀');
	assert.equal(comentario.timestamp, 1000.5);
	assert.ok(!('user' in comentario));
	assert.deepEqual(piezas[1].datos, foto);
});

test('a la foto se le quita la ubicación y conserva la imagen y el giro', () => {
	const formato = [0xff, 0xe0, 0, 4, 1, 2];
	const exif = [0xff, 0xe1, 0, 6, 71, 80, 83, 33]; // «GPS!»
	const nota = [0xff, 0xfe, 0, 4, 9, 9];
	const tabla = [0xff, 0xdb, 0, 3, 7];
	const imagen = [0xff, 0xda, 0, 2, 5, 0xff, 0xe1, 5, 0xff, 0xd9];
	const limpia = sinDatosOcultos(
		bytes(0xff, 0xd8, ...formato, ...exif, ...nota, ...tabla, ...imagen),
		6
	)!;
	assert.deepEqual([...limpia.subarray(38)], [...formato, ...tabla, ...imagen]);
	assert.equal(limpia[31], 6);
	assert.equal(sinDatosOcultos(bytes(0x89, 0x50, 0x4e, 0x47)), null);
	assert.equal(sinDatosOcultos(bytes(0xff, 0xd8, ...exif)), null);
});
