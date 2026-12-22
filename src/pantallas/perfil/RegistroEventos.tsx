import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Lista, Vacio } from '../../diseno/piezas';
import { T } from '../../diseno/Texto';
import { leerRegistro, limpiarRegistro, textoRegistro } from '../../telefono/registro';

/** Lo que hizo la app por dentro, para enviarlo con un reporte. No guarda datos personales. */
export function RegistroEventos({ onVolver }: { onVolver: () => void }) {
	const [eventos, setEventos] = useState(leerRegistro);
	const [copiado, setCopiado] = useState(false);
	return (
		<Subpantalla titulo="Registro de eventos" onVolver={onVolver}>
			{eventos.length ? (
				<>
					<View style={s.botones}>
						<View style={s.todo}>
							<Boton
								chico
								tipo="fuerte"
								icono={copiado ? 'check-circle' : 'copy'}
								texto={copiado ? 'Copiado' : 'Copiar'}
								onPress={() =>
									void Clipboard.setStringAsync(textoRegistro()).then(() =>
										setCopiado(true)
									)
								}
							/>
						</View>
						<View style={s.todo}>
							<Boton
								chico
								tipo="suave"
								texto="Limpiar"
								onPress={() => {
									limpiarRegistro();
									setEventos([]);
								}}
							/>
						</View>
					</View>
					<Lista>
						{eventos.map(({ hora, modulo, mensaje }, i) => (
							<View key={i} style={s.evento}>
								<T l="chico" c="suave">
									{hora}, {modulo}
								</T>
								<T l="detalle" selectable>
									{mensaje}
								</T>
							</View>
						))}
					</Lista>
				</>
			) : (
				<Vacio>Todavía no hay eventos registrados.</Vacio>
			)}
		</Subpantalla>
	);
}

const s = StyleSheet.create({
	todo: { flex: 1 },
	botones: { flexDirection: 'row', gap: 10 },
	evento: { paddingVertical: 11, gap: 2 },
});
