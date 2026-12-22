import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { avisar } from '../../diseno/Dialogos';
import { type NombreIcono } from '../../diseno/Icono';
import { Fila, Grupo, Lista } from '../../diseno/piezas';
import { T } from '../../diseno/Texto';
import { type NombreTono } from '../../diseno/tonos';
import {
	guardarPreferencias,
	leerPreferencias,
	pedirPermiso,
	programarAvisos,
	tienePermiso,
} from '../../telefono/avisosTelefono';
import { type Datos } from '../../upc/datosLocales';
import { MINUTOS_ANTES, type TipoAviso } from '../../upc/planAvisos';

const TIPOS: {
	id: TipoAviso;
	icono: NombreIcono;
	tono: NombreTono;
	titulo: string;
	sub: string;
}[] = [
	{
		id: 'clases',
		icono: 'clock',
		tono: 'indigo',
		titulo: 'Clases y exámenes',
		sub: `${MINUTOS_ANTES} minutos antes, con el aula`,
	},
	{
		id: 'entregas',
		icono: 'file-text',
		tono: 'naranja',
		titulo: 'Entregas',
		sub: 'La tarde anterior y 3 horas antes',
	},
	{
		id: 'pagos',
		icono: 'credit-card',
		tono: 'rojo',
		titulo: 'Pagos',
		sub: '3 días antes y el día que vence',
	},
];

const abrirAjustes = () => void Linking.openSettings();

/** Qué avisa el teléfono. Lo que ya se avisó está en la campana de Inicio. */
export function AjustesAvisos({ datos }: { datos: Datos }) {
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
		<Grupo titulo="Avisos del teléfono">
			<Lista>
				{!permiso && Object.values(quiere).some(Boolean) && (
					<Fila
						icono="warning-circle"
						tono="rojo"
						titulo="Las notificaciones están bloqueadas"
						sub="Toca para permitirlas en los ajustes del teléfono"
						onPress={abrirAjustes}
					/>
				)}
				{TIPOS.map(({ id, ...fila }) => (
					<Fila
						key={id}
						{...fila}
						activo={quiere[id]}
						onPress={() => void cambiar(id, !quiere[id])}
					/>
				))}
			</Lista>
			<T l="detalle" c="suave">
				Salen con los últimos datos guardados: abre la app cada pocos días. El aula virtual
				no dice si ya entregaste, así que ese aviso puede salir igual.
			</T>
		</Grupo>
	);
}
