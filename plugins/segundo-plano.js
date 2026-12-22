// La tarea que busca versiones nuevas usa WorkManager, que guarda su cola con Room. R8 borra el constructor de
// esa base porque solo se llama por reflexión, y sin él la versión final se cierra al abrir.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const REGLA = '-keep class * extends androidx.room.RoomDatabase { <init>(); }';

module.exports = (config) =>
	withDangerousMod(config, [
		'android',
		(c) => {
			const archivo = path.join(
				c.modRequest.platformProjectRoot,
				'app',
				'proguard-rules.pro'
			);
			const reglas = fs.readFileSync(archivo, 'utf8');
			if (!reglas.includes(REGLA))
				fs.writeFileSync(archivo, `${reglas.trimEnd()}\n\n${REGLA}\n`);
			return c;
		},
	]);
