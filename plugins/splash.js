// Elimina el ícono con borde del splash nativo de Android 12+ para que la app abra
// directamente sobre el fondo limpio del tema y dé paso sin cortes a PantallaCarga.tsx.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const DRAWABLE_TRANSPARENTE = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="@android:color/transparent" />
  <size android:width="1dp" android:height="1dp" />
</shape>
`;

const STYLES_CLARO = `<?xml version="1.0" encoding="utf-8"?>
<resources xmlns:tools="http://schemas.android.com/tools">
  <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
    <item name="android:editTextBackground">@drawable/rn_edit_text_material</item>
    <item name="colorPrimary">@color/colorPrimary</item>
    <item name="android:statusBarColor">@android:color/transparent</item>
    <item name="android:navigationBarColor">@android:color/transparent</item>
  </style>
  <style name="Theme.App.SplashScreen" parent="AppTheme">
    <item name="android:windowBackground">@color/miupc_splash_bg</item>
    <item name="android:windowSplashScreenBackground" tools:targetApi="s">@color/miupc_splash_bg</item>
    <item name="android:windowSplashScreenAnimatedIcon" tools:targetApi="s">@drawable/splash_transparent</item>
    <item name="android:windowSplashScreenAnimationDuration" tools:targetApi="s">0</item>
  </style>
</resources>
`;

const COLOR_CLARO = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <color name="miupc_splash_bg">#F9FAFF</color>
</resources>
`;

const COLOR_OSCURO = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <color name="miupc_splash_bg">#0B1020</color>
</resources>
`;

module.exports = (config) => {
	return withDangerousMod(config, [
		'android',
		(c) => {
			const res = path.join(c.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
			const dirDrawable = path.join(res, 'drawable');
			const dirValues = path.join(res, 'values');
			const dirValuesNight = path.join(res, 'values-night');

			fs.mkdirSync(dirDrawable, { recursive: true });
			fs.mkdirSync(dirValues, { recursive: true });
			fs.mkdirSync(dirValuesNight, { recursive: true });

			fs.writeFileSync(
				path.join(dirDrawable, 'splash_transparent.xml'),
				DRAWABLE_TRANSPARENTE,
				'utf8'
			);
			fs.writeFileSync(path.join(dirValues, 'styles.xml'), STYLES_CLARO, 'utf8');
			fs.writeFileSync(path.join(dirValues, 'miupc_splash_colors.xml'), COLOR_CLARO, 'utf8');
			fs.writeFileSync(
				path.join(dirValuesNight, 'miupc_splash_colors.xml'),
				COLOR_OSCURO,
				'utf8'
			);
			return c;
		},
	]);
};
