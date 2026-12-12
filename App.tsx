import { PublicSans_400Regular } from '@expo-google-fonts/public-sans/400Regular';
import { PublicSans_700Bold } from '@expo-google-fonts/public-sans/700Bold';
import { SairaExtraCondensed_600SemiBold } from '@expo-google-fonts/saira-extra-condensed/600SemiBold';
import { useFonts } from 'expo-font';
import Storage from 'expo-sqlite/kv-store';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Acceso } from './src/Acceso';
import { C, e, F } from './src/estilo';
import { Horario } from './src/Horario';
import {
  aAlumno, cuando, ErrorSesion, estadoTiu, leerHistorial, leerHorario, leerPerfil,
  type Acceso as Sesion, type Alumno, type Horario as DatosHorario, type Programa,
} from './src/miupc';
import { Notas } from './src/Notas';
import { Tiu } from './src/Tiu';

type Datos = { alumno: Alumno; comprobado: number; horario?: DatosHorario; historial?: Programa[] };
type Seccion = 'Horario' | 'Notas' | 'TIU';
const CLAVE = 'datos-v1';

function guardados(): Datos | null {
  try {
    return JSON.parse(Storage.getItemSync(CLAVE) ?? 'null');
  } catch {
    return null;
  }
}

export default function App() {
  const [datos, setDatos] = useState(guardados);
  const [acceso, setAcceso] = useState<'silencioso' | 'visible' | null>(datos ? 'silencioso' : null);
  const [seccion, setSeccion] = useState<Seccion>('Horario');
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; entrar?: boolean } | null>(null);
  const [fuentes, errorFuentes] = useFonts([
    { fontFamily: F.texto, fontDefinitions: [{ path: PublicSans_400Regular, weight: 400, style: 'normal' }, { path: PublicSans_700Bold, weight: 700, style: 'normal' }] },
    { fontFamily: F.titular, fontDefinitions: [{ path: SairaExtraCondensed_600SemiBold, weight: 400, style: 'normal' }] },
  ]);
  const sesion = useRef<Sesion | null>(null);

  const guardar = (d: Datos) => {
    Storage.setItemSync(CLAVE, JSON.stringify(d));
    setDatos(d);
  };

  async function actualizar(s: Sesion, recienAbierta: boolean) {
    setCargando(true);
    setAviso(null);
    try {
      const perfil = await leerPerfil(s);
      if (sesion.current !== s) return; // Cerró sesión mientras cargaba.
      const alumno = aAlumno(perfil);
      const anterior = guardados();
      const previo = anterior?.alumno.codUsuario === alumno.codUsuario ? anterior : null;
      const base: Datos = { ...previo, alumno, comprobado: Date.now() };
      guardar(base);
      // Cada sección es independiente: si una falla, se conserva lo último guardado de ella.
      const [h, n] = await Promise.allSettled([leerHorario(s, perfil), leerHistorial(s, perfil)]);
      if (sesion.current !== s) return;
      guardar({ ...base, ...(h.status === 'fulfilled' && { horario: h.value }), ...(n.status === 'fulfilled' && { historial: n.value }) });
      const fallas = [h.status === 'rejected' && 'el horario', n.status === 'rejected' && 'las notas'].filter(Boolean);
      if (fallas.length) setAviso({ texto: `No se pudo actualizar ${fallas.join(' ni ')}.` });
    } catch (x) {
      if (x instanceof ErrorSesion && !recienAbierta) {
        sesion.current = null;
        setAcceso('silencioso');
      } else setAviso({ texto: (x as Error).message, entrar: x instanceof ErrorSesion });
    } finally {
      setCargando(false);
    }
  }

  function refrescar() {
    if (cargando || acceso) return;
    const s = sesion.current;
    if (s && s.vence > Date.now() + 60_000) actualizar(s, false);
    else setAcceso('silencioso');
  }

  // Al volver a la app, actualiza si los datos tienen más de 15 minutos.
  const alVolver = useRef(() => {});
  alVolver.current = () => {
    if (datos && Date.now() - datos.comprobado > 15 * 60_000) refrescar();
  };
  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => estado === 'active' && alVolver.current());
    return () => sub.remove();
  }, []);

  const salir = () => Alert.alert('¿Cerrar sesión?', 'Se borrarán tus datos de este teléfono.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Cerrar sesión', style: 'destructive', onPress: () => {
      sesion.current = null;
      Storage.removeItemSync(CLAVE);
      if (datos) Storage.removeItemSync(`foto:${datos.alumno.codUsuario}`);
      setAcceso(null);
      setAviso(null);
      setDatos(null);
    } },
  ]);

  const panelAcceso = acceso && (
    <Acceso
      key={acceso} silencioso={acceso === 'silencioso'} codigo={datos?.alumno.codUsuario}
      onListo={(s) => { sesion.current = s; setAcceso(null); actualizar(s, true); }}
      onError={(motivo, mensaje) => { setAcceso(null); setAviso({ texto: mensaje, entrar: motivo === 'sesion' }); }}
    />
  );

  if (!fuentes && !errorFuentes) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={s.pantalla}>
        {acceso === 'visible' ? (
          <View style={s.todo}>
            <Pressable onPress={() => setAcceso(null)} style={s.cancelar} accessibilityRole="button"><Text style={s.enlace}>Cancelar</Text></Pressable>
            {panelAcceso}
          </View>
        ) : !datos ? (
          <View style={s.entrada}>
            <Text style={s.grande}>Tu UPC</Text>
            <Text style={[e.texto, s.centro]}>Entra con tu cuenta de estudiante. La contraseña se escribe en la página de Microsoft y la app no la guarda.</Text>
            {aviso && <Text style={[e.texto, s.centro, s.error]}>{aviso.texto}</Text>}
            <Pressable style={e.boton} disabled={cargando} onPress={() => { setAviso(null); setAcceso('visible'); }} accessibilityRole="button">
              <Text style={e.botonTexto}>{cargando ? 'Cargando tus datos…' : 'Iniciar sesión'}</Text>
            </Pressable>
            {/* shortcut: en Android `incognito` borra las cookies de Microsoft al montarse; en iPhone habrá que borrarlas de otra forma. */}
            <View style={s.oculto}><WebView incognito source={{ html: '' }} /></View>
          </View>
        ) : (
          <>
            {seccion !== 'TIU' && <View style={[e.fila, s.barra]}>
              <View style={s.todo}>
                <Text style={e.titulo}>{seccion}</Text>
                <Text style={e.suave}>{cargando || acceso ? 'Actualizando…' : `Actualizado ${cuando(datos.comprobado)}`}</Text>
              </View>
              <Pressable onPress={refrescar} hitSlop={12} accessibilityRole="button"><Text style={s.enlace}>Actualizar</Text></Pressable>
              <Pressable onPress={salir} hitSlop={12} accessibilityRole="button"><Text style={e.suave}>Salir</Text></Pressable>
            </View>}
            {/* Sin internet el TIU se muestra limpio mientras siga vigente. */}
            {aviso && (seccion !== 'TIU' || estadoTiu(datos.alumno.estado, datos.comprobado) !== 'vigente') && (
              <View style={[e.fila, s.aviso]}>
                <Text style={[e.texto, s.todo]}>{aviso.texto}</Text>
                {aviso.entrar && <Pressable onPress={() => setAcceso('visible')} hitSlop={12} accessibilityRole="button"><Text style={s.enlace}>Entrar</Text></Pressable>}
              </View>
            )}
            <View style={s.todo}>
              {seccion === 'Horario' && <Horario datos={datos.horario} />}
              {seccion === 'Notas' && <Notas key={datos.historial ? 1 : 0} programas={datos.historial} />}
              {seccion === 'TIU' && (
                <Tiu alumno={datos.alumno} comprobado={datos.comprobado} actualizando={cargando || !!acceso} onActualizar={refrescar} onVolver={() => setSeccion('Horario')} />
              )}
            </View>
            {seccion !== 'TIU' && <View style={s.pestanas} accessibilityRole="tablist">
              {(['Horario', 'Notas', 'TIU'] as const).map((x) => (
                <Pressable key={x} onPress={() => setSeccion(x)} style={s.pestana} accessibilityRole="tab" accessibilityState={{ selected: x === seccion }}>
                  <Text style={[s.pestanaTexto, x === seccion && s.pestanaActiva]}>{x}</Text>
                </Pressable>
              ))}
            </View>}
            <View style={s.oculto} pointerEvents="none">{panelAcceso}</View>
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: C.fondo },
  todo: { flex: 1 },
  entrada: { flex: 1, justifyContent: 'center', padding: 28, gap: 20 },
  grande: { fontFamily: F.texto, fontSize: 34, fontWeight: '700', color: C.texto, textAlign: 'center' },
  centro: { textAlign: 'center' },
  error: { color: C.rojo },
  cancelar: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' },
  enlace: { fontFamily: F.texto, color: C.rojo, fontSize: 15, fontWeight: '600' },
  barra: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.tarjeta, gap: 20 },
  aviso: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#FFF3D6' },
  pestanas: { flexDirection: 'row', backgroundColor: C.tarjeta, borderTopWidth: 1, borderColor: C.linea },
  pestana: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  pestanaTexto: { fontFamily: F.texto, fontSize: 15, color: C.suave },
  pestanaActiva: { color: C.rojo, fontWeight: '700' },
  oculto: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
