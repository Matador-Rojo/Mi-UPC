import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Escena } from '../diseno/Escena';
import { Encabezado } from '../diseno/Pantalla';
import { hostDe } from '../upc/miupc';
import { Web } from './Web';

export type Pagina = { titulo: string; url: string };

/** Página externa dentro de la app, con su botón para volver. */
export function PaginaWeb({ titulo, url, onVolver }: Pagina & { onVolver: () => void }) {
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
					source={{ uri: url }} // Sin `incognito`: en Android borraría también las cookies del inicio de sesión.
					setSupportMultipleWindows={false} // Si no, los enlaces que piden otra ventana abren el navegador.
					allowsFullscreenVideo
					downloadingMessage="Guardando en Descargas…"
					lackPermissionToDownloadMessage="Falta el permiso para guardar archivos."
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
