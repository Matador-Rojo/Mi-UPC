import { llave } from './ciclo.ts';

export const OUTLOOK = 'https://outlook.cloud.microsoft';
export const PERSONAS_OUTLOOK = `${OUTLOOK}/people/`;
export const MS_OUTLOOK = 'https://login.microsoftonline.com';
const CORREO_UPC = /^[a-z0-9._%+-]+@upc\.edu\.pe$/i;
const CODIGO_ALUMNO = /^([ue]20\d{2}[a-z0-9]{5})@upc\.edu\.pe$/i;
/** En UPC, los docentes de Idiomas usan `pcid...@upc.edu.pe` y los demás docentes `pcXX...@upc.edu.pe`. */
const DOCENTE_IDIOMAS = /^pcid[a-z0-9]{2,}@upc\.edu\.pe$/i;
const DOCENTE_UPC = /^pc[a-z]{2}[a-z0-9]{2,}@upc\.edu\.pe$/i;

export type ConsultaOutlook = { nombre: string; alumno: boolean };

export const codigoDeCorreo = (correo: string) =>
	CODIGO_ALUMNO.exec(correo)?.[1].toUpperCase() ?? null;

/** Un `nombre.apellido` guardado se muestra, pero se sigue buscando el correo docente oficial. */
export const faltaBuscar = (correo: string | null, guardado?: string) =>
	!correo || (correo === guardado && !DOCENTE_UPC.test(correo));

/** Si aparecen dos códigos docentes `pcXX...`, desempata con inicial del nombre + inicio del apellido paterno. */
function desempatarDocente(candidatos: string[], consulta: ConsultaOutlook) {
	if (candidatos.length <= 1) return candidatos[0] ?? null;
	const [parte, nombres] = consulta.nombre.split(',');
	const a = llave(parte).split(' ').filter(Boolean);
	const b = nombres ? llave(nombres).split(' ').filter(Boolean) : [];
	const primerNombre = b[0] ?? a[0] ?? '';
	const primerApellido = b.length ? (a[0] ?? '') : (a[Math.max(1, a.length - 2)] ?? '');
	if (!primerNombre || !primerApellido) return null;
	const pista = `${primerNombre[0]}${primerApellido.slice(0, 3)}`;
	const exactos = candidatos.filter((c) => c.slice(4).startsWith(pista));
	return exactos.length === 1 ? exactos[0] : null;
}

/** Solo se asocia una dirección compatible cuando queda una sola candidata. */
export function correoDeOutlook(consulta: ConsultaOutlook, direcciones: unknown, cuenta = 'U') {
	if (!Array.isArray(direcciones)) return null;
	const correos = [
		...new Set(
			direcciones
				.filter((x): x is string => typeof x === 'string' && CORREO_UPC.test(x))
				.map((x) => x.toLowerCase())
		),
	];
	if (consulta.alumno) {
		const porCodigo = correos.filter(codigoDeCorreo);
		// Si un compañero tiene cuenta de pregrado (U) y de EPE/posgrado (E), priorizamos la modalidad del alumno.
		const prefijo = cuenta.trim().toLowerCase().startsWith('e') ? 'e' : 'u';
		const mismoTipo = porCodigo.filter((correo) => correo.startsWith(prefijo));
		const candidatos = mismoTipo.length ? mismoTipo : porCodigo;
		return candidatos.length === 1 ? candidatos[0] : null;
	}
	const idiomas = correos.filter((x) => DOCENTE_IDIOMAS.test(x));
	if (idiomas.length) return desempatarDocente(idiomas, consulta);
	const docentes = correos.filter((x) => DOCENTE_UPC.test(x));
	if (docentes.length) return desempatarDocente(docentes, consulta);
	const [apellidos, nombres] = consulta.nombre.split(',');
	const nombre = llave(nombres ?? apellidos).split(' ')[0];
	// Blackboard y WeTalk pueden ordenar los apellidos de forma distinta.
	const palabras = new Set(llave(consulta.nombre).split(' '));
	const candidatos = correos.filter((x) => {
		const [alias] = x.split('@');
		const [primero, segundo, resto] = alias.split('.');
		return (
			!!segundo &&
			!resto &&
			palabras.has(primero) &&
			palabras.has(segundo) &&
			(!nombres || primero === nombre)
		);
	});
	return candidatos.length === 1 ? candidatos[0] : null;
}

/** Acciona solamente el buscador visible de Personas. La sesión y los resultados se leen de la página. */
export function guionOutlook(cuenta: string, consultas: ConsultaOutlook[]) {
	return String.raw`(() => {
  if (location.origin !== ${JSON.stringify(OUTLOOK)} || !/^\/people(?:\/|$)/.test(location.pathname)) return;
  if (window.miUpcPersonasEnCurso || typeof window.ReactNativeWebView?.postMessage !== 'function') return;
  window.miUpcPersonasEnCurso = true;
  const cuenta = ${JSON.stringify(cuenta.toUpperCase())};
  const consultas = ${JSON.stringify(consultas)};
  const enviar = (mensaje) => window.ReactNativeWebView.postMessage(JSON.stringify({ cuenta, ...mensaje }));
  const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
  const palabrasDe = (s) => (s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z0-9]+/g) || []);
  const llave = (s) => palabrasDe(s).sort().join(' ');
  const visible = (el) => !!el?.getClientRects().length;
  const buscador = () => document.getElementById('topSearchInput');
  const identidad = () => {
    const titulo = document.title.match(/^(?:Contactos|Personas|People|Contacts):\s*([ue]20\d{2}[a-z0-9]{5})\b/i)?.[1];
    const arbol = [...document.querySelectorAll('[role="treeitem"]')].filter(visible)
      .map((el) => el.innerText?.trim()).find((s) => /^[ue]20\d{2}[a-z0-9]{5}@upc\.edu\.pe$/i.test(s ?? ''));
    const cuentas = [titulo, arbol?.split('@')[0]].filter(Boolean).map((s) => s.toUpperCase());
    return cuentas.length ? cuentas.every((s) => s === cuenta) : null;
  };
  const filas = () => [...document.querySelectorAll('[role="row"]')].filter(visible);
  const cargando = () => typeof document.querySelector === 'function' && !!document.querySelector('[role="progressbar"]');
  const sinResultados = () => {
    if (cargando() || filas().length) return false;
    const texto = document.body?.innerText ?? '';
    return /(?:No encontramos|No se encontraron|No results|We didn['’]t find|Sin resultados)/i.test(texto);
  };
  const anclasDocente = (nombre) => {
    const [parte, nombres] = nombre.split(',');
    const a = palabrasDe(parte);
    const b = nombres ? palabrasDe(nombres) : [];
    return b.length ? [b[0], a[0]].filter(Boolean) : [a[0], a[Math.max(1, a.length - 2)]].filter(Boolean);
  };
  const coincide = (linea, nombre, alumno, clave, anclas) => {
    if (!linea) return false;
    if (llave(linea) === clave) return true;
    if (alumno) return false;
    const pLinea = [...new Set(palabrasDe(linea))];
    const pNombre = [...new Set(palabrasDe(nombre))];
    if (pLinea.length < 2) return false;
    const [chico, grande] = pLinea.length <= pNombre.length
      ? [pLinea, new Set(pNombre)]
      : [pNombre, new Set(pLinea)];
    return anclas.every((w) => pLinea.includes(w)) && chico.every((w) => grande.has(w));
  };
  const salida = (nombre, alumno) => {
    const clave = llave(nombre);
    const anclas = alumno ? [] : anclasDocente(nombre);
    return filas().flatMap((fila) => {
      const celdas = [...fila.querySelectorAll('[role="gridcell"]')];
      const mismoNombre = celdas.some((el) =>
        (el.innerText ?? '').split('\n').some((linea) => coincide(linea, nombre, alumno, clave, anclas)) ||
        [...el.querySelectorAll('button, [role="button"], [title]')].filter(visible).some((nodo) =>
          [nodo.textContent, nodo.title, nodo.getAttribute('aria-label')].some((texto) =>
            coincide(texto, nombre, alumno, clave, anclas))));
      return mismoNombre
        ? celdas.flatMap((el) =>
          ((el.innerText ?? '') + '\n' + (el.textContent ?? '')).match(/[a-z0-9._%+-]+@upc\.edu\.pe\b/gi) || [])
        : [];
    });
  };
  const esDocenteOficial = (correo) => /^pc[a-z]{2}[a-z0-9]{2,}@upc\.edu\.pe$/i.test(correo);
  const enviarConsulta = async ({ nombre, alumno }, busqueda = nombre) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (!setter) return [];
    const entrada = buscador();
    if (!visible(entrada) || identidad() !== true) return [];
    if (document.activeElement !== entrada) {
      entrada.focus();
      await pausa(30);
    }
    setter.call(entrada, busqueda.replace(/,/g, ' ').replace(/\s+/g, ' ').trim());
    entrada.dispatchEvent(new Event('input', { bubbles: true }));
    await pausa(40);
    const boton = [...document.querySelectorAll('button')].find((el) =>
      visible(el) && /^(?:Buscar|Search)$/i.test(el.getAttribute('aria-label') || el.innerText.trim()));
    if (boton) boton.click();
    else {
      entrada.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true
      }));
    }
    const inicio = Date.now();
    const hasta = inicio + (alumno ? 3200 : 4200);
    let primera = null, iguales = 0, vacio = 0;
    while (Date.now() < hasta) {
      await pausa(55);
      if (identidad() !== true) throw new Error('cuenta');
      const correos = [...new Set(salida(nombre, alumno))];
      const firma = correos.join('|');
      if (firma) {
        iguales = firma === primera ? iguales + 1 : 0;
        primera = firma;
        // Para alumno o docente pcid..., basta una confirmación; si el docente solo muestra otro alias, damos un breve margen por si llega pcid...
        const listo = alumno || correos.some((c) => /^pcid[a-z0-9]{2,}@upc\.edu\.pe$/i.test(c)) ? 1 : 3;
        if (iguales >= listo) return correos;
        continue;
      }
      primera = null;
      iguales = 0;
      if (Date.now() - inicio > 800 && sinResultados()) {
        if (++vacio >= 4) return [];
      } else {
        vacio = 0;
      }
    }
    return [...new Set(salida(nombre, alumno))];
  };
  const abreviarDocente = (nombre) => {
    const [parte, nombres] = nombre.split(',');
    const palabras = parte.trim().split(/\s+/);
    return nombres
      ? nombres.trim().split(/\s+/)[0] + ' ' + palabras[0]
      : palabras[0] + ' ' + palabras[Math.max(1, palabras.length - 2)];
  };
  (async () => {
    const hasta = Date.now() + 18000;
    while (Date.now() < hasta) {
      const cuentaCorrecta = identidad();
      if (cuentaCorrecta === false) return;
      if (cuentaCorrecta && visible(buscador())) break;
      await pausa(80);
    }
    const reintentos = [];
    for (const [indice, consulta] of consultas.entries()) {
      if (identidad() !== true || !visible(buscador())) break;
      let correos = await enviarConsulta(consulta);
      if (!consulta.alumno && !correos.some(esDocenteOficial)) {
        const corta = abreviarDocente(consulta.nombre);
        if (corta && llave(corta) !== llave(consulta.nombre)) {
          const extra = await enviarConsulta(consulta, corta);
          correos = [...new Set([...correos, ...extra])];
        }
      }
      if (correos.length) enviar({ indice, correos });
      else if (consulta.alumno && reintentos.length < 3) reintentos.push(indice);
    }
    for (const indice of reintentos) {
      if (identidad() !== true || !visible(buscador())) break;
      const correos = await enviarConsulta(consultas[indice]);
      if (correos.length) enviar({ indice, correos });
    }
  })().catch(() => {}).finally(() => enviar({ fin: true }));
})(); true;`;
}
