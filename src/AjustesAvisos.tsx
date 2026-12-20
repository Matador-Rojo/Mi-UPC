import { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { avisar } from './Avisos';
import {
	guardarPreferencias,
	leerPreferencias,
	pedirPermiso,
	programarAvisos,
	tienePermiso,
} from './avisosTelefono';
import { type Datos } from './datosLocales';
import { enModos, useEstilos } from './estilo';
import { type NombreIcono } from './Icono';
import { Fila, Lista, Subpantalla, T } from './piezas';
import { MINUTOS_ANTES, type TipoAviso } from './planAvisos';

const TIPOS: [TipoAviso, NombreIcono, string, string][] = [
	['clases', 'clock', 'Clases y exámenes', `${MINUTOS_ANTES} minutos antes, con el aula`],
	['entregas', 'file-text', 'Entregas', 'La tarde anterior y 3 horas antes'],
	['pagos', 'credit-card', 'Pagos', '3 días antes y el día que vence'],
];

/** Lo que dice la fila de Ajustes: "Clases, entregas y pagos". */
export function resumenAvisos() {
	const p = leerPreferencias();
	const activos = TIPOS.filter(([id]) => p[id]).map(([id]) => id);
	if (!activos.length) return 'Desactivados';
	const texto = activos.join(', ').replace(/, (\w+)$/, ' y $1');
	return texto[0].toUpperCase() + texto.slice(1);
}

const abrirAjustes = () => void Linking.openSettings();

export function AjustesAvisos({ datos, onVolver }: { datos: Datos; onVolver: () => void }) {
	const { s } = useEstilos(estilos);
	const [quiere, setQuiere] = useState(leerPreferencias);
	const [permiso, setPermiso] = useState(true);
	// Al volver de los ajustes de Android el permiso puede haber cambiado.
	useEffect(() => {
		const revisar = () => void tienePermiso().then(setPermiso);
		revisar();
		const sub = AppState.addEventListener('change', (estado) => {
			if (estado === 'active') revisar();
		});
		return () => sub.remove();
	}, []);
	useEffect(() => {
		if (permiso) void programarAvisos(datos);
	}, [permiso, quiere, datos]);

	const cambiar = async (tipo: TipoAviso, valor: boolean) => {
		if (valor && !(await pedirPermiso())) {
			setPermiso(false);
			avisar(
				'Falta el permiso',
				'Permite las notificaciones de Mi UPC en los ajustes del teléfono.',
				[
					{ text: 'Ahora no', style: 'cancel' },
					{ text: 'Abrir ajustes', onPress: abrirAjustes },
				]
			);
			return;
		}
		if (valor) setPermiso(true);
		const nuevas = { ...quiere, [tipo]: valor };
		guardarPreferencias(nuevas);
		setQuiere(nuevas);
	};

	return (
		<Subpantalla titulo="Avisos" onVolver={onVolver}>
			{!permiso && Object.values(quiere).some(Boolean) && (
				<Lista>
					<Fila
						primera
						icono="warning-circle"
						tinta="rojo"
						titulo="Las notificaciones están bloqueadas"
						sub="Toca para permitirlas en los ajustes del teléfono"
						onPress={abrirAjustes}
					/>
				</Lista>
			)}
			<Lista>
				{TIPOS.map(([id, icono, titulo, sub], i) => (
					<Fila
						key={id}
						primera={!i}
						icono={icono}
						titulo={titulo}
						sub={sub}
						activo={quiere[id]}
						onPress={() => void cambiar(id, !quiere[id])}
					/>
				))}
			</Lista>
			<View style={s.nota}>
				<T l="detalle" c="suave">
					Los programa tu teléfono con los últimos datos guardados. Abre la app cada pocos
					días para que no se queden atrás.
				</T>
				<T l="detalle" c="suave">
					El aula virtual no dice si ya entregaste: el aviso puede salir igual.
				</T>
			</View>
		</Subpantalla>
	);
}

const estilos = enModos(() =>
	StyleSheet.create({ nota: { gap: 8, paddingHorizontal: 4, marginTop: -8 } })
);
