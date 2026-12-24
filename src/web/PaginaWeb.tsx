import { useRef, useState } from 'react';
import { View } from 'react-native';
import { type WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Escena } from '../diseno/Escena';
import { Encabezado } from '../diseno/Pantalla';
import { hostDe } from '../upc/miupc';
import { guionSesionPortal, sinElegirCuenta } from './sesionPortal';
import { Web } from './Web';

export type Pagina = { titulo: string; url: string };

/** Página externa dentro de la app, con su botón para volver. */
export function PaginaWeb({
	titulo,
	url,
	codUsuario,
	onVolver,
}: Pagina & {
	/** Para entrar al portal con la cuenta de la app. Falta antes de iniciar sesión. */
	codUsuario?: string;
	onVolver: () => void;
}) {
	const web = useRef<WebView<object>>(null);
	const { bottom } = useSafeAreaInsets();
	const [fallo, setFallo] = useState(false);
	const [intento, setIntento] = useState(0);
	// Sin barra de direcciones, una página falsa de Microsoft no se distinguiría de la real.
	const [direccion, setDireccion] = useState(hostDe(url));
	return (
		<View style={{ flex: 1, paddingBottom: bottom }}>
			<Encabezado titulo={titulo} sub={direccion} onVolver={onVolver} />
			{fallo ? (
				<Escena
					dibujo="sin-internet"
					titulo="No se pudo abrir"
					texto="Revisa tu conexión a internet e inténtalo de nuevo."
					boton="Reintentar"
					onBoton={() => {
						setFallo(false);
						setIntento((n) => n + 1);
					}}
				/>
			) : (
				<Web
					key={intento}
					ref={web}
					source={{ uri: url }} // Sin `incognito`: en Android borraría también las cookies del inicio de sesión.
					injectedJavaScriptBeforeContentLoaded={guionSesionPortal(url, codUsuario)}
					setSupportMultipleWindows={false} // Si no, los enlaces que piden otra ventana abren el navegador.
					allowsFullscreenVideo
					downloadingMessage="Guardando en Descargas…"
					lackPermissionToDownloadMessage="Falta el permiso para guardar archivos."
					onShouldStartLoadWithRequest={(r) => {
						const directa = codUsuario && sinElegirCuenta(r.url, codUsuario);
						if (directa)
							web.current?.injectJavaScript(
								`location.href = ${JSON.stringify(directa)}; true;`
							);
						return !directa;
					}}
					onNavigationStateChange={(nav) => setDireccion(hostDe(nav.url))}
					onError={() => setFallo(true)}
					onHttpError={({ nativeEvent }) => {
						if (nativeEvent.statusCode >= 500) setFallo(true);
					}}
				/>
			)}
		</View>
	);
}
