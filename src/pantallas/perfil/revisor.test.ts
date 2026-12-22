import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { firmaDeEdicion, PAGINA_REVISOR, revisar, sonMedidas, type Medidas } from './revisor.ts';

const buena: Medidas = {
	ancho: 960,
	alto: 1152,
	caras: 1,
	giro: -2,
	cabeceo: 5,
	inclinacion: 2,
	desnivel: 1,
	ojos: 0.2,
	boca: 0,
	mirada: 0.16,
	sonrisa: 0.65,
	dientes: 0.01,
	mueca: 0.1,
	brillo: 164,
	sombra: 0.04,
	recorte: 600,
	cabeza: 0.84,
	cortado: 0,
	fondo: 0.35,
	blanco: 1,
	hombros: 1,
	lentes: 0,
	accesorios: 0,
	manos: 0,
	color: 55,
	nitidez: 300,
	textura: 0.25,
	tinta: 0,
	tinte: 0,
};

test('el revisor solo usa medidas numéricas completas', () => {
	assert.equal(sonMedidas(buena), true);
	assert.equal(sonMedidas({ ...buena, caras: null }), false);
	assert.equal(sonMedidas({ ...buena, fondo: undefined }), false);
	assert.equal(sonMedidas({ ...buena, brillo: '164' }), false);
});

test('el APK incorpora los recursos de MediaPipe con las huellas fijadas', () => {
	const require = createRequire(import.meta.url);
	const { comprobarArchivos } = require('../../../plugins/revisor.js');
	comprobarArchivos(fileURLToPath(new URL('../../../assets/revisor/', import.meta.url)));
	assert.doesNotMatch(PAGINA_REVISOR, /https?:\/\//);
});

test('las huellas del lector PDF y sus componentes coinciden con los archivos del APK', () => {
	const require = createRequire(import.meta.url);
	const { comprobarPdf } = require('../../../plugins/revisor.js');
	comprobarPdf(fileURLToPath(new URL('../../../assets/pdfjs/', import.meta.url)));
});

test('acepta una foto que cumple y explica cada fallo', () => {
	assert.deepEqual(revisar(buena), []);
	const fallos: [Partial<Medidas>, RegExp][] = [
		[{ caras: 0 }, /cara de frente/],
		[{ caras: 2 }, /solo tú/],
		[{ ancho: 200 }, /pequeña/],
		[{ blanco: 0.994 }, /fondo/],
		[{ fondo: 0.05 }, /fondo/],
		[{ giro: 20 }, /Gira/],
		[{ cabeceo: 25 }, /Levanta/],
		[{ cabeceo: -20 }, /Baja/],
		[{ mirada: 0.8 }, /directo/],
		[{ sonrisa: 0.95 }, /neutra/],
		[{ dientes: 0.5 }, /neutra/],
		[{ mueca: 0.8 }, /neutra/],
		[{ brillo: 40 }, /oscura/],
		[{ brillo: 252 }, /brillante/],
		[{ sombra: 0.4 }, /sombra en/],
		[{ hombros: 0.4 }, /hombros/],
		[{ inclinacion: -6 }, /Endereza/],
		[{ ojos: 0.9 }, /ojos/],
		[{ boca: 0.6 }, /neutra/],
		[{ recorte: 120 }, /Acércate/],
		[{ cabeza: 1.05 }, /Aléjate/],
		[{ cortado: 0.5 }, /cortado/],
		[{ desnivel: -12 }, /recto/],
		[{ lentes: 0.04 }, /lentes/],
		[{ accesorios: 0.1 }, /gorra/],
		[{ manos: 0.05 }, /manos/],
		[{ color: 0 }, /color/],
		[{ nitidez: 2 }, /borrosa/],
		[{ textura: 0.04 }, /filtro de belleza/],
		[{ tinta: 0.03 }, /sello/],
		[{ tinte: 6 }, /tinte/],
	];
	for (const [cambio, texto] of fallos) {
		const r = revisar({ ...buena, ...cambio });
		assert.equal(r.length, 1, JSON.stringify(cambio));
		assert.match(r[0], texto);
	}
});

test('reconoce la firma de las apps de filtros y no la de una cámara o un estudio', () => {
	assert.equal(firmaDeEdicion({ Software: 'Snapseed 2.0' }), 'Snapseed');
	assert.equal(firmaDeEdicion({ ImageDescription: 'Made with Google AI' }), 'Google AI');
	for (const exif of [
		undefined,
		null,
		{},
		{ Software: 'S901BXXU2AVF1', Make: 'samsung' },
		{ Software: 'Adobe Photoshop CC 2015 (Windows)' },
	])
		assert.equal(firmaDeEdicion(exif), undefined);
});
