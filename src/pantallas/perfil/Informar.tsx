import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { decir } from '../../diseno/AvisoBreve';
import { Icono } from '../../diseno/Icono';
import { L } from '../../diseno/letras';
import { Subpantalla } from '../../diseno/Pantalla';
import { Boton, Fila, Grupo, Lista, Segmentos } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { enviarReporte, type Foto } from '../../telefono/reporte';
import { RegistroEventos } from './RegistroEventos';

const MAX_FOTOS = 4;
const TIPOS = [
	['error', 'Un error'],
	['idea', 'Una idea'],
] as const;

/** Contarle un error o una idea a quien hizo la app, con fotos si hace falta. */
export function Informar({
	version,
	tema,
	onVolver,
}: {
	version: string;
	tema: string;
	onVolver: () => void;
}) {
	const { C, s } = useEstilos(estilos);
	const [tipo, setTipo] = useState<(typeof TIPOS)[number][0]>('error');
	const [texto, setTexto] = useState('');
	const [fotos, setFotos] = useState<Foto[]>([]);
	const [enviando, setEnviando] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [viendoRegistro, setViendoRegistro] = useState(false);

	async function agregar() {
		const quedan = MAX_FOTOS - fotos.length;
		const r = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ['images'],
			allowsMultipleSelection: true,
			selectionLimit: quedan,
			quality: 0.7,
			exif: true,
		});
		const nuevas = (r.assets ?? []).slice(0, quedan).map(({ uri, mimeType, exif }) => ({
			uri,
			tipo: mimeType ?? 'image/jpeg',
			giro: exif?.Orientation || undefined,
		}));
		setFotos([...fotos, ...nuevas]);
	}
	async function enviar() {
		setError(null);
		setEnviando(true);
		try {
			await enviarReporte({ tipo, texto: texto.trim(), fotos }, { version, tema });
			decir('Gracias. Tu reporte ya se envió.');
			onVolver();
		} catch (x) {
			setError((x as Error).message);
			setEnviando(false);
		}
	}

	// Lo escrito se conserva: el estado vive aquí, no en la pantalla de abajo.
	if (viendoRegistro) return <RegistroEventos onVolver={() => setViendoRegistro(false)} />;
	const pregunta = tipo === 'error' ? '¿Qué pasó?' : '¿Qué te gustaría?';
	return (
		<Subpantalla titulo="Informar un problema" onVolver={onVolver}>
			<Segmentos
				opciones={TIPOS}
				valor={tipo}
				etiqueta="Qué quieres contar"
				ancho
				onCambiar={setTipo}
			/>
			<Grupo titulo={pregunta}>
				<TextInput
					style={s.texto}
					value={texto}
					onChangeText={setTexto}
					multiline
					maxLength={2000}
					placeholder={
						tipo === 'error'
							? 'En qué pantalla estabas y qué tocaste'
							: 'Cuéntanos qué mejorarías'
					}
					placeholderTextColor={C.suave}
					accessibilityLabel={pregunta}
				/>
			</Grupo>
			<Grupo titulo="Fotos">
				<View style={s.fotos}>
					{fotos.map((foto, i) => (
						<Pressable
							key={foto.uri}
							onPress={() => setFotos(fotos.filter((f) => f !== foto))}
							accessibilityRole="button"
							accessibilityLabel={`Quitar la foto ${i + 1}`}
						>
							<Image source={{ uri: foto.uri }} style={s.foto} />
							<View style={s.quitar}>
								<Icono n="x" tam={16} color={C.sobreElegido} />
							</View>
						</Pressable>
					))}
					{fotos.length < MAX_FOTOS && (
						<Pressable
							onPress={() => void agregar()}
							style={({ pressed }) => [s.foto, s.agregar, pressed && s.presionado]}
							accessibilityRole="button"
							accessibilityLabel="Agregar fotos"
						>
							<Icono n="image" tam={28} color={C.texto} />
							<T l="chicoFuerte" maxFontSizeMultiplier={1.1}>
								Agregar
							</T>
						</Pressable>
					)}
				</View>
				<T l="detalle" c="suave">
					Puedes agregar hasta {MAX_FOTOS}. Revisa que no muestren datos que no quieras
					compartir.
				</T>
			</Grupo>
			<Grupo titulo="También se envía">
				<Lista>
					<Fila
						icono="info"
						tono="azul"
						titulo="Versión y teléfono"
						sub="Nunca tu nombre, tu código ni tu correo"
					/>
					<Fila
						icono="chat-text"
						tono="naranja"
						titulo="Registro de eventos"
						sub="Lo que hizo la app por dentro"
						onPress={() => setViendoRegistro(true)}
					/>
				</Lista>
			</Grupo>
			<View style={s.final}>
				{!!error && (
					<T color={C.rojo} accessibilityLiveRegion="polite">
						{error}
					</T>
				)}
				<Boton
					texto={enviando ? 'Enviando…' : 'Enviar'}
					apagado={enviando || !texto.trim()}
					onPress={() => void enviar()}
				/>
			</View>
		</Subpantalla>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		texto: {
			...L.cuerpo,
			minHeight: 140,
			padding: 18,
			borderRadius: 28,
			textAlignVertical: 'top',
			backgroundColor: C.tarjeta,
			color: C.texto,
		},
		fotos: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
		foto: { width: 92, height: 92, borderRadius: 24 },
		agregar: {
			alignItems: 'center',
			justifyContent: 'center',
			gap: 4,
			backgroundColor: C.tarjeta,
		},
		quitar: {
			position: 'absolute',
			right: 6,
			top: 6,
			width: 26,
			height: 26,
			borderRadius: 13,
			alignItems: 'center',
			justifyContent: 'center',
			backgroundColor: C.elegido,
		},
		presionado: { opacity: 0.65 },
		final: { gap: 12 },
	})
);
