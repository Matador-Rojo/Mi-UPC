import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { avisar } from '../../diseno/Dialogos';
import { Icono } from '../../diseno/Icono';
import { Subpantalla } from '../../diseno/Pantalla';
import { Grupo } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { ICONOS, nombreIcono, type IdIcono } from '../../telefono/iconos';
import {
	aplicarIconoApp,
	sincronizarIconoActual,
	soportaCambioIcono,
} from '../../telefono/iconosNativo';

const VISTAS: Record<IdIcono, ImageSourcePropType> = {
	claro: require('../../../assets/iconos/claro.png'),
	rojo: require('../../../assets/iconos/rojo.png'),
	oscuro: require('../../../assets/iconos/oscuro.png'),
	negro: require('../../../assets/iconos/negro.png'),
	navidad_claro: require('../../../assets/iconos/navidad-claro.png'),
	navidad_rojo: require('../../../assets/iconos/navidad-rojo.png'),
	navidad_oscuro: require('../../../assets/iconos/navidad-oscuro.png'),
	navidad_negro: require('../../../assets/iconos/navidad-negro.png'),
};
const esNavideno = (id: IdIcono) => id.startsWith('navidad_');

/** El ícono con que la app aparece en el teléfono. */
export function IconoApp({
	actual,
	onCambiar,
	onVolver,
}: {
	actual: IdIcono;
	onCambiar: (id: IdIcono) => void;
	onVolver: () => void;
}) {
	const [cambiando, setCambiando] = useState(false);
	useEffect(() => {
		let vivo = true;
		void sincronizarIconoActual().then((id) => vivo && onCambiar(id));
		return () => {
			vivo = false;
		};
	}, [onCambiar]);

	const aplicar = async (id: IdIcono) => {
		setCambiando(true);
		try {
			onCambiar(await aplicarIconoApp(id));
		} catch (x) {
			avisar('No se pudo cambiar el ícono', (x as Error).message || 'Intenta nuevamente.');
		} finally {
			setCambiando(false);
		}
	};
	const elegir = (id: IdIcono) => {
		if (id === actual) return;
		if (!soportaCambioIcono())
			return avisar(
				'Disponible en la app instalada',
				'El ícono se cambia en Mi UPC para Android.'
			);
		// Android cierra la app al cambiar el ícono: el aviso va antes, para que se alcance a leer.
		avisar(
			`Ícono ${nombreIcono(id)}`,
			'Al aceptar, la app se cerrará para cambiarlo. Android puede tardar unos segundos en mostrarlo en tu pantalla de inicio.',
			[
				{ text: 'Cancelar', style: 'cancel' },
				{ text: 'Aceptar', onPress: () => void aplicar(id) },
			]
		);
	};
	const iconos = (navidad: boolean) => (
		<Cuadricula
			iconos={ICONOS.filter(({ id }) => esNavideno(id) === navidad)}
			actual={actual}
			apagados={cambiando}
			onElegir={elegir}
		/>
	);
	return (
		<Subpantalla titulo="Ícono de la app" onVolver={onVolver}>
			<Grupo titulo="Todo el año">{iconos(false)}</Grupo>
			<Grupo titulo="Navideños">{iconos(true)}</Grupo>
		</Subpantalla>
	);
}

function Cuadricula({
	iconos,
	actual,
	apagados,
	onElegir,
}: {
	iconos: readonly { id: IdIcono; nombre: string }[];
	actual: IdIcono;
	apagados: boolean;
	onElegir: (id: IdIcono) => void;
}) {
	const { modo, s } = useEstilos(estilos);
	const [borde, check] =
		modo === 'claro' || modo === 'oscuro' ? ['#E50A17', '#E50A17'] : ['#FFFFFF', '#FFFFFF'];
	return (
		<View style={s.cuadricula} accessibilityRole="radiogroup">
			{iconos.map(({ id, nombre }) => {
				const elegido = id === actual;
				return (
					<Pressable
						key={id}
						onPress={() => onElegir(id)}
						disabled={apagados}
						style={({ pressed }) => [
							s.icono,
							elegido && { borderColor: borde },
							(pressed || apagados) && s.presionado,
						]}
						accessibilityRole="radio"
						accessibilityLabel={nombre}
						accessibilityState={{ checked: elegido }}
					>
						<Image
							source={VISTAS[id]}
							style={s.vista}
							accessibilityIgnoresInvertColors
						/>
						<T l="cuerpoFuerte" maxFontSizeMultiplier={1.3} style={s.nombre}>
							{nombre.replace(' navideño', '')}
						</T>
						{elegido && (
							<View style={s.check}>
								<Icono n="check-circle" tam={26} relleno color={check} />
							</View>
						)}
					</Pressable>
				);
			})}
		</View>
	);
}

const estilos = enModos((C, modo) =>
	StyleSheet.create({
		presionado: { opacity: 0.65 },
		cuadricula: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
		icono: {
			flexBasis: '45%',
			flexGrow: 1,
			alignItems: 'center',
			gap: 10,
			paddingTop: 18,
			paddingBottom: 14,
			borderRadius: 28,
			borderWidth: 2.5,
			borderColor: modo === 'negro' ? C.linea : 'transparent',
			backgroundColor: C.tarjeta,
		},
		vista: { width: 86, height: 86, borderRadius: 24 },
		nombre: { textAlign: 'center' },
		check: { position: 'absolute', right: 9, top: 9 },
	})
);
