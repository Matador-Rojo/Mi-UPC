type Base = {
	execAsync(sql: string): Promise<void>;
	getFirstAsync<T>(sql: string): Promise<T | null>;
	runAsync(sql: string, parametro: string): Promise<unknown>;
	withTransactionAsync(tarea: () => Promise<void>): Promise<void>;
};

/** La marca y los datos se guardan juntos. Si se interrumpe la copia, la base anterior sigue disponible. */
export async function migrarAlmacen(base: Base, rutaAnterior: string | null) {
	const version = await base.getFirstAsync<{ user_version: number }>('PRAGMA main.user_version');
	if (version?.user_version === 1) {
		await base.getFirstAsync('SELECT key FROM main.storage LIMIT 1');
		return;
	}
	if (version?.user_version !== 0) throw new Error('Versión de almacenamiento desconocida.');

	if (rutaAnterior) await base.runAsync("ATTACH DATABASE ? AS anterior KEY ''", rutaAnterior);
	try {
		await base.withTransactionAsync(async () => {
			await base.execAsync(
				'CREATE TABLE main.storage (key TEXT PRIMARY KEY NOT NULL, value TEXT)'
			);
			if (rutaAnterior) {
				const tabla = await base.getFirstAsync(
					"SELECT name FROM anterior.sqlite_schema WHERE type = 'table' AND name = 'storage'"
				);
				if (tabla) {
					await base.execAsync(
						'INSERT INTO main.storage SELECT key, value FROM anterior.storage'
					);
					const conteo = await base.getFirstAsync<{ iguales: number }>(
						'SELECT (SELECT count(*) FROM main.storage) = (SELECT count(*) FROM anterior.storage) AS iguales'
					);
					if (conteo?.iguales !== 1) throw new Error('La copia quedó incompleta.');
				}
			}
			await base.execAsync('PRAGMA main.user_version = 1');
		});
	} finally {
		if (rutaAnterior) await base.execAsync('DETACH DATABASE anterior');
	}
}
