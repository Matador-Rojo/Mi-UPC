// Configura la actualización propia de Mi UPC desde GitHub Releases (solo Android).
// Agrega el permiso REQUEST_INSTALL_PACKAGES, un FileProvider privado en cacheDir/actualizaciones/
// y un módulo nativo en Kotlin que descarga el APK, comprueba su SHA-256 y su firma y, cuando el alumno lo pide, lo instala.
// Desde Android 12 una app puede actualizarse a sí misma sin la ventana de Android; si Android igual la pide, se muestra.
// Al terminar, el teléfono avisa: Android no deja que una app se abra sola.
const fs = require('fs');
const path = require('path');
const {
	withAndroidManifest,
	withDangerousMod,
	withMainApplication,
} = require('expo/config-plugins');

const PERMISOS = [
	'android.permission.REQUEST_INSTALL_PACKAGES',
	'android.permission.UPDATE_PACKAGES_WITHOUT_USER_ACTION',
];
const AUTORIDAD_SUFIJO = '.actualizador.fileprovider';
const RECURSO_RUTAS = '@xml/actualizador_rutas';

const XML_RUTAS = `<?xml version="1.0" encoding="utf-8"?>
<paths>
  <cache-path name="actualizaciones" path="actualizaciones/" />
</paths>
`;

const codigoModulo = (paquete) => `package ${paquete}

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean

class ActualizadorModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  private val descargando = AtomicBoolean(false)

  // Huella SHA-256 del certificado de la llave oficial (miupc.jks). El SHA-256 del archivo solo
  // prueba que la descarga coincide con lo publicado; esto exige además que el APK esté firmado
  // con nuestra llave, aun en una instalación nueva o si alguien subiera otro APK al repositorio.
  private val FIRMA_OFICIAL = "036265f364d09f95852133f9cafe75aed11d08017c77844a7b9bba75aa293d59"

  override fun getName(): String = "ActualizadorApk"

  @ReactMethod
  fun addListener(eventName: String) {
    // Requerido por NativeEventEmitter en React Native.
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Requerido por NativeEventEmitter en React Native.
  }

  @ReactMethod
  fun versionInstalada(promise: Promise) {
    try {
      val info = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.PackageInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        ctx.packageManager.getPackageInfo(ctx.packageName, 0)
      }
      val codigo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        info.longVersionCode
      } else {
        @Suppress("DEPRECATION")
        info.versionCode.toLong()
      }
      val mapa = Arguments.createMap().apply {
        putString("version", info.versionName ?: "0.0.0")
        putDouble("versionCode", codigo.toDouble())
      }
      promise.resolve(mapa)
    } catch (e: Exception) {
      promise.reject("VERSION_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun puedeInstalar(promise: Promise) {
    try {
      val permitido = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        ctx.packageManager.canRequestPackageInstalls()
      } else {
        true
      }
      promise.resolve(permitido)
    } catch (e: Exception) {
      promise.reject("PERMISO_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun abrirPermisoInstalar(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val intent = Intent(
          Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
          Uri.parse("package:\${ctx.packageName}")
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        ctx.startActivity(intent)
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("AJUSTES_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun limpiarCache(promise: Promise) {
    try {
      val dir = File(ctx.cacheDir, "actualizaciones")
      if (dir.exists()) {
        dir.listFiles()?.forEach { it.delete() }
      }
      AvisoInstalada.quitar(ctx)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("LIMPIEZA_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun descargar(urlApk: String, sha256Esperado: String, promise: Promise) {
    val esperado = sha256Esperado.trim().lowercase()
    if (!esperado.matches(Regex("^[0-9a-f]{64}$"))) {
      promise.reject("SHA256_INVALIDO", "La huella SHA-256 esperada no es válida.")
      return
    }
    if (!esUrlGitHubSegura(urlApk)) {
      promise.reject("URL_NO_PERMITIDA", "La dirección de descarga no corresponde a GitHub Releases.")
      return
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.packageManager.canRequestPackageInstalls()) {
      promise.reject("SIN_PERMISO", "Activa el permiso para instalar aplicaciones desconocidas.")
      return
    }
    if (!descargando.compareAndSet(false, true)) {
      promise.reject("EN_CURSO", "Ya hay una descarga en progreso.")
      return
    }

    Thread {
      val dir = File(ctx.cacheDir, "actualizaciones").apply { mkdirs() }
      val temporal = File(dir, "actualizacion.tmp")
      val destino = File(dir, APK_LISTO)
      try {
        dir.listFiles()?.forEach { it.delete() }
        val calculado = descargarConHash(urlApk, temporal)
        val ok = MessageDigest.isEqual(
          calculado.toByteArray(Charsets.US_ASCII),
          esperado.toByteArray(Charsets.US_ASCII)
        )
        if (!ok) {
          temporal.delete()
          promise.reject("SHA256_NO_COINCIDE", "El archivo descargado no coincide con la firma SHA-256.")
          return@Thread
        }
        if (!temporal.renameTo(destino)) {
          temporal.copyTo(destino, overwrite = true)
          temporal.delete()
        }

        val firmas = firmaDelApk(destino.absolutePath)
        if (firmas.size != 1 || !firmas.contains(FIRMA_OFICIAL)) {
          destino.delete()
          promise.reject("FIRMA_NO_COINCIDE", "La actualización no está firmada con la llave oficial de Mi UPC.")
          return@Thread
        }

        emitirProgreso(100)
        promise.resolve(true)
      } catch (e: Exception) {
        temporal.delete()
        destino.delete()
        promise.reject("DESCARGA_ERROR", e.message ?: "No se pudo descargar la actualización.", e)
      } finally {
        descargando.set(false)
      }
    }.start()
  }

  // Solo existe si la descarga ya comprobó su huella y su firma. Nadie más escribe en esa carpeta.
  @ReactMethod
  fun instalar(promise: Promise) {
    val apk = apkListo(ctx)
    if (!apk.exists()) {
      promise.reject("SIN_ARCHIVO", "La descarga ya no está en el teléfono. Vuelve a descargarla.")
      return
    }
    AvisoInstalada.esperar(ctx, true)
    pendiente?.reject("CANCELADA", "Se pidió instalar de nuevo.")
    pendiente = null
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
      try {
        abrirInstalador(ctx)
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("INSTALAR_ERROR", e.message ?: "No se pudo abrir el instalador.", e)
      }
      return
    }
    pendiente = promise
    // Copiar el APK toma unos segundos: fuera del hilo de la app.
    Thread {
      try {
        val instalador = ctx.packageManager.packageInstaller
        instalador.mySessions.forEach { s ->
          try { instalador.abandonSession(s.sessionId) } catch (_: Exception) {}
        }
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
          setAppPackageName(ctx.packageName)
          setSize(apk.length())
          setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val id = instalador.createSession(params)
        instalador.openSession(id).use { sesion ->
          sesion.openWrite("miupc.apk", 0, apk.length()).use { salida ->
            apk.inputStream().use { it.copyTo(salida, 256 * 1024) }
            sesion.fsync(salida)
          }
          // Android escribe el resultado en este intent: por eso puede cambiar. Va dirigido solo a nuestro receptor.
          val respuesta = PendingIntent.getBroadcast(
            ctx,
            id,
            Intent(ctx, ResultadoInstalacion::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
          )
          sesion.commit(respuesta.intentSender)
        }
      } catch (e: Exception) {
        terminar { it.reject("INSTALAR_ERROR", e.message ?: "No se pudo instalar la actualización.", e) }
      }
    }.start()
  }

  companion object {
    private const val APK_LISTO = "actualizacion.apk"
    // El teléfono responde por el receptor, que Android crea aparte de este módulo.
    @Volatile private var pendiente: Promise? = null

    fun apkListo(c: Context) = File(File(c.cacheDir, "actualizaciones"), APK_LISTO)

    @Synchronized
    fun terminar(como: (Promise) -> Unit) {
      pendiente?.let(como)
      pendiente = null
    }

    fun abrirInstalador(c: Context) {
      val uri = FileProvider.getUriForFile(c, "\${c.packageName}${AUTORIDAD_SUFIJO}", apkListo(c))
      c.startActivity(Intent(Intent.ACTION_VIEW).apply {
        setDataAndType(uri, "application/vnd.android.package-archive")
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      })
    }
  }

  // Huellas SHA-256 de los certificados que firman el APK descargado, sin instalarlo.
  private fun firmaDelApk(ruta: String): Set<String> {
    val pm = ctx.packageManager
    val certs: Array<android.content.pm.Signature> = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      val info = pm.getPackageArchiveInfo(ruta, PackageManager.GET_SIGNING_CERTIFICATES)
      val firmante = info?.signingInfo ?: return emptySet()
      if (firmante.hasMultipleSigners()) firmante.apkContentsSigners else firmante.apkContentsSigners
    } else {
      @Suppress("DEPRECATION")
      val info = pm.getPackageArchiveInfo(ruta, PackageManager.GET_SIGNATURES)
      @Suppress("DEPRECATION")
      info?.signatures ?: return emptySet()
    }
    return certs.map { c ->
      MessageDigest.getInstance("SHA-256").digest(c.toByteArray()).joinToString("") { "%02x".format(it) }
    }.toSet()
  }

  private fun esUrlGitHubSegura(raw: String): Boolean {
    return try {
      val u = URL(raw)
      if (!u.protocol.equals("https", ignoreCase = true)) return false
      val host = u.host.lowercase()
      host == "github.com" ||
        host == "objects.githubusercontent.com" ||
        host == "release-assets.githubusercontent.com" ||
        host == "github-releases.githubusercontent.com"
    } catch (_: Exception) {
      false
    }
  }

  private fun descargarConHash(urlInicial: String, archivo: File): String {
    var actual = urlInicial
    var conn: HttpURLConnection? = null
    for (salto in 0 until 6) {
      if (!esUrlGitHubSegura(actual)) {
        throw IllegalArgumentException("Redirección fuera de GitHub Releases.")
      }
      val c = (URL(actual).openConnection() as HttpURLConnection).apply {
        instanceFollowRedirects = false
        connectTimeout = 25_000
        readTimeout = 45_000
        setRequestProperty("User-Agent", "MiUPC-Android")
      }
      val codigo = c.responseCode
      if (codigo in 301..308 && codigo != 304) {
        val destino = c.getHeaderField("Location")
        c.disconnect()
        if (destino.isNullOrBlank()) throw IllegalStateException("Redirección sin destino.")
        actual = URL(URL(actual), destino).toString()
        continue
      }
      if (codigo != HttpURLConnection.HTTP_OK) {
        c.disconnect()
        throw IllegalStateException("GitHub respondió con código $codigo.")
      }
      conn = c
      break
    }

    val activa = conn ?: throw IllegalStateException("Demasiadas redirecciones al descargar el APK.")
    try {
      val total = activa.contentLengthLong
      val digest = MessageDigest.getInstance("SHA-256")
      val buffer = ByteArray(64 * 1024)
      var leidos = 0L
      var ultimoPct = -1

      activa.inputStream.use { entrada ->
        FileOutputStream(archivo).use { salida ->
          while (true) {
            val n = entrada.read(buffer)
            if (n <= 0) break
            salida.write(buffer, 0, n)
            digest.update(buffer, 0, n)
            leidos += n
            if (total > 0) {
              val pct = ((leidos * 100L) / total).toInt().coerceIn(0, 99)
              if (pct > ultimoPct) {
                ultimoPct = pct
                emitirProgreso(pct)
              }
            }
          }
          salida.flush()
        }
      }
      return digest.digest().joinToString("") { "%02x".format(it) }
    } finally {
      activa.disconnect()
    }
  }

  private fun emitirProgreso(porcentaje: Int) {
    if (!ctx.hasActiveReactInstance()) return
    try {
      ctx
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit("actualizacionProgreso", porcentaje)
    } catch (_: Exception) {
    }
  }
}
`;

const codigoReceptores = (paquete) => `package ${paquete}

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.IntentCompat

// Lo que responde Android mientras instala. Si sale bien no llega nada: la app ya se cerró.
class ResultadoInstalacion : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) {
    when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
      PackageInstaller.STATUS_PENDING_USER_ACTION -> try {
        val pregunta = IntentCompat.getParcelableExtra(i, Intent.EXTRA_INTENT, Intent::class.java)
        c.startActivity(pregunta!!.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      } catch (e: Exception) {
        conInstalador(c)
      }
      PackageInstaller.STATUS_SUCCESS -> ActualizadorModule.terminar { it.resolve(true) }
      PackageInstaller.STATUS_FAILURE_ABORTED -> {
        AvisoInstalada.esperar(c, false)
        ActualizadorModule.terminar { it.reject("CANCELADA", "Se canceló la instalación.") }
      }
      PackageInstaller.STATUS_FAILURE_STORAGE -> ActualizadorModule.terminar {
        it.reject("SIN_ESPACIO", "No hay espacio suficiente en el teléfono.")
      }
      else -> conInstalador(c)
    }
  }

  // Algunas marcas cambian el instalador: queda el camino de siempre.
  private fun conInstalador(c: Context) = ActualizadorModule.terminar {
    try {
      ActualizadorModule.abrirInstalador(c)
      it.resolve(true)
    } catch (e: Exception) {
      it.reject("INSTALAR_ERROR", e.message ?: "No se pudo instalar la actualización.", e)
    }
  }
}

// Corre en la versión nueva, apenas queda instalada.
class VersionInstalada : BroadcastReceiver() {
  override fun onReceive(c: Context, i: Intent) {
    if (i.action == Intent.ACTION_MY_PACKAGE_REPLACED) AvisoInstalada.mostrar(c)
  }
}

object AvisoInstalada {
  private const val CANAL = "version"
  private const val ID = 122
  private fun datos(c: Context) = c.getSharedPreferences("actualizador", Context.MODE_PRIVATE)
  private fun avisos(c: Context) = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  // Solo se avisa de lo que se instaló desde la app, no de un APK puesto a mano.
  fun esperar(c: Context, si: Boolean) {
    datos(c).edit().putBoolean("pedida", si).commit()
  }

  fun quitar(c: Context) = avisos(c).cancel(ID)

  fun mostrar(c: Context) {
    if (!datos(c).getBoolean("pedida", false)) return
    esperar(c, false)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) avisos(c).createNotificationChannel(
        NotificationChannel(CANAL, "Versiones nuevas", NotificationManager.IMPORTANCE_DEFAULT)
      )
      val version = c.packageManager.getPackageInfo(c.packageName, 0).versionName
      val abrir = PendingIntent.getActivity(
        c,
        ID,
        c.packageManager.getLaunchIntentForPackage(c.packageName),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      avisos(c).notify(ID, NotificationCompat.Builder(c, CANAL)
        .setSmallIcon(R.drawable.notification_icon)
        .setColor(0xFFE50A17.toInt())
        .setContentTitle("La $version ya está instalada")
        .setContentText("Toca para abrirla y ver lo nuevo.")
        .setContentIntent(abrir)
        .setAutoCancel(true)
        .build())
    } catch (_: Exception) {
      // Sin permiso para avisar: la app igual quedó actualizada.
    }
  }
}
`;

const codigoPaquete = (paquete) => `package ${paquete}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class ActualizadorPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(ActualizadorModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

module.exports = (config) => {
	const paquete = config.android?.package;
	if (!paquete) throw new Error('plugins/actualizador.js: falta android.package en app.json.');

	config = withAndroidManifest(config, (c) => {
		const manifest = c.modResults.manifest;
		manifest['uses-permission'] = manifest['uses-permission'] || [];
		for (const permiso of PERMISOS)
			if (!manifest['uses-permission'].some((p) => p.$?.['android:name'] === permiso))
				manifest['uses-permission'].push({ $: { 'android:name': permiso } });

		const app = manifest.application?.[0];
		if (!app)
			throw new Error(
				'plugins/actualizador.js: no se encontró <application> en AndroidManifest.xml.'
			);
		app.receiver = (app.receiver || []).filter(
			(r) => !['.ResultadoInstalacion', '.VersionInstalada'].includes(r.$?.['android:name'])
		);
		app.receiver.push(
			{ $: { 'android:name': '.ResultadoInstalacion', 'android:exported': 'false' } },
			{
				$: { 'android:name': '.VersionInstalada', 'android:exported': 'false' },
				'intent-filter': [
					{
						action: [
							{ $: { 'android:name': 'android.intent.action.MY_PACKAGE_REPLACED' } },
						],
					},
				],
			}
		);
		app.provider = app.provider || [];
		const autoridad = `\${applicationId}${AUTORIDAD_SUFIJO}`;
		const yaProvider = app.provider.some((p) => p.$?.['android:authorities'] === autoridad);
		if (!yaProvider) {
			app.provider.push({
				$: {
					'android:name': 'androidx.core.content.FileProvider',
					'android:authorities': autoridad,
					'android:exported': 'false',
					'android:grantUriPermissions': 'true',
				},
				'meta-data': [
					{
						$: {
							'android:name': 'android.support.FILE_PROVIDER_PATHS',
							'android:resource': RECURSO_RUTAS,
						},
					},
				],
			});
		}
		return c;
	});

	config = withDangerousMod(config, [
		'android',
		(c) => {
			const main = path.join(c.modRequest.platformProjectRoot, 'app', 'src', 'main');
			const dirXml = path.join(main, 'res', 'xml');
			fs.mkdirSync(dirXml, { recursive: true });
			fs.writeFileSync(path.join(dirXml, 'actualizador_rutas.xml'), XML_RUTAS, 'utf8');

			const dirJava = path.join(main, 'java', ...paquete.split('.'));
			fs.mkdirSync(dirJava, { recursive: true });
			fs.writeFileSync(
				path.join(dirJava, 'ActualizadorModule.kt'),
				codigoModulo(paquete),
				'utf8'
			);
			fs.writeFileSync(
				path.join(dirJava, 'ActualizadorReceptores.kt'),
				codigoReceptores(paquete),
				'utf8'
			);
			fs.writeFileSync(
				path.join(dirJava, 'ActualizadorPackage.kt'),
				codigoPaquete(paquete),
				'utf8'
			);
			return c;
		},
	]);

	config = withMainApplication(config, (c) => {
		let src = c.modResults.contents;
		if (!src.includes('ActualizadorPackage()')) {
			const patron = /PackageList\(this\)\.packages\.apply\s*\{/;
			if (!patron.test(src)) {
				throw new Error(
					'plugins/actualizador.js: cambió la plantilla de MainApplication.kt; revisa el registro de paquetes.'
				);
			}
			src = src.replace(patron, (m) => `${m}\n          add(ActualizadorPackage())`);
		}
		c.modResults.contents = src;
		return c;
	});

	return config;
};
