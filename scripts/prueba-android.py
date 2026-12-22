import base64
import json
import re
import os
import sqlite3
import struct
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from xml.etree import ElementTree as XML
import zlib


SDK = os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT')
EJECUTABLE = 'adb.exe' if os.name == 'nt' else 'adb'
ADB = str(Path(SDK, 'platform-tools', EJECUTABLE)) if SDK else 'adb'
PAQUETE = 'pe.privado.miupc'



def adb(*args, entrada=None, binario=False):
    salida = subprocess.run([ADB, '-s', SERIE, *args], input=entrada, capture_output=True, check=True)
    return salida.stdout if binario else salida.stdout.decode('utf8').strip()


def verificar():
    nombre, *_ = adb('emu', 'avd', 'name').splitlines()
    if nombre != 'miupc_revision':
        raise SystemExit('Esta prueba solo usa el emulador aislado miupc_revision.')
    if adb('shell', 'settings', 'get', 'global', 'airplane_mode_on') != '1':
        raise SystemExit('Activa el modo avión en el emulador de prueba.')
    adb('shell', 'svc', 'wifi', 'disable')
    adb('shell', 'svc', 'data', 'disable')


def png():
    ancho, alto = 480, 576

    def parte(tipo, datos):
        return struct.pack('>I', len(datos)) + tipo + datos + struct.pack('>I', zlib.crc32(tipo + datos))

    cabecera = struct.pack('>IIBBBBB', ancho, alto, 8, 2, 0, 0, 0)
    pixeles = (b'\0' + b'\xff' * (ancho * 3)) * alto
    return b'\x89PNG\r\n\x1a\n' + parte(b'IHDR', cabecera) + parte(b'IDAT', zlib.compress(pixeles)) + parte(b'IEND', b'')


def instalar():
    apk = Path(APK).resolve(strict=True)
    if apk.name != 'app-debug.apk':
        raise ValueError('Usa el APK de depuración con JavaScript incluido.')
    print(adb('install', '-r', str(apk)))


def preparar():
    arranque = int(adb('shell', 'settings', 'get', 'global', 'boot_count'))
    transcurrido = round(float(adb('shell', 'cat', '/proc/uptime').split()[0]) * 1000)
    ahora = round(time.time() * 1000)
    foto = png()
    alumno = {
        'codUsuario': 'U00000TEST',
        'codAlumno': '00000TEST',
        'idBanner': 'PRUEBA',
        'nombre': 'PRUEBA DEMOSTRACION',
        'nombreEnTiu': 'PRUEBA D***',
        'carrera': 'Carrera de prueba',
        'campus': 'Campus de prueba',
        'ciclo': 'Segundo ciclo',
        'estado': 'Activo',
    }
    curso = {
        'codigo': 'PRUEBA',
        'nombre': 'Curso de prueba',
        'creditos': 4,
        'nota': '15',
        'estado': 'Aprobado',
    }
    periodo = {'periodo': '202620', 'cursos': [curso], 'promedio': 15,
               'acumulado': 15, 'merito': None, 'tercio': None}
    datos = {
        'alumno': alumno,
        'comprobado': ahora,
        'comprobacionTiu': {'arranque': arranque, 'transcurrido': transcurrido, 'horaExterna': None},
        'horario': {'clases': [], 'feriados': {}},
        'historial': [{'nombre': 'Programa de prueba', 'promedio': 15, 'periodos': [periodo]}],
    }
    with tempfile.TemporaryDirectory(prefix='miupc-android-datos-') as temporal:
        origen = Path(temporal, 'ExpoSQLiteStorage')
        db = sqlite3.connect(origen)
        db.execute('CREATE TABLE storage (key TEXT PRIMARY KEY NOT NULL, value TEXT)')
        db.execute('PRAGMA user_version=1')
        db.executemany('INSERT INTO storage VALUES (?, ?)', [
            ('datos-v1', json.dumps(datos)),
            ('foto:U00000TEST', 'data:image/png;base64,' + base64.b64encode(foto).decode()),
            ('modo', 'sistema'),
            ('actualizacion:vista', '1.0.9'),
            ('icono_navidad:preguntado:2026', 'no'),
        ])
        db.commit()
        db.close()
        if adb('shell', 'pm', 'clear', PAQUETE) != 'Success':
            raise RuntimeError('No se pudo restablecer la app de prueba.')
        adb('shell', 'run-as', PAQUETE, 'mkdir', '-p', 'files/SQLite')
        original = origen.read_bytes()
        adb('exec-in', f"run-as {PAQUETE} sh -c 'cat > files/SQLite/ExpoSQLiteStorage'", entrada=original)
        copiada = adb('exec-out', 'run-as', PAQUETE, 'cat', 'files/SQLite/ExpoSQLiteStorage', binario=True)
        assert copiada == original, f'Base de prueba copiada de forma incompleta: {len(copiada)} de {len(original)} bytes'
        imagen = Path(temporal, 'Foto-Prueba.png')
        imagen.write_bytes(foto)
        adb('shell', 'mkdir', '-p', '/sdcard/Pictures')
        adb('push', str(imagen), '/sdcard/Pictures/Foto-Prueba.png')
        adb('shell', 'am', 'broadcast', '-a', 'android.intent.action.MEDIA_SCANNER_SCAN_FILE', '-d', 'file:///sdcard/Pictures/Foto-Prueba.png')
    print('Guardada la base 1.0.9 de prueba y la imagen sintética.')
    print(adb('shell', 'am', 'start', '-n', PAQUETE + '/.MainActivity'))


def nodos():
    estado = adb('shell', 'uiautomator', 'dump', '/data/local/tmp/miupc-ui.xml')
    if 'dumped to' not in estado:
        raise RuntimeError('La interfaz todavía no está disponible.')
    texto = adb('exec-out', 'cat', '/data/local/tmp/miupc-ui.xml')
    return [(n.attrib.get('text'), n.attrib.get('content-desc'), n.attrib.get('bounds')) for n in XML.fromstring(texto).iter('node')]


def abrir(texto):
    fila = next((n for n in nodos() if texto == n[0] or texto == n[1]), None)
    if not fila:
        raise ValueError('No se encontró ' + texto)
    x, y, x2, y2 = map(int, re.findall(r'\d+', fila[2]))
    adb('shell', 'input', 'tap', str((x + x2) // 2), str((y + y2) // 2))


def revisar_base():
    archivos = adb('shell', 'run-as', PAQUETE, 'ls', 'files/SQLite')
    assert 'ExpoSQLiteStorage' not in archivos, 'Quedó una base sin cifrar'
    assert 'MiUPCSeguro-v1' in archivos, 'No se creó la base cifrada'
    disco = adb('exec-out', 'run-as', PAQUETE, 'cat', 'files/SQLite/MiUPCSeguro-v1', binario=True)
    assert disco and not disco.startswith(b'SQLite format 3\0')
    assert b'PRUEBA DEMOSTRACION' not in disco
    print('Archivada la base cifrada. Se retiró la base anterior en el emulador.')



def esperar(texto, timeout=35):
    limite = time.monotonic() + timeout
    while time.monotonic() < limite:
        try:
            if any(texto in (n[0] or '') or texto in (n[1] or '') for n in nodos()):
                return
        except RuntimeError:
            pass
        time.sleep(.3)
    raise AssertionError('No apareció: ' + texto)


def deslizar(abajo):
    pantalla = adb('shell', 'wm', 'size').splitlines()[-1]
    ancho, alto = map(int, re.search(r'(\d+)x(\d+)', pantalla).groups())
    y1, y2 = round(alto * .75), round(alto * .22)
    if not abajo:
        y1, y2 = y2, y1
    x = str(ancho // 2)
    adb('shell', 'input', 'swipe', x, str(y1), x, str(y2), '400')


def comprobar():
    instalar()
    preparar()
    esperar('Hola, Prueba')
    revisar_base()
    abrir('Académico')
    esperar('Historial de notas')
    abrir('Historial de notas')
    esperar('Curso de prueba')
    abrir('Volver')
    esperar('Tu avance')
    abrir('Inicio')
    abrir('Perfil')
    esperar('Carrera de prueba')
    deslizar(True)
    esperar('Foto del TIU')
    abrir('Foto del TIU')
    esperar('Vista previa de la foto')
    for _ in range(3):
        deslizar(True)
    esperar('Quitar mi foto')
    for _ in range(3):
        deslizar(False)
    abrir('Galería')
    esperar('Photo taken on')
    foto = next(n for n in nodos() if 'Photo taken on' in (n[1] or '') or 'Photo taken on' in (n[0] or ''))
    abrir(foto[1] or foto[0])
    for _ in range(2):
        deslizar(False)
    esperar('No se ve una cara de frente')
    print('Android conservó la foto y las notas. El revisor procesó la imagen de prueba sin conexión.')


if __name__ == '__main__':
    if len(sys.argv) != 3 or not re.fullmatch(r'emulator-\d+', sys.argv[1]):
        raise SystemExit('Uso: python scripts/prueba-android.py emulator-5562 android/app/build/outputs/apk/debug/app-debug.apk')
    SERIE, APK = sys.argv[1:]
    verificar()
    comprobar()
