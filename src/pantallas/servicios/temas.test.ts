import assert from 'node:assert/strict';
import { test } from 'node:test';
import { masServicios, pagina } from './iconosServicio.ts';
import { porTemas } from './temas.ts';

// Los nombres que publica Mi UPC, como llegan.
const WEB = 'https://www.upc.edu.pe/servicios';
const LISTA = [
	['Aula virtual', 'https://aulavirtual.upc.edu.pe/'],
	['Explora UPC', 'https://explora.upc.edu.pe/'],
	['TIENDA ONLINE UPC', 'https://educacioncontinua.upc.edu.pe/'],
	['Consulta de Convalidaciones', 'https://banner.upc.edu.pe/1'],
	['Simulador de traslado interno de carrera', 'https://banner.upc.edu.pe/2'],
	['Lista de cursos desaprobados', 'https://banner.upc.edu.pe/3'],
	['Portal WeTALK', 'https://portal.wetalk.pe/'],
	['Bolsa de trabajo', 'https://bolsadetrabajo.upc.edu.pe/'],
	['Yammer', 'https://cerbero.upc.edu.pe/1'],
	['Reserva de Equipos Audiovisuales', 'https://cerbero.upc.edu.pe/2'],
	['Portal Biblioteca', 'https://biblioteca.upc.edu.pe/'],
	['BiblioChat', 'https://bibliotecaresponde.upc.edu.pe/chat'],
	['Asesoría Especializada', 'https://bibliotecareserva.upc.edu.pe/appointments'],
	['Revisión de similitud', 'https://biblioteca.upc.edu.pe/revision-de-similitud'],
	['Guía APA', 'https://biblioteca.upc.edu.pe/citas-referencias-APA7'],
	['Talleres', 'https://biblioteca.upc.edu.pe/Taller/autoformativos'],
	['Consejería Psicológica', 'https://bit.ly/x'],
	['Asesoría de riesgo académico', 'https://encuestasupc.typeform.com/to/x'],
	['Ubícanos', `${WEB}/orientacion-psicopedagogica/atencion-de-servicios/`],
	['Solicitud para Programas Internacionales', 'https://upc.moveonca.com/x'],
	['Cronograma de inglés', 'https://www.upc.edu.pe/ingles-en-la-upc/cronograma/'],
	['Servicios de Buses', `${WEB}/servicio-de-buses/`],
	['Becas y Recategorizaciones', `${WEB}/becas-creditos-y-cobranzas/becas-y-recategorizaciones/`],
	['Vida universitaria', `${WEB}/vida-universitaria/`],
	['Defensoría Universitaria', `${WEB}/defensoria-universitaria/`],
].map(([nombre, url]) => ({ nombre, url }));

test('cada servicio cae en su tema y ninguno sale dos veces', () => {
	const temas = porTemas(LISTA);
	const de = (id: string) => temas.find((t) => t.id === id)!.servicios.map((x) => x.nombre);
	assert.ok(de('biblioteca').includes('BiblioChat') && de('biblioteca').includes('Talleres'));
	assert.deepEqual(de('apoyo').slice(0, 4), [
		'Asesoría Especializada',
		'Revisión de similitud',
		'Guía APA',
		'Asesoría de riesgo académico',
	]);
	assert.deepEqual(de('salud').slice(0, 2), ['Consejería Psicológica', 'Ubícanos']);
	assert.equal(de('vida')[0], 'Vida universitaria');
	assert.equal(de('ayuda')[0], 'Defensoría Universitaria');
	assert.equal(de('noticias')[0], 'Yammer');
	assert.equal(de('becas')[0], 'Becas y Recategorizaciones');
	assert.ok(de('laboratorios').includes('Reserva de Equipos Audiovisuales'));
	const urls = [...masServicios(LISTA).vistos, ...temas.flatMap((t) => t.servicios)].map((x) =>
		pagina(x.url)
	);
	assert.equal(new Set(urls).size, urls.length);
	// Los buses tienen su sitio en Servicios.
	assert.ok(!urls.some((u) => u.includes('buses')));
	// Dentro de un tema no se repiten nombres ni íconos.
	for (const { servicios } of temas) {
		assert.equal(new Set(servicios.map((x) => x.nombre)).size, servicios.length);
		assert.equal(new Set(servicios.map((x) => x.icono)).size, servicios.length);
	}
});

test('sin la lista de Mi UPC, los temas salen igual', () => {
	const temas = porTemas();
	assert.equal(temas.length, 12);
	assert.ok(temas.every((t) => t.servicios.length > 1));
});
