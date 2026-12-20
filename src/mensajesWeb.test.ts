import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coincideOrigenWeb } from './mensajesWeb.ts';

test('el puente acepta el origen de Android y la URL completa de iOS', () => {
	const origen = 'https://aula.example';
	for (const url of [origen, `${origen}/curso`, `${origen}:443/ruta`, `${origen}?a=1`]) {
		assert.equal(coincideOrigenWeb(url, origen), true);
	}
});

test('el puente descarta otros orígenes y eventos sin URL segura', () => {
	const origen = 'https://aula.example';
	for (const url of [
		undefined,
		'about:blank',
		'http://aula.example',
		'https://sub.aula.example',
		'https://aula.example.invalid',
		'https://aula.example:444',
		'https://usuario@aula.example',
		'https://aula.example@otro.example',
		'https://aula.example\\ruta',
	]) {
		assert.equal(coincideOrigenWeb(url, origen), false);
	}
});
