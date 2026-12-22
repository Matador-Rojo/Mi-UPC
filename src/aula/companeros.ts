// Quiénes llevan el mismo curso, según el aula virtual. Solo lectura; no se guarda en el teléfono.
import { enNombre } from '../upc/ciclo.ts';
import { enElAula } from './blackboard.ts';

export type Companero = { nombre: string; codigo: string | null; correo: string | null };

export const leerCompaneros = (id: string) =>
	enElAula(`
    const personas = await leerTodo(API + '/courses/${id}/users?expand=user&limit=100');
    decir({ yo, datos: { personas } });`);

/** El código de la UPC, con o sin su U: 2026 y cinco letras o números. */
const CODIGO = /(?:^|[^a-z0-9])u?(20\d{2}[a-z0-9]{5})(?:@|$)/i;

export function aCompaneros(datos: any, miCodigo: string): Companero[] {
	const personas: any[] = Array.isArray(datos?.personas) ? datos.personas : [];
	return personas
		.flatMap((p): Companero[] => {
			const u = p?.user;
			if (p?.courseRoleId !== 'Student' || p.availability?.available === 'No' || !u)
				return [];
			const nombre = [u.name?.family, u.name?.given]
				.filter((x) => typeof x === 'string' && x.trim())
				.map((x) => enNombre(x.trim()))
				.join(', ');
			if (!nombre) return [];
			const publicado = typeof u.contact?.email === 'string' ? u.contact.email : null;
			const pistas = [u.userName, u.name?.other, publicado, u.studentId];
			const hallado = pistas.map((x) => CODIGO.exec(String(x ?? ''))?.[1]).find(Boolean);
			const codigo = hallado ? `U${hallado.toUpperCase()}` : null;
			return [
				{
					nombre,
					codigo,
					// El correo de todo alumno es su código; Blackboard no siempre lo publica.
					correo: publicado ?? (codigo && `${codigo.toLowerCase()}@upc.edu.pe`),
				},
			];
		})
		.filter((c) => c.codigo !== miCodigo.toUpperCase())
		.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
