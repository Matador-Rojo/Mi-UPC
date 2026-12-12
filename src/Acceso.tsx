import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import { base64Url, canjearCodigo, ErrorSesion, leerRetorno, REDIRECCION, urlAcceso, type Acceso as Sesion } from './miupc';

type Props = {
  /** Silencioso: renueva con la sesión de Microsoft ya abierta, sin mostrar nada. */
  silencioso: boolean;
  codigo?: string;
  onListo: (s: Sesion) => void;
  onError: (motivo: 'sesion' | 'red', mensaje: string) => void;
};

/** La contraseña se escribe en la página de Microsoft; la app solo lee la dirección de retorno. */
export function Acceso({ silencioso, codigo, onListo, onError }: Props) {
  const [url, setUrl] = useState<string>();
  const terminado = useRef(false);
  const pkce = useRef({ verificador: '', estado: '', nonce: '' });

  const fallar = (motivo: 'sesion' | 'red', mensaje: string) => {
    if (terminado.current) return;
    terminado.current = true;
    onError(motivo, mensaje);
  };

  useEffect(() => {
    let vivo = true;
    (async () => {
      const verificador = base64Url(btoa(String.fromCharCode(...Crypto.getRandomBytes(32))));
      const reto = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verificador, { encoding: Crypto.CryptoEncoding.BASE64 });
      if (!vivo) return;
      pkce.current = { verificador, estado: Crypto.randomUUID(), nonce: Crypto.randomUUID() };
      setUrl(urlAcceso({ reto: base64Url(reto), estado: pkce.current.estado, nonce: pkce.current.nonce, silencioso, codigo }));
    })().catch(() => fallar('red', 'No se pudo preparar el inicio de sesión.'));
    const reloj = silencioso ? setTimeout(() => fallar('red', 'No hay conexión con Microsoft.'), 30_000) : undefined;
    return () => {
      vivo = false;
      clearTimeout(reloj);
    };
  }, []);

  /** Devuelve true si la página puede seguir cargando. */
  const revisar = (destino: string) => {
    if (!destino.startsWith(REDIRECCION)) return /^(https:|about:)/.test(destino);
    if (terminado.current) return false;
    const retorno = leerRetorno(destino, pkce.current.estado);
    if ('error' in retorno) {
      fallar(retorno.error === 'interaccion' ? 'sesion' : 'red', retorno.error === 'interaccion' ? 'Tu sesión UPC venció.' : 'Microsoft no completó el inicio de sesión.');
      return false;
    }
    terminado.current = true;
    canjearCodigo(retorno.code, pkce.current.verificador, pkce.current.nonce).then(onListo, (e) =>
      onError(e instanceof ErrorSesion ? 'sesion' : 'red', e.message));
    return false;
  };

  if (!url) return null;
  return (
    <WebView
      source={{ uri: url }}
      onShouldStartLoadWithRequest={(r) => revisar(r.url)}
      // Android no siempre avisa de las redirecciones en el evento anterior.
      onLoadStart={(e) => revisar(e.nativeEvent.url)}
      onError={() => fallar('red', 'No hay conexión con Microsoft.')}
      startInLoadingState={!silencioso}
    />
  );
}
