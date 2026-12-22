import assert from 'node:assert/strict';
import test from 'node:test';
import { esIdIcono, ICONO_DEFECTO, ICONOS, nombreIcono, normalizarIcono } from './iconos.ts';

test('ICONOS incluye un ícono por tema y su versión navideña, con claro por defecto', () => {
	assert.equal(ICONO_DEFECTO, 'claro');
	assert.deepEqual(
		ICONOS.map((i) => i.id),
		[
			'claro',
			'rojo',
			'oscuro',
			'negro',
			'navidad_claro',
			'navidad_rojo',
			'navidad_oscuro',
			'navidad_negro',
		]
	);
});

test('esIdIcono y normalizarIcono validan correctamente', () => {
	assert.equal(esIdIcono('claro'), true);
	assert.equal(esIdIcono('oscuro'), true);
	assert.equal(esIdIcono('navidad_claro'), true);
	assert.equal(esIdIcono('navidad_oscuro'), true);
	assert.equal(esIdIcono('otro'), false);
	assert.equal(esIdIcono(null), false);
	assert.equal(normalizarIcono('navidad_oscuro'), 'navidad_oscuro');
	assert.equal(normalizarIcono('invalido'), 'claro');
	assert.equal(normalizarIcono(undefined), 'claro');
});

test('nombreIcono devuelve el texto visible de cada variante', () => {
	assert.equal(nombreIcono('claro'), 'Claro');
	assert.equal(nombreIcono('rojo'), 'Carmesí');
	assert.equal(nombreIcono('oscuro'), 'Oscuro');
	assert.equal(nombreIcono('navidad_claro'), 'Claro navideño');
	assert.equal(nombreIcono('navidad_oscuro'), 'Oscuro navideño');
});
