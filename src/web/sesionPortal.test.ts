import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { AUTORIDAD } from '../upc/miupc.ts';
import { guionSesionPortal, sinElegirCuenta } from './sesionPortal.ts';

const PORTAL = 'https://estudiante.upc.edu.pe';
const RESERVAS = `${PORTAL}/mis-reservas`;
// Como los guarda el portal (msal-browser 4.21).
const MSAL = 'msal.1-a.b-login.windows.net-accesstoken-c-d-openid user.read--';
const REFRESCO = 'msal.1-a.b-login.windows.net-refreshtoken-c----';
const min = (n: number) => Date.now() / 1000 + n * 60;

function abrir(o: { origen?: string; ruta?: string; user?: string; exp: number }) {
	const almacen = (datos: Record<string, string>) => {
		const x = { ...datos } as Record<string, any>;
		const metodo = (nombre: string, value: unknown) =>
			Object.defineProperty(x, nombre, { value, enumerable: false });
		metodo('getItem', (k: string) => x[k] ?? null);
		metodo('setItem', (k: string, v: string) => void (x[k] = v));
		metodo('clear', () => Object.keys(x).forEach((k) => delete x[k]));
		metodo('removeItem', (k: string) => void delete x[k]);
		return x;
	};
	const pase = (exp: number) =>
		JSON.stringify(`x.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.y`);
	const local = almacen({ token: pase(o.exp), [MSAL]: 'm', [REFRESCO]: 'r' });
	local.setItem('user', JSON.stringify(o.user ?? 'u202600009'));
	const sesion = almacen({});
	const idas: string[] = [];
	let alVolver = () => {};
	let revisar = () => {};
	vm.runInNewContext(guionSesionPortal(RESERVAS, 'U202600009'), {
		window: { addEventListener: () => {} },
		atob,
		localStorage: local,
		sessionStorage: sesion,
		location: {
			origin: o.origen ?? PORTAL,
			pathname: o.ruta ?? '/mis-reservas',
			reload: () => idas.push('recarga'),
			replace: (u: string) => idas.push(u),
		},
		document: {
			visibilityState: 'visible',
			addEventListener: (_: string, f: () => void) => (alVolver = f),
		},
		setInterval: (f: () => void) => (revisar = f),
	});
	const vencer = () => local.setItem('token', pase(min(-1)));
	return { local, sesion, idas, vencer, volver: () => alVolver(), revisar: () => revisar() };
}

test('portal: al abrir con menos de una hora pide otro pase y conserva con qué renovarlo', () => {
	const { local, idas } = abrir({ exp: min(59) });
	assert.deepEqual(Object.keys(local), [REFRESCO, 'user']);
	assert.deepEqual(idas, ['recarga']);
});

test('portal: no toca un pase con más de una hora ni otras páginas', () => {
	assert.ok(abrir({ exp: min(70) }).local.token);
	assert.ok(abrir({ origen: 'https://otra.pe', exp: min(-1) }).local.token);
});

test('portal: si quedó la cuenta de otra persona, la olvida entera', () => {
	const { local, idas } = abrir({ user: 'u202600001', exp: min(70) });
	assert.deepEqual(Object.keys(local), []);
	assert.deepEqual(idas, ['recarga']);
});

test('portal: al volver a la app reabre solo si el pase venció', () => {
	const p = abrir({ exp: min(70) });
	p.volver();
	assert.deepEqual(p.idas, []);
	p.vencer();
	p.volver();
	assert.deepEqual(p.idas, ['recarga']);
	assert.equal(p.local.token, undefined);
});

test('portal: si el servidor lo rechaza, reabre una vez y no queda dando vueltas', () => {
	const p = abrir({ exp: min(70), ruta: '/access-denied' });
	p.revisar();
	assert.deepEqual(p.idas, []);
	for (const estado of ['"expiredLogin"', '"expired"']) {
		p.sesion.setItem('sessionAccess', estado);
		p.revisar();
	}
	assert.deepEqual(p.idas, [RESERVAS]);
});

test('portal: entra con la cuenta de la app sin tocar nada más de la dirección', () => {
	const pedir = (vuelta: string, prompt: string) =>
		`${AUTORIDAD}/oauth2/v2.0/authorize?client_id=c&redirect_uri=${encodeURIComponent(vuelta)}&state=e${prompt}&nonce=n`;
	const portal = `${PORTAL}/auth/`;
	assert.equal(
		sinElegirCuenta(pedir(portal, '&prompt=select_account'), 'U202600009'),
		pedir(portal, '&login_hint=u202600009%40upc.edu.pe')
	);
	assert.equal(sinElegirCuenta(pedir(portal, '&prompt=none'), 'U202600009'), null);
	assert.equal(sinElegirCuenta(pedir('https://otra.pe/', '&prompt=select_account'), 'U1'), null);
});
