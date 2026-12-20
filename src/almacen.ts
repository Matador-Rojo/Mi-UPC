import { getRandomBytesAsync } from 'expo-crypto';
import { File } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import {
	defaultDatabaseDirectory,
	deleteDatabaseAsync,
	openDatabaseAsync,
	type SQLiteDatabase,
} from 'expo-sqlite';
import { migrarAlmacen } from './almacenMigracion';

const ANTERIOR = 'ExpoSQLiteStorage';
const ACTUAL = 'MiUPCSeguro-v1';
const CLAVE = 'clave-almacen-v1';
const OPCIONES = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
let base: SQLiteDatabase | null = null;
let abriendo: Promise<void> | null = null;

const ruta = (nombre: string) => `${defaultDatabaseDirectory}/${nombre}`;
const archivo = (nombre: string) => new File(encodeURI(`file://${ruta(nombre)}`));

async function abrir() {
	let clave = await SecureStore.getItemAsync(CLAVE, OPCIONES);
	if (clave === null) {
		// Si la clave dejó de estar disponible, el archivo cifrado se conserva intacto.
		if (archivo(ACTUAL).exists)
			throw new Error('La clave del almacenamiento ya no está disponible.');
		clave = Array.from(await getRandomBytesAsync(32), (byte) =>
			byte.toString(16).padStart(2, '0')
		).join('');
		await SecureStore.setItemAsync(CLAVE, clave, OPCIONES);
	}
	if (!/^[a-f0-9]{64}$/.test(clave)) throw new Error('Clave de almacenamiento inválida.');

	const db = await openDatabaseAsync(ACTUAL, { useNewConnection: true });
	try {
		await db.execAsync(`PRAGMA key = "x'${clave}'"`);
		const cipher = await db.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
		if (!cipher?.cipher_version)
			throw new Error('El almacenamiento cifrado no está disponible.');
		await db.execAsync('PRAGMA main.synchronous = FULL');

		const anterior = archivo(ANTERIOR).exists;
		await migrarAlmacen(db, anterior ? ruta(ANTERIOR) : null);
		if (anterior) await deleteDatabaseAsync(ANTERIOR);
		// También limpia restos si Android cerró la app justo después de borrar la base anterior.
		for (const sufijo of ['-journal', '-wal', '-shm']) {
			const resto = archivo(ANTERIOR + sufijo);
			if (resto.exists) resto.delete();
		}
		base = db;
	} catch (error) {
		await db.closeAsync();
		throw error;
	}
}

export function prepararAlmacen() {
	if (base) return Promise.resolve();
	return (abriendo ??= abrir().finally(() => {
		abriendo = null;
	}));
}

function conexion() {
	if (!base) throw new Error('El almacenamiento aún no está disponible.');
	return base;
}

export default {
	getItemSync(clave: string) {
		return (
			conexion().getFirstSync<{ value: string }>(
				'SELECT value FROM storage WHERE key = ?',
				clave
			)?.value ?? null
		);
	},
	setItemSync(clave: string, valor: string) {
		conexion().runSync(
			'INSERT INTO storage (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
			clave,
			valor
		);
	},
	removeItemSync(clave: string) {
		conexion().runSync('DELETE FROM storage WHERE key = ?', clave);
	},
	getAllKeysSync() {
		return conexion()
			.getAllSync<{ key: string }>('SELECT key FROM storage')
			.map(({ key }) => key);
	},
};
