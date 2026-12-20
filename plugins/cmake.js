// Usa CMake 4.1.2 (con ninja 1.12) para la parte en C++ de React Native.
// El CMake 3.22.1 que pide por defecto trae ninja 1.10, que en Windows no acepta rutas de más
// de 260 caracteres, y las de esta carpeta pasan de 350. Windows ya tiene activadas las rutas largas.
// Requiere 'cmake/4.1.2' en el SDK de Android (sdkmanager). Se fija con cmake.dir en
// android/local.properties, que vale para todos los módulos.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const VERSION = '4.1.2';

function ajustarSqlite(proyecto) {
	// SQLCipher compila expo-sqlite desde sus fuentes y CMake 4 ya no admite el mínimo 3.4.1 del paquete.
	const archivo = path.join(proyecto, 'node_modules', 'expo-sqlite', 'android', 'CMakeLists.txt');
	const codigo = fs.readFileSync(archivo, 'utf8');
	const actualizado = codigo.replace(
		/^cmake_minimum_required\(VERSION 3\.4\.1\)/m,
		'cmake_minimum_required(VERSION 3.5)'
	);
	if (actualizado !== codigo) fs.writeFileSync(archivo, actualizado);
}

module.exports = (config) =>
	withDangerousMod(config, [
		'android',
		(c) => {
			const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
			if (!sdk) throw new Error('plugins/cmake.js: falta ANDROID_HOME.');
			const cmake = path.join(sdk, 'cmake', VERSION);
			if (!fs.existsSync(cmake))
				throw new Error(
					`plugins/cmake.js: falta ${cmake} (sdkmanager 'cmake/${VERSION}').`
				);
			const archivo = path.join(c.modRequest.platformProjectRoot, 'local.properties');
			const antes = fs.existsSync(archivo)
				? fs.readFileSync(archivo, 'utf8').replace(/^cmake\.dir=.*\n?/m, '')
				: '';
			// local.properties es formato Java: las barras invertidas y los dos puntos van escapados.
			fs.writeFileSync(
				archivo,
				antes + `cmake.dir=${cmake.replace(/\\/g, '\\\\').replace(/:/g, '\\:')}\n`
			);
			ajustarSqlite(c.modRequest.projectRoot);
			return c;
		},
	]);
