import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	aDescuento,
	DESCUENTOS,
	entradasDe,
	leerDescuentos,
	temaDe,
	vigentes,
} from './descuentos.ts';

const B = 'https://blogs.upc.edu.pe/vida-universitaria/2026/09/01/';
const entrada = (h1: string, cuerpo: string) =>
	`<h1>${h1}</h1><article><div>${cuerpo}</div></article><a href="${B}te-podria-interesar/">x</a>`;
const marca = entrada(
	'CAF&#201; INVENTADO',
	`<p>Desde 1990.</p><p><strong>Beneficios:</strong></p><ul><li><strong>Beneficio 1: </strong>1 café &amp; pan a S/9.90</li><li>Otro</li></ul>
	<p>Locales:</p><ul><li>Todos del 01/02/2026 al 05/02/2026</li></ul><p><strong>Vigencia:</strong></p><p>Hasta el 28 de febrero del 2027</p>`
);

test('lee la empresa, lo que da y hasta cuándo', () => {
	assert.deepEqual(aDescuento(marca, 'u', 'Comida'), {
		nombre: 'Café Inventado',
		tema: 'Comida',
		beneficio: '1 café & pan a S/9.90',
		hasta: '2027-02-28',
		url: 'u',
	});
	const otro = aDescuento(
		entrada(
			'GYM',
			'<p>Beneficios:</p><p>Beneficio Red alumni: 5%</p><p>Beneficio Estudiantes: 10% en planes</p><p>Válida del 02/07/2026 al 30/09/2026</p>'
		),
		'u',
		'Gimnasios'
	);
	assert.equal(otro?.nombre, 'GYM');
	assert.equal(otro?.beneficio, '10% en planes');
	assert.equal(otro?.hasta, '2026-09-30');
	assert.equal(aDescuento('<p>error</p>', 'u', 'x'), null);
});

test('un descuento vale también el día que vence', () => {
	const d = [aDescuento(marca, 'u', 'Comida')!];
	assert.equal(vigentes(d, '2027-02-28').length, 1);
	assert.equal(vigentes(d, '2027-03-01').length, 0);
});

test('va de la página de la UPC a cada empresa y avisa si algo falló', async () => {
	const paginas: Record<string, string> = {
		[DESCUENTOS]: `<a href="${B}comida/">a</a><a href="${B}comida/">b</a><a href="${B}vacia/">c</a>`,
		[`${B}comida/`]: entrada(
			'RESTAURANTES Y CAFÉS',
			`<a href="${B}uno/"></a><a href="${B}dos/"></a>`
		),
		[`${B}vacia/`]: entrada('TURISMO', ''),
		[`${B}uno/`]: marca,
	};
	assert.deepEqual(entradasDe(paginas[`${B}comida/`]), [`${B}uno/`, `${B}dos/`]);
	assert.equal(temaDe(paginas[`${B}vacia/`]), 'Turismo');
	const r = await leerDescuentos((u) =>
		paginas[u] ? Promise.resolve(paginas[u]) : Promise.reject(new Error('404'))
	);
	assert.deepEqual(
		[r.completo, r.todos.map((d) => [d.nombre, d.tema])],
		[false, [['Café Inventado', 'Comida']]]
	);
	await assert.rejects(leerDescuentos(() => Promise.resolve('<p>otra cosa</p>')));
});
