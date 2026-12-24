// La tarea que busca versiones nuevas usa WorkManager, que guarda su cola con Room. R8 borra el constructor de
// esa base porque solo se llama por reflexión, y sin él la versión final se cierra al abrir.
// Además, el WorkManager 2.10.5 que trae expo-background-task cree que hay internet cuando Android la tiene
// bloqueada con el teléfono quieto: la búsqueda falla y espera otra hora. Lo corrigen las 2.11.1 y 2.11.2.
const fs = require('fs');
const path = require('path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const REGLA = '-keep class * extends androidx.room.RoomDatabase { <init>(); }';
const WORK = "implementation 'androidx.work:work-runtime-ktx:2.11.2'";

const conWorkManager = (config) =>
	withAppBuildGradle(config, (c) => {
		if (!c.modResults.contents.includes(WORK))
			c.modResults.contents += `\ndependencies {\n    ${WORK}\n}\n`;
		return c;
	});

module.exports = (config) =>
	withDangerousMod(conWorkManager(config), [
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
