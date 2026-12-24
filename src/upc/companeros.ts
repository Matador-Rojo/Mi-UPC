// Quiénes llevan el mismo curso, según la lista de Mi UPC. Solo lectura.
import { enNombre, llave, type CursoCiclo } from './ciclo.ts';
import { ErrorUpc, filas, leer, texto, type Acceso, type Fila } from './miupc.ts';

export type Companero = { nombre: string; codigo: string | null; correo: string | null };

/** Con qué nombre se guarda su lista en el teléfono. */
export const claveCurso = (c: Pick<CursoCiclo, 'codigo' | 'seccion'>) => `${c.codigo}:${c.seccion}`;

/** El código de la UPC (U en pregrado, E en EPE/posgrado), con o sin su letra: 2026 y cinco letras o números. */
const CODIGO = /(?:^|[^a-z0-9])([ue])?(20\d{2}[a-z0-9]{5})(?:@|$)/i;

export function aCompaneros(datos: unknown, miCodigo: string): Companero[] {
	const vistos = new Set([miCodigo.toUpperCase()]);
	return filas(datos)
		.flatMap((x): Companero[] => {
			const nombre = [x.apellidoPaterno, x.nombre]
				.map(texto)
				.filter((v) => v !== null)
				.map(enNombre)
				.join(', ');
			if (!nombre) return [];
			const publicado = texto(x.email);
			const hallado = [x.codigoAlumno, publicado]
				.map((v) => CODIGO.exec(String(v ?? '')))
				.find(Boolean);
			const prefijo = (hallado?.[1] ?? miCodigo[0] ?? 'U').toUpperCase();
			const codigo = hallado ? `${prefijo}${hallado[2].toUpperCase()}` : null;
			// La lista puede repetir a alguien entre dos páginas.
			const quien = codigo ?? publicado ?? nombre;
			if (vistos.has(quien)) return [];
			vistos.add(quien);
			return [
				{
					nombre,
					codigo,
					// El correo de todo alumno es su código; UPC no siempre lo publica.
					correo: publicado ?? (codigo && `${codigo.toLowerCase()}@upc.edu.pe`),
				},
			];
		})
		.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

/** La misma persona aunque cambie el orden: «Rojas, Ana» y «Ana Rojas». */
export const llavePersona = (nombre: string) => llave(nombre).split(' ').sort().join(' ');
/** Les pone el correo y el código ya encontrados. Si dos se llaman igual, no se adivina de quién es. */
export function conCorreos(leidos: Companero[], guardados: Companero[]): Companero[] {
	const unico = (lista: Companero[], quien: string) => {
		const suyos = lista.filter((c) => llavePersona(c.nombre) === quien);
		return suyos.length === 1 ? suyos[0] : null;
	};
	return leidos.map((c) => {
		const quien = llavePersona(c.nombre);
		const antes = unico(leidos, quien) && unico(guardados, quien);
		return antes
			? { ...c, correo: c.correo ?? antes.correo, codigo: c.codigo ?? antes.codigo }
			: c;
	});
}

/** La lista llega por páginas: la primera dice cuántas personas son en total. */
export async function leerCompaneros(
	a: Acceso,
	p: Fila,
	curso: Pick<CursoCiclo, 'codigo' | 'seccion' | 'grupo' | 'periodo'>
): Promise<Companero[]> {
	const pagina = (n: number) =>
		leer(
			a,
			'/Cursos/v1/ListaDeAlumnosPorCurso',
			{
				CodLineaNegocio: p.codLineaNegocio,
				CodModalEst: p.codModalidadEstActual,
				CodigoNivel: p.codNivel,
				CodUsuario: a.codigo,
				CodPeriodo: curso.periodo ?? p.codPeriodoBanner,
				CodCurso: curso.codigo,
				Grupo: curso.grupo ?? '',
				Seccion: curso.seccion,
				Page: String(n),
			},
			false,
			{ sinDatos: (b) => Array.isArray(b.data) && !b.data.length }
		);
	const { datos, total } = await pagina(1);
	const primera = filas(datos ?? []);
	const paginas = primera.length ? Math.ceil((total ?? 0) / primera.length) : 1;
	if (paginas > 40) throw new ErrorUpc('Mi UPC devolvió una lista que no reconozco.');
	const resto = await Promise.all(
		Array.from({ length: Math.max(0, paginas - 1) }, (_, i) => pagina(i + 2))
	);
	return aCompaneros([...primera, ...resto.flatMap((r) => filas(r.datos ?? []))], a.codigo);
}
