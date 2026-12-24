import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CursoCiclo } from '../upc/ciclo.ts';
import type { Datos } from '../upc/datosLocales';
import { cursosDeAhora } from '../upc/ciclo.ts';
import { conEjemplo, cursoDeEjemplo, cursoPara, GUIAS } from './guias.ts';

// Datos inventados.
const ahora = new Date(2026, 9, 12, 9);
const con = (...cursos: CursoCiclo[]) => ({ ciclo: { cursos } }) as Datos;
const curso = (mas: Partial<CursoCiclo>): CursoCiclo => ({
	...cursoDeEjemplo(ahora),
	codigo: '1A',
	nombre: 'Física I',
	...mas,
});

test('tutoriales: usan un curso del alumno si ahí se ve lo que enseñan', () => {
	const vacio = curso({ codigo: '1B', notas: [], faltas: null });
	const lleno = curso({});
	assert.equal(cursoPara('notas', con(vacio, lleno), ahora), lleno);
	assert.equal(cursoPara('faltas', con(vacio, lleno), ahora), lleno);
	const nunca = curso({ faltas: { faltas: 0, dictadas: 9, porcentaje: 0, programadas: 28 } });
	assert.equal(cursoPara('faltas', con(nunca), ahora), null);
});

test('tutoriales: sin notas por salir, en inglés o con el curso cerrado, va el de ejemplo', () => {
	const todas = curso({ notas: [{ nombre: 'Final', peso: 100, nota: '15' }] });
	assert.equal(cursoPara('notas', con(todas), ahora), null);
	assert.equal(cursoPara('notas', con(curso({ nombre: 'Inglés 3' })), ahora), null);
	assert.equal(cursoPara('notas', {} as Datos, ahora), null);
	const cerrado = {
		...con(curso({ periodo: '202620' })),
		historial: [
			{
				periodos: [
					{
						periodo: '202620',
						cursos: [{ codigo: '1A', nota: '15', estado: 'Aprobado' }],
					},
				],
			},
		],
	} as unknown as Datos;
	assert.equal(cursoPara('notas', cerrado, ahora), null);
});

test('tutoriales: el curso de ejemplo se ve y sirve para los dos, sin cambiar los datos', () => {
	const datos = con(curso({}));
	const ejemplo = conEjemplo(datos, ahora);
	assert.deepEqual(
		cursosDeAhora(ejemplo, ahora).cursos.map((c) => c.nombre),
		['Curso de ejemplo']
	);
	assert.ok(cursoPara('notas', ejemplo, ahora));
	assert.ok(cursoPara('faltas', ejemplo, ahora));
	assert.equal(datos.ciclo?.cursos?.[0].nombre, 'Física I');
	assert.ok(GUIAS.every((g) => g.pasos.length >= 3 && g.pasos.length <= 7));
});
