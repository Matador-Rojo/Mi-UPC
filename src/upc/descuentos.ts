import { enFrase, llave } from './ciclo.ts';

/** Lo que una empresa da a quien muestra su TIU, según el blog de Vida Universitaria. */
export type Descuento = {
	nombre: string;
	tema: string;
	beneficio: string | null;
	/** Último día, `2027-02-28`. */
	hasta: string | null;
	url: string;
};

/** Página pública de la UPC con las categorías de descuentos. */
export const DESCUENTOS = 'https://www.upc.edu.pe/servicios/vida-universitaria/descuentos-con-tiu/';
const ENTRADA =
	/https:\/\/blogs\.upc\.edu\.pe\/vida-universitaria\/\d{4}\/\d{2}\/\d{2}\/[\w%-]+\/?/g;
const ENTIDADES: Record<string, string> = { amp: '&', nbsp: ' ', quot: '"', lt: '<', gt: '>' };
const articulo = (html: string) => /<article[\s\S]*?<\/article>/.exec(html)?.[0] ?? html;
/** Un renglón por párrafo o punto de lista. */
const renglones = (html: string) =>
	html
		.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
		.replace(/<\/(li|p|h\d|div)>|<br\s*\/?>/g, '\n')
		.replace(/<[^>]*>/g, '')
		.replace(/&#x?([\da-f]+);/gi, (todo, n: string) =>
			String.fromCodePoint(parseInt(n, /x/i.test(todo) ? 16 : 10))
		)
		.replace(/&(\w+);/g, (todo, e: string) => ENTIDADES[e] ?? todo)
		.split('\n')
		.map((r) => r.replace(/\s+/g, ' ').trim())
		.filter(Boolean);
const titulo = (html: string) =>
	renglones(/<h1[^>]*>[\s\S]*?<\/h1>/.exec(html)?.[0] ?? '').join(' ');

/** Las entradas del blog que enlaza una página: de la principal salen las categorías y de cada una, sus empresas. */
export const entradasDe = (html: string) => [...new Set(articulo(html).match(ENTRADA) ?? [])];

const TEMAS: [string, RegExp][] = [
	['Comida', /restaurant|cafe/],
	['Gimnasios', /entrenamiento/],
	['Cursos', /escuela/],
	['Bienestar', /salud/],
	['Compras', /compra/],
	['Regalos', /regalo/],
	['Deporte', /deportiv/],
	['Mascotas', /pet/],
	['Moda', /moda/],
	['Servicios', /servicio/],
];
/** «RESTAURANTES Y CAFÉS» es Comida: en los filtros no entra el nombre completo. */
export const temaDe = (html: string) => {
	const t = titulo(html);
	return TEMAS.find(([, r]) => r.test(llave(t)))?.[0] ?? enFrase(t);
};

/** «BURGER KING» pasa a «Burger King»; las siglas de tres letras, como KFC, se quedan. */
const enNombre = (v: string) =>
	v !== v.toUpperCase() || v.length < 4
		? v
		: v
				.toLowerCase()
				.replace(
					/(^|[^\p{L}.])(\p{L})/gu,
					(_, a: string, b: string) => a + b.toUpperCase()
				);

const MESES =
	'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(
		' '
	);
const iso = (a: string, m: number, d: string) =>
	`${a}-${String(m).padStart(2, '0')}-${d.padStart(2, '0')}`;
function ultimoDia(texto: string) {
	const escrita = /vigencia[\s\S]{0,60}?(\d{1,2}) de ([a-z]+) (?:de |del )?(\d{4})/i.exec(texto);
	const mes = escrita
		? MESES.indexOf(escrita[2].toLowerCase().replace('setiembre', 'septiembre'))
		: -1;
	if (escrita && mes >= 0) return iso(escrita[3], mes + 1, escrita[1]);
	const cortas = [...texto.matchAll(/\bal (\d{1,2})\/(\d{1,2})\/(20\d{2})/g)];
	const [, d, m, a] = cortas.at(-1) ?? [];
	return d ? iso(a, Number(m), d) : null;
}

export function aDescuento(html: string, url: string, tema: string): Descuento | null {
	const nombre = enNombre(titulo(html));
	if (!nombre) return null;
	const todos = renglones(articulo(html));
	const desde = todos.findIndex((r) => /^beneficio/i.test(r));
	const largo = todos
		.slice(desde + 1)
		.findIndex((r) => /^(locales|restriccion|vigencia|medio donde|clases en)/i.test(r));
	// «Beneficios:» va solo en su renglón; a veces el primero ya viene al lado.
	const beneficios = (
		desde < 0 ? [] : todos.slice(desde, largo < 0 ? desde + 6 : desde + 1 + largo)
	)
		.map((r) => r.replace(/^beneficios?[^:]{0,20}:\s*/i, ''))
		.filter(Boolean);
	// «Combo Maki:» no dice nada sin lo que sigue.
	const primero = beneficios[0]?.endsWith(':') ? beneficios.slice(0, 2).join(' ') : beneficios[0];
	const deAlumnos = todos.find((r) => /^beneficio estudiantes?:/i.test(r));
	return {
		nombre,
		tema,
		beneficio:
			deAlumnos?.replace(/^[^:]*:\s*/, '') ??
			primero?.replace(/^\d+\s*\.[.\s-]*/, '') ??
			null,
		hasta: ultimoDia(todos.join('\n')),
		url,
	};
}

/** Los que todavía valen, el mismo día que vencen incluido. */
export const vigentes = (todos: Descuento[], hoy: string) =>
	todos.filter((d) => !d.hasta || d.hasta >= hoy);

/** Lee todo de nuevo. `completo` es falso si alguna página falló. */
export async function leerDescuentos(pagina: (url: string) => Promise<string>) {
	let completo = true;
	const leer = async (urls: string[]) => {
		const html: (string | null)[] = [];
		// De seis en seis, para no llenar de pedidos el blog.
		for (let i = 0; i < urls.length; i += 6)
			html.push(
				...(await Promise.all(
					urls.slice(i, i + 6).map((u) =>
						pagina(u).catch(() => {
							completo = false;
							return null;
						})
					)
				))
			);
		return html;
	};
	const categorias = await leer(entradasDe(await pagina(DESCUENTOS)));
	const empresas = categorias.flatMap((html) =>
		html ? entradasDe(html).map((url) => ({ url, tema: temaDe(html) })) : []
	);
	const paginas = await leer(empresas.map((e) => e.url));
	const todos = empresas.flatMap(
		({ url, tema }, i) => (paginas[i] && aDescuento(paginas[i], url, tema)) || []
	);
	if (!todos.length) throw new Error('No se pudieron leer los descuentos.');
	return { todos, completo };
}
