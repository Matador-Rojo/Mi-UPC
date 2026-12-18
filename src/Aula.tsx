import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type WebView } from 'react-native-webview';
import { AULA, ENTRAR_AULA, esArchivoDelAula, esDelAula, esMiAula, PAGINA_LIGERA, type RespuestaAula } from './blackboard';
import { type Alumno } from './miupc';
import { type Archivo } from './visor';
import { Web } from './Web';

type Props = {
  alumno: Alumno;
  /** Corre en la página del aula; ver `enElAula`. */
  guion: string;
  onDatos: (datos: any) => void;
  onError: (mensaje: string) => void;
  /** Con esto la página queda a la vista cuando responde, y avisa qué archivo o enlace tocó el alumno en ella. */
  onAbrir?: (x: Archivo | string) => void;
};

/** Corre un guion con la sesión del aula. Si no hay, entra con la cuenta de Microsoft de la app, sin mostrar nada mientras no haga falta. */
export function Aula({ alumno, guion, onDatos, onError, onAbrir }: Props) {
  const web = useRef<WebView<object>>(null);
  const [entrando, setEntrando] = useState(false);
  const [visible, setVisible] = useState(false);
  const yaEntro = useRef(false);
  const terminado = useRef(false);

  const terminar = (avisar: () => void) => {
    if (terminado.current) return;
    terminado.current = true;
    avisar();
  };
  const sinRed = () => terminar(() => onError('No hay conexión con Blackboard.'));

  useEffect(() => {
    if (visible) return;
    // Si Microsoft recuerda la cuenta, entra solo en unos segundos. Si no, espera al alumno: se le muestra la página.
    const reloj = entrando
      ? setTimeout(() => setVisible(true), 8_000)
      : setTimeout(() => terminar(() => onError('Blackboard tardó demasiado en responder.')), 30_000);
    return () => clearTimeout(reloj);
  }, [entrando, onError, visible]);

  /** Devuelve true si la página puede seguir cargando. */
  const revisar = (url: string) => {
    // Al llegar a /ultra el aula ya dejó su sesión: se vuelve a la página ligera en vez de cargar toda la web.
    if (entrando && url.startsWith(`${AULA}/ultra`)) {
      yaEntro.current = true;
      setEntrando(false);
      setVisible(false);
      return false;
    }
    return /^(https:|about:)/.test(url);
  };

  const recibir = (url: string, data: string) => {
    if (!esDelAula(url)) return;
    let r: RespuestaAula | { archivo: Archivo } | { enlace: string };
    try {
      r = JSON.parse(data);
    } catch {
      return;
    }
    if ('archivo' in r) return esArchivoDelAula(r.archivo.url) ? onAbrir?.(r.archivo) : undefined;
    if ('enlace' in r) return /^https?:\/\//.test(r.enlace) ? onAbrir?.(r.enlace) : undefined;
    if ('estado' in r) {
      if (r.estado === 401 && !yaEntro.current) setEntrando(true);
      else if (r.estado === 0) sinRed();
      else terminar(() => onError(
        r.estado === 401 ? 'Blackboard no aceptó tu sesión. Intenta de nuevo.'
          : r.estado === 403 || r.estado === 404 ? 'Blackboard ya no deja ver este contenido.'
            : 'Blackboard no respondió bien. Intenta más tarde.'));
      return;
    }
    // Quedó abierto con la cuenta de otra persona: se entra de nuevo con la de la app, que reemplaza esa sesión.
    if (!esMiAula(r.yo, alumno)) {
      if (yaEntro.current) terminar(() => onError('Blackboard quedó abierto con otra cuenta. Se cierra sola en unas 3 horas.'));
      else setEntrando(true);
      return;
    }
    const { datos } = r;
    terminar(() => {
      onDatos(datos);
      if (onAbrir) setVisible(true);
    });
  };

  return (
    <View style={visible ? StyleSheet.absoluteFill : s.oculto} pointerEvents={visible ? 'auto' : 'none'}>
      <Web
        ref={web}
        source={{ uri: entrando ? ENTRAR_AULA : PAGINA_LIGERA }} // Sin `incognito`: en Android borraría las cookies de toda la app.
        setSupportMultipleWindows={false}
        allowsFullscreenVideo allowsInlineMediaPlayback
        downloadingMessage="Guardando en Descargas…" lackPermissionToDownloadMessage="Falta el permiso para guardar archivos."
        onShouldStartLoadWithRequest={(r) => revisar(r.url)}
        // Android no siempre avisa de las redirecciones en el evento anterior.
        onLoadStart={(e) => revisar(e.nativeEvent.url)}
        onLoadEnd={(e) => {
          if (!entrando && !terminado.current && e.nativeEvent.url === PAGINA_LIGERA) web.current?.injectJavaScript(guion);
        }}
        onMessage={(e) => recibir(e.nativeEvent.url, e.nativeEvent.data)}
        onError={sinRed}
        onReinicio={() => {
          if (!terminado.current) return;
          // Ya estaba a la vista: se dibuja otra vez.
          terminado.current = false;
          setVisible(false);
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  oculto: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
