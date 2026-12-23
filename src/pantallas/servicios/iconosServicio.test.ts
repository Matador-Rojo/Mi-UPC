import assert from 'node:assert/strict';
import { test } from 'node:test';
import { masServicios } from './iconosServicio.ts';

const lista = (...nombres: string[]) =>
	nombres.map((nombre, i) => ({ nombre, url: `https://x.pe/${i}` }));
const todo = (x: ReturnType<typeof masServicios>) => [...x.vistos, ...x.otros];

test('ningún servicio repite ícono, tampoco los desconocidos', () => {
	const x = todo(
		masServicios(lista('Biblioteca', 'Biblioteca digital', 'Correo', ...'abcdefghijklmnopqrst'))
	);
	assert.equal(x.length, 25);
	assert.equal(new Set(x.map((v) => v.icono)).size, x.length);
	assert.equal(x.find((v) => v.nombre === 'Correo')?.icono, 'envelope-simple');
});

test('ocho a la vista y en «los demás» nada de lo que ya se ve', () => {
	const { vistos, otros } = masServicios([
		...lista(
			'Aula virtual',
			'Reserva de cubículos',
			'Mis pagos',
			'Biblioteca',
			'BIBLIOTECA ',
			'Explora UPC'
		),
		{ nombre: 'Otra puerta a pagos', url: 'https://estudiante.upc.edu.pe/mis-pagos/' },
		...lista('Reserva de laboratorios', ...'abcdefgh').map((x) => ({ ...x, url: x.url + 'z' })),
	]);
	const nombres = [...vistos, ...otros].map((x) => x.nombre);
	assert.deepEqual(
		vistos.slice(0, 4).map((x) => x.nombre),
		['Biblioteca', 'Explora UPC', 'Portal del Estudiante', 'Reserva de laboratorios']
	);
	assert.equal(vistos.length, 8);
	assert.equal(new Set(vistos.map((x) => x.tono)).size, 8);
	assert.equal(otros.length, 4);
	assert.equal(new Set(nombres).size, 12);
	assert.ok(!nombres.some((n) => /aula|cub|pagos/i.test(n)));
});
