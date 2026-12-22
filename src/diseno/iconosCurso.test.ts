import assert from 'node:assert/strict';
import { test } from 'node:test';
import { iconoDeCurso, nivelDeIngles } from './iconosCurso.ts';

test('cada curso lleva un ícono que se entiende', () => {
	const casos = {
		'Estadística Aplicada I': 'chart-bar',
		'Nuevos Medios y Nuevas Tendencias': 'monitor-play',
		'Teoría de Compiladores': 'brackets-curly',
		'Diseño de Base de Datos': 'database',
		'Inteligencia Artificial': 'head-circuit',
		'Arquitectura de Computadoras': 'cpu',
		'Análisis Ambiental': 'leaf',
		'Física I': 'atom',
		'Comunicación e Identidad Gráfica': 'pen-nib',
		'Trabajo de Investigación': 'magnifying-glass',
		'Algo que nadie conoce': 'book-open-text',
	};
	for (const [curso, icono] of Object.entries(casos))
		assert.equal(iconoDeCurso(curso), icono, curso);
});

test('los niveles de inglés no se repiten', () => {
	const niveles = [0, 1, 2, 3, 4, 5].map((n) => iconoDeCurso(`Inglés ${n}`));
	assert.equal(new Set(niveles).size, 6);
	assert.equal(iconoDeCurso('Inglés II'), niveles[2]);
	assert.equal(nivelDeIngles('INGLÉS TI 4'), 4);
	assert.equal(nivelDeIngles('Gramática del inglés'), null);
});
