import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import {
	codigoDeCorreo,
	correoDeOutlook,
	faltaBuscar,
	guionOutlook,
	OUTLOOK,
} from './portalOutlook.ts';

test('Outlook: distingue cuentas de pregrado (U) y EPE (E) según la cuenta que inició sesión', () => {
	const consulta = { nombre: 'Rojas Mendoza, Ana Rosa', alumno: true };
	const ambas = [
		'Rojas@upc.edu.pe',
		'U20261A234@upc.edu.pe',
		'u20261a234@upc.edu.pe',
		'e202600009@upc.edu.pe',
	];
	// Alumno de pregrado prioriza U; alumno EPE prioriza E; si solo hay una, la toma igual.
	assert.equal(correoDeOutlook(consulta, ambas, 'U202600001'), 'u20261a234@upc.edu.pe');
	assert.equal(correoDeOutlook(consulta, ambas, 'E202600001'), 'e202600009@upc.edu.pe');
	assert.equal(codigoDeCorreo('U20261A234@upc.edu.pe'), 'U20261A234');
	assert.equal(codigoDeCorreo('E202600009@upc.edu.pe'), 'E202600009');
	assert.equal(
		correoDeOutlook(consulta, ['e202600009@upc.edu.pe'], 'U202600001'),
		'e202600009@upc.edu.pe'
	);
	assert.equal(
		correoDeOutlook(consulta, ['u20261a234@upc.edu.pe'], 'E202600001'),
		'u20261a234@upc.edu.pe'
	);
	assert.equal(codigoDeCorreo('U20261A234@upc.edu.pe.example.com'), null);
	assert.equal(
		correoDeOutlook(consulta, ['u20261a234@upc.edu.pe', 'u20261b987@upc.edu.pe']),
		null
	);
});

test('Outlook: prioriza el correo docente de Idiomas (pcid...) y otros pcXX sobre el nominativo', () => {
	const consulta = { nombre: 'Ana Rosa Rojas Mendoza', alumno: false };
	// Cuando el docente tiene `pcid...` y `nombre.apellido`, manda `pcid...`.
	assert.equal(
		correoDeOutlook(consulta, [
			'ANA.ROJAS@UPC.EDU.PE',
			'PCIDAROJ@upc.edu.pe',
			'E202610001@upc.edu.pe',
		]),
		'pcidaroj@upc.edu.pe'
	);
	// Si no tiene `pcid...` pero sí otro correo docente `pcXX...`, lo prefiere al nominativo.
	assert.equal(
		correoDeOutlook(consulta, ['ana.rojas@upc.edu.pe', 'pcsiaroj@upc.edu.pe']),
		'pcsiaroj@upc.edu.pe'
	);
	// Sin `pc...`, queda el nominativo `nombre.apellido@upc.edu.pe` y se descartan otras cuentas.
	assert.equal(
		correoDeOutlook(consulta, [
			'P7ROJAS@upc.edu.pe',
			'E202610001@upc.edu.pe',
			'ANA.ROJAS@UPC.EDU.PE',
		]),
		'ana.rojas@upc.edu.pe'
	);
	assert.equal(
		correoDeOutlook(consulta, ['ana.rojas@upc.edu.pe', 'ana.mendoza@upc.edu.pe']),
		null
	);
	// Si hubiera dos códigos pcid..., desempata por inicial del nombre + apellido paterno; si siguen empatados, no adivina.
	assert.equal(
		correoDeOutlook(consulta, ['pcidaroj@upc.edu.pe', 'pcidotro@upc.edu.pe']),
		'pcidaroj@upc.edu.pe'
	);
	assert.equal(correoDeOutlook(consulta, ['pcidaroj@upc.edu.pe', 'pcidaroj2@upc.edu.pe']), null);
});

test('Outlook: el correo de respaldo guardado no impide buscar el oficial', () => {
	assert.equal(faltaBuscar(null), true);
	assert.equal(faltaBuscar('ana.rojas@upc.edu.pe', 'ana.rojas@upc.edu.pe'), true);
	assert.equal(faltaBuscar('pcidaroj@upc.edu.pe', 'pcidaroj@upc.edu.pe'), false);
	// Lo que publica la UPC se respeta, aunque sea `nombre.apellido`.
	assert.equal(faltaBuscar('ana.rojas@upc.edu.pe'), false);
});

test('Outlook: la automatización nunca consulta el directorio de otra cuenta o la bandeja', () => {
	const guion = guionOutlook('u20261a234', [{ nombre: 'Nombre de Prueba', alumno: true }]);
	for (const [pathname, title] of [
		['/people/', 'Contactos: u20261b987 (Otra cuenta) - Outlook'],
		['/mail/', 'Contactos: u20261a234 (Cuenta de prueba) - Outlook'],
	]) {
		let consulto = false;
		const documento = {
			title,
			querySelectorAll: () => [],
			getElementById: () => {
				consulto = true;
				throw new Error('No debe tocar el buscador');
			},
		};
		runInNewContext(guion, {
			location: { origin: OUTLOOK, pathname },
			document: documento,
			window: { ReactNativeWebView: { postMessage: () => {} } },
		});
		assert.equal(consulto, false);
	}
});

test('Outlook: el guion busca el nombre y devuelve solo correos de filas coincidentes', async () => {
	class Entrada {
		value = '';
		getClientRects = () => [1];
		focus = () => {};
		dispatchEvent = () => true;
	}
	Object.defineProperty(Entrada.prototype, 'value', {
		set(this: { texto: string }, valor: string) {
			this.texto = valor;
		},
	});
	const entrada = Object.create(Entrada.prototype) as Entrada & { texto?: string };
	Object.assign(entrada, {
		getClientRects: () => [1],
		focus: () => {},
		dispatchEvent: () => true,
	});
	const fila = (nombre: string, correo: string) => ({
		getClientRects: () => [1],
		innerText: `${nombre}\n${correo}`,
		querySelectorAll: () => [
			{ innerText: nombre, querySelectorAll: () => [] },
			{ innerText: correo, querySelectorAll: () => [] },
		],
	});
	const boton = {
		getClientRects: () => [1],
		getAttribute: () => 'Buscar',
		click: () => {
			assert.equal(entrada.texto, 'Rojas Mendoza Ana Rosa');
		},
	};
	const mensajes: unknown[] = [];
	await new Promise<void>((resolver) => {
		runInNewContext(
			guionOutlook('u20261a234', [{ nombre: 'Rojas Mendoza, Ana Rosa', alumno: true }]),
			{
				location: { origin: OUTLOOK, pathname: '/people/' },
				document: {
					title: 'Contactos: u20261a234 (Cuenta de prueba) - Outlook',
					getElementById: () => entrada,
					querySelectorAll: (selector: string) =>
						selector === 'button'
							? [boton]
							: selector === '[role="row"]'
								? [
										fila('Ana Rosa Rojas Mendoza', 'u20261b234@upc.edu.pe'),
										fila('Ana Rosa Rojas Pérez', 'u20261b235@upc.edu.pe'),
									]
								: [],
				},
				Event,
				HTMLInputElement: Entrada,
				setTimeout: (fn: () => void) => queueMicrotask(fn),
				window: {
					ReactNativeWebView: {
						postMessage: (texto: string) => {
							const dato = JSON.parse(texto);
							mensajes.push(dato);
							if (dato.fin) resolver();
						},
					},
				},
			}
		);
	});
	assert.deepEqual(mensajes, [
		{ cuenta: 'U20261A234', indice: 0, correos: ['u20261b234@upc.edu.pe'] },
		{ cuenta: 'U20261A234', fin: true },
	]);
});

test('Outlook: acepta cuentas EPE y reintenta al docente abreviado si falta su correo pcid', async () => {
	class Entrada {
		value = '';
		getClientRects = () => [1];
		focus = () => {};
		dispatchEvent = () => true;
	}
	Object.defineProperty(Entrada.prototype, 'value', {
		set(this: { texto: string }, valor: string) {
			this.texto = valor;
		},
	});
	const entrada = Object.create(Entrada.prototype) as Entrada & { texto?: string };
	Object.assign(entrada, {
		getClientRects: () => [1],
		focus: () => {},
		dispatchEvent: () => true,
	});
	const fila = (nombre: string, correo: string) => ({
		getClientRects: () => [1],
		innerText: `${nombre}\n${correo}`,
		querySelectorAll: () => [
			{ innerText: nombre, querySelectorAll: () => [] },
			{ innerText: correo, querySelectorAll: () => [] },
		],
	});
	const busquedas: string[] = [];
	const boton = {
		getClientRects: () => [1],
		getAttribute: () => 'Buscar',
		click: () => {
			if (entrada.texto) busquedas.push(entrada.texto);
		},
	};
	const mensajes: unknown[] = [];
	await new Promise<void>((resolver) => {
		runInNewContext(
			guionOutlook('e20261a234', [{ nombre: 'Ana Rosa Rojas Mendoza', alumno: false }]),
			{
				location: { origin: OUTLOOK, pathname: '/people/' },
				document: {
					title: 'Contactos: e20261a234 (Cuenta EPE) - Outlook',
					getElementById: () => entrada,
					querySelector: () => null,
					querySelectorAll: (selector: string) =>
						selector === 'button'
							? [boton]
							: selector === '[role="row"]'
								? entrada.texto === 'Ana Rojas'
									? [fila('Ana Rojas Mendoza', 'pcidaroj@upc.edu.pe')]
									: [fila('Ana Rosa Rojas Mendoza', 'ana.rojas@upc.edu.pe')]
								: [],
				},
				Event,
				HTMLInputElement: Entrada,
				setTimeout: (fn: () => void) => queueMicrotask(fn),
				window: {
					ReactNativeWebView: {
						postMessage: (texto: string) => {
							const dato = JSON.parse(texto);
							mensajes.push(dato);
							if (dato.fin) resolver();
						},
					},
				},
			}
		);
	});
	assert.deepEqual(busquedas, ['Ana Rosa Rojas Mendoza', 'Ana Rojas']);
	assert.deepEqual(mensajes, [
		{
			cuenta: 'E20261A234',
			indice: 0,
			correos: ['ana.rojas@upc.edu.pe', 'pcidaroj@upc.edu.pe'],
		},
		{ cuenta: 'E20261A234', fin: true },
	]);
});
