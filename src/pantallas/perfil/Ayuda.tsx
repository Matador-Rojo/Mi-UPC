import { Linking } from 'react-native';
import { avisar } from '../../diseno/Dialogos';
import { Fila, Grupo, Lista } from '../../diseno/piezas';
import { LICENCIAS, RECUPERAR_CLAVE, WHATSAPP_UPC } from '../../upc/enlaces';
import { type Pagina } from '../../web/PaginaWeb';

/** WhatsApp y el teléfono son otras apps: si no están, se muestra el número. */
const abrirFuera = (url: string, numero: string) =>
	void Linking.openURL(url).catch(() =>
		avisar('No se pudo abrir', `Comunícate con la UPC al ${numero}.`)
	);

export function Ayuda({
	version,
	onPagina,
	onRegistro,
}: {
	version: string;
	onPagina: (p: Pagina) => void;
	onRegistro: () => void;
}) {
	return (
		<Grupo titulo="Ayuda">
			<Lista>
				<Fila
					icono="whatsapp-logo"
					tono="verde"
					titulo="Alma por WhatsApp"
					sub="Chat de la UPC"
					onPress={() => abrirFuera(WHATSAPP_UPC.enlace, WHATSAPP_UPC.numero)}
				/>
				<Fila
					icono="phone"
					tono="azul"
					titulo="Central telefónica"
					sub="Llamar a la UPC"
					onPress={() => abrirFuera('tel:016303333', '(01) 630 3333')}
				/>
				<Fila
					icono="lock-key"
					tono="naranja"
					titulo="Cambiar contraseña"
					sub="Se abre dentro de la app"
					onPress={() => onPagina({ ...RECUPERAR_CLAVE, titulo: 'Cambiar contraseña' })}
				/>
				<Fila
					icono="file-text"
					tono="indigo"
					titulo="Reportar un problema"
					sub="Con el registro de eventos"
					onPress={onRegistro}
				/>
				<Fila
					icono="info"
					tono="rosa"
					titulo="Acerca de Mi UPC"
					sub="Versión y licencias"
					onPress={() =>
						avisar(
							`Mi UPC ${version}`,
							'Proyecto hecho por alumnos. No es la app oficial de la UPC.',
							[
								{ text: 'Ver licencias', onPress: () => onPagina(LICENCIAS) },
								{ text: 'Cerrar', style: 'cancel' },
							]
						)
					}
				/>
			</Lista>
		</Grupo>
	);
}
