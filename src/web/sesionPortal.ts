import { AUTORIDAD, PORTAL } from '../upc/miupc.ts';

/**
 * El Portal del Estudiante guarda su pase de Microsoft y al volver usa el mismo aunque haya vencido.
 * Este guion corre al abrir cada página: quita el pase viejo para que el propio portal le pida otro a Microsoft.
 * No crea ni alarga pases: si Microsoft quiere confirmar quién eres, muestra su página.
 */
export const guionSesionPortal = (url: string, codUsuario = '') => `
if (location.origin === ${JSON.stringify(PORTAL)} && !window.__miUpcSesion) {
	window.__miUpcSesion = true;
	const MINUTO = 60000;
	const pase = () => {
		try {
			const parte = JSON.parse(localStorage.getItem('token')).split('.')[1];
			return JSON.parse(atob(parte.replace(/-/g, '+').replace(/_/g, '/')));
		} catch {
			return null;
		}
	};
	const olvidar = () => {
		localStorage.removeItem('token');
		// La librería de Microsoft también guarda el suyo y lo devolvería sin renovarlo.
		Object.keys(localStorage)
			.filter((k) => k.startsWith('msal.') && k.toLowerCase().includes('|accesstoken|'))
			.forEach((k) => localStorage.removeItem(k));
	};
	const reabrir = () => {
		// Si el pase nuevo tampoco sirve, no se insiste: quedaría dando vueltas.
		if (Date.now() - Number(sessionStorage.getItem('miUpcRenovado')) < 5 * MINUTO) return;
		sessionStorage.setItem('miUpcRenovado', String(Date.now()));
		sessionStorage.removeItem('sessionAccess');
		olvidar();
		if (location.pathname.startsWith('/access-denied')) location.replace(${JSON.stringify(url)});
		else location.reload();
	};
	// En un teléfono compartido, el portal seguiría con la cuenta de antes.
	const quien = (localStorage.getItem('user') || '').toLowerCase();
	if (quien && !quien.includes(${JSON.stringify(codUsuario.toLowerCase())})) localStorage.clear();
	const actual = pase();
	// Microsoft fecha los pases unos 5 minutos antes: con menos de 10, acaba de darse.
	if (actual && !(Date.now() - actual.iat * 1000 < 10 * MINUTO)) olvidar();
	// Solo al volver a la app: con la página a la vista se perdería lo que estés escribiendo.
	document.addEventListener('visibilitychange', () => {
		const p = document.visibilityState === 'visible' && pase();
		if (p && p.exp * 1000 <= Date.now()) reabrir();
	});
	// El servidor ya rechazó el pase: el portal solo ofrecería «Cerrar sesión».
	setInterval(() => {
		if (/^"expired(Login)?"$/.test(sessionStorage.getItem('sessionAccess') || '')) reabrir();
	}, 1000);
}`;

/**
 * Sin pase, el portal siempre pide «Elige una cuenta», aunque solo haya una. La app ya sabe cuál es y se lo dice
 * a Microsoft, que sigue decidiendo si pide la contraseña o el código. `null`: no es esa página.
 */
export function sinElegirCuenta(url: string, codUsuario: string) {
	if (
		!url.startsWith(`${AUTORIDAD}/oauth2/v2.0/authorize?`) ||
		!url.includes(`redirect_uri=${encodeURIComponent(`${PORTAL}/`)}`)
	)
		return null;
	const cuenta = encodeURIComponent(`${codUsuario.toLowerCase()}@upc.edu.pe`);
	const directa = url.replace(/([?&])prompt=select_account(?=&|$)/, `$1login_hint=${cuenta}`);
	return directa === url ? null : directa;
}
