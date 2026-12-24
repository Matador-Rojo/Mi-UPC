import { StyleSheet, View } from 'react-native';
import { Escena } from '../../diseno/Escena';
import { L } from '../../diseno/letras';
import { Barra, Linea, Pastilla, Tarjeta, Vacio } from '../../diseno/piezas';
import { enModos, useEstilos } from '../../diseno/tema';
import { T } from '../../diseno/Texto';
import { useTonoCurso } from '../../diseno/tonos';
import { useAhora } from '../../telefono/useAhora';
import {
	claseFinal,
	diaEscrito,
	diasHasta,
	enDias,
	enTiempo,
	fechaEscrita,
	lugarDe,
	mesCorto,
	minutosDe,
	proximaClase,
	sedeEn,
} from '../../upc/ciclo';
import { aIso, deIso, DIAS, type Clase } from '../../upc/miupc';

const horas = (c: Clase) => `${c.inicio} a ${c.fin}`;
const donde = (c: Clase) => (c.aula || lugarDe(c) !== 'Virtual' ? lugarDe(c) : 'Clase virtual');
/** El aula y la sede; el pabellón ya se lee en el aula. */
const lugares = (c: Clase): [string, string][] =>
	c.aula
		? [['Aula', c.aula], ...(c.campus ? [['Sede', sedeEn(c.campus)] as [string, string]] : [])]
		: [['Dónde', donde(c)]];

/** La clase de ahora o la que sigue y, aparte, las tres de después. Al terminar una, suben las demás. */
export function HorarioCurso({
	curso,
	clases,
	buscando,
}: {
	curso: string;
	clases: Clase[] | null;
	buscando?: boolean;
}) {
	const { modo, C, s } = useEstilos(estilos);
	const ahora = useAhora();
	const { icono } = useTonoCurso()(curso);
	// En Carmesí el color de un curso se pierde sobre el fondo.
	const color = modo === 'rojo' ? C.texto : icono;
	if (!clases)
		return (
			<Vacio>
				{buscando
					? 'Buscando tus clases en el aula virtual…'
					: 'No encontramos las clases de este curso.'}
			</Vacio>
		);
	const final = claseFinal(clases, ahora);
	if (final) return <Terminadas final={final} ahora={ahora} />;
	const proxima = proximaClase(clases, ahora);
	if (!proxima) return <Vacio>Este curso no tiene un horario fijo.</Vacio>;
	const { clase, faltan, despues } = proxima;
	const hoy = clase.fecha === aIso(ahora);
	return (
		<>
			{faltan !== null && faltan <= 0 ? (
				<EnClase clase={clase} van={-faltan} color={color} />
			) : (
				<Tarjeta>
					<View style={s.cabeza}>
						<T l="detalle" c="suave" style={s.todo}>
							{clase.examen ?? (despues.length ? 'Próxima clase' : 'Última clase')}
						</T>
						<Pastilla
							texto={
								faltan === null
									? enDias(diasHasta(clase.fecha, ahora))
									: `En ${enTiempo(faltan)}`
							}
							fondo={C.linea}
							letra={C.texto}
						/>
					</View>
					<T style={s.dia} color={color} maxFontSizeMultiplier={1.2}>
						{hoy ? 'Hoy' : diaEscrito(deIso(clase.fecha))}
					</T>
					<Datos datos={[['Hora', horas(clase)], ...lugares(clase)]} />
				</Tarjeta>
			)}
			{despues.length > 0 && (
				<View style={s.despues}>
					<T l="tarjeta">Después</T>
					<Tarjeta style={s.lista}>
						{despues.map((c, i) => (
							<View key={`${c.fecha} ${c.inicio}`}>
								{i > 0 && <Linea />}
								<Siguiente
									clase={c}
									color={color}
									cuando={enDias(diasHasta(c.fecha, ahora))}
									otroLugar={donde(c) !== donde(clase)}
								/>
							</View>
						))}
					</Tarjeta>
				</View>
			)}
		</>
	);
}

function Terminadas({ final, ahora }: { final: Clase; ahora: Date }) {
	const cuando =
		final.fecha === aIso(ahora)
			? 'hoy'
			: `el ${fechaEscrita(deIso(final.fecha)).toLowerCase()}`;
	return (
		<Escena
			dibujo="mochila"
			titulo="Clases terminadas"
			texto={`${final.examen ? 'Tu último examen' : 'La última'} fue ${cuando}.`}
		/>
	);
}

/** En plena clase manda la hora: la barra corre de la entrada a la salida. */
function EnClase({ clase, van, color }: { clase: Clase; van: number; color: string }) {
	const { modo, C, s } = useEstilos(estilos);
	const dura = minutosDe(clase.fin) - minutosDe(clase.inicio);
	const queda = dura - van;
	const parte = van / dura;
	const una = queda === 1 || (queda >= 60 && queda < 120);
	return (
		<Tarjeta style={[s.enClase, { borderColor: color }]}>
			<View style={s.cabeza}>
				<View style={[s.senal, { backgroundColor: color }]} />
				<T l="cuerpoFuerte" style={s.todo}>
					{clase.examen ?? 'Estás en clase'}
				</T>
				<Pastilla
					texto={`${una ? 'Queda' : 'Quedan'} ${enTiempo(queda)}`}
					fondo={color}
					letra={modo === 'rojo' ? C.sobreBoton : C.fondo}
				/>
			</View>
			<View style={s.horas}>
				<T l="pantalla" maxFontSizeMultiplier={1.2}>
					{clase.inicio}
				</T>
				<T l="pantalla" maxFontSizeMultiplier={1.2}>
					{clase.fin}
				</T>
			</View>
			<View style={s.recorrido}>
				<Barra parte={parte} alto={10} color={color} via={C.linea} />
				<View style={[s.punto, { left: `${parte * 100}%`, backgroundColor: color }]} />
			</View>
			<Datos datos={lugares(clase)} />
		</Tarjeta>
	);
}

function Datos({ datos }: { datos: [string, string][] }) {
	const { s } = useEstilos(estilos);
	return (
		<View style={s.datos}>
			{datos.map(([nombre, valor]) => (
				<View key={nombre} accessible>
					<T l="chico" c="suave">
						{nombre}
					</T>
					<T l="cuerpoFuerte">{valor}</T>
				</View>
			))}
		</View>
	);
}

function Siguiente({
	clase: c,
	color,
	cuando,
	otroLugar,
}: {
	clase: Clase;
	color: string;
	cuando: string;
	/** El lugar solo se dice si cambia. */
	otroLugar: boolean;
}) {
	const { s } = useEstilos(estilos);
	const d = deIso(c.fecha);
	return (
		<View style={s.fila} accessible>
			<T l="pantalla" style={s.numero} color={color} maxFontSizeMultiplier={1.15}>
				{d.getDate()}
			</T>
			<View style={s.todo}>
				<T l="cuerpoFuerte">{DIAS[d.getDay()]}</T>
				<T l="detalle" c="suave">
					{`${mesCorto(d)}, ${horas(c)}`}
				</T>
				{(c.examen || otroLugar) && (
					<T l="detalle" c="suave">
						{[c.examen, otroLugar && donde(c)].filter(Boolean).join(', ')}
					</T>
				)}
			</View>
			<T l="detalle" c="suave">
				{cuando}
			</T>
		</View>
	);
}

const estilos = enModos((C) =>
	StyleSheet.create({
		todo: { flex: 1 },
		cabeza: { flexDirection: 'row', alignItems: 'center', gap: 8 },
		dia: { ...L.cabeza, marginTop: 4, marginBottom: 12 },
		enClase: { borderWidth: 2 },
		senal: { width: 10, height: 10, borderRadius: 5 },
		horas: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
		recorrido: { height: 22, justifyContent: 'center', marginTop: 4, marginBottom: 12 },
		// El aro es del color del fondo: separa el punto de la barra.
		punto: {
			position: 'absolute',
			width: 22,
			height: 22,
			marginLeft: -11,
			borderRadius: 11,
			borderWidth: 5,
			borderColor: C.panel.backgroundColor,
		},
		datos: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 36, rowGap: 10 },
		despues: { gap: 10, marginTop: 4 },
		lista: { paddingVertical: 6 },
		fila: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 9 },
		numero: { minWidth: 44 },
	})
);
