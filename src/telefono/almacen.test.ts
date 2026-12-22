import assert from 'node:assert/strict';
import { mkdtempSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, type TestContext } from 'node:test';
import { migrarAlmacen } from './almacenMigracion.ts';

function preparar(t: TestContext) {
	const dir = mkdtempSync(join(tmpdir(), 'miupc-almacen-'));
	const ruta = join(dir, 'ExpoSQLiteStorage');
	const anterior = new DatabaseSync(ruta);
	const actual = new DatabaseSync(':memory:');
	t.after(() => {
		actual.close();
		anterior.close();
		unlinkSync(ruta);
		rmdirSync(dir);
	});
	anterior.exec('CREATE TABLE storage (key TEXT PRIMARY KEY NOT NULL, value TEXT)');
	const datos = [
		['datos-v1', '{"comprobado":103,"alumno":{"codUsuario":"PRUEBA"}}'],
		['foto:PRUEBA', 'data:image/jpeg;base64,Zm90byBkZSBwcnVlYmE='],
		['foto-upc:v1:PRUEBA', 'imagen de ejemplo'],
		['cursos:PRUEBA:lista', '[]'],
		['modo', 'sistema'],
	];
	const insertar = anterior.prepare('INSERT INTO storage VALUES (?, ?)');
	for (const fila of datos) insertar.run(...fila);

	let interrumpir = false;
	const base: Parameters<typeof migrarAlmacen>[0] = {
		async execAsync(sql: string) {
			if (interrumpir && sql === 'PRAGMA main.user_version = 1')
				throw new Error('Interrumpido');
			actual.exec(sql);
		},
		async getFirstAsync<T>(sql: string) {
			return (actual.prepare(sql).get() as T | undefined) ?? null;
		},
		async runAsync(sql: string, parametro: string) {
			// SQLite estándar no acepta KEY. La conexión cifrada se comprueba aparte con SQLCipher.
			return actual.prepare(sql.replace(" KEY ''", '')).run(parametro);
		},
		async withTransactionAsync(fn: () => Promise<void>) {
			actual.exec('BEGIN');
			try {
				await fn();
				actual.exec('COMMIT');
			} catch (error) {
				actual.exec('ROLLBACK');
				throw error;
			}
		},
	};
	return {
		anterior,
		actual,
		ruta,
		base,
		datos,
		interrumpir: () => {
			interrumpir = true;
		},
		reintentar: () => {
			interrumpir = false;
		},
	};
}

test('la migración conserva la foto, el horario, la cuenta y los ajustes sin restaurar entradas antiguas al reabrir', async (t) => {
	const { actual, ruta, base, datos } = preparar(t);
	await migrarAlmacen(base, ruta);
	for (const [clave, valor] of datos) {
		assert.equal(
			actual.prepare('SELECT value FROM storage WHERE key = ?').get(clave)?.value,
			valor
		);
	}
	actual.exec("UPDATE storage SET value = 'oscuro' WHERE key = 'modo'");
	await migrarAlmacen(base, ruta);
	assert.equal(
		actual.prepare("SELECT value FROM storage WHERE key = 'modo'").get()?.value,
		'oscuro'
	);
});

test('una interrupción durante la copia permite reintentar con la base anterior intacta', async (t) => {
	const { anterior, actual, ruta, base, datos, interrumpir, reintentar } = preparar(t);
	interrumpir();
	await assert.rejects(migrarAlmacen(base, ruta), /Interrumpido/);
	assert.equal(actual.prepare('PRAGMA user_version').get()?.user_version, 0);
	assert.equal(
		anterior.prepare('SELECT count(*) AS cantidad FROM storage').get()?.cantidad,
		datos.length
	);
	reintentar();
	await migrarAlmacen(base, ruta);
	assert.equal(
		actual.prepare('SELECT count(*) AS cantidad FROM storage').get()?.cantidad,
		datos.length
	);
});
