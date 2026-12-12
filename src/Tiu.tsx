import Storage from 'expo-sqlite/kv-store';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CambiarFoto } from './CambiarFoto';
import { C, e, F } from './estilo';
import { estadoTiu, fechaLarga, horaExacta, HORAS_TIU, type Alumno } from './miupc';

type Props = { alumno: Alumno; comprobado: number; actualizando: boolean; onActualizar: () => void; onVolver: () => void };

/** Misma disposición y fondo que la TIU oficial, siempre con los datos que envía UPC: lo único que pone el alumno es la foto. */
export function Tiu({ alumno, comprobado, actualizando, onActualizar, onVolver }: Props) {
  const claveFoto = `foto:${alumno.codUsuario}`;
  const [foto, setFoto] = useState(() => Storage.getItemSync(claveFoto));
  const [cambiando, setCambiando] = useState(false);
  const cambiarFoto = (nueva: string | null) => {
    if (nueva) Storage.setItemSync(claveFoto, nueva);
    else Storage.removeItemSync(claveFoto);
    setFoto(nueva);
    setCambiando(false);
  };
  const [ahora, setAhora] = useState(() => new Date());

  const volver = useRef(onVolver);
  volver.current = onVolver;
  useEffect(() => {
    const reloj = setInterval(() => setAhora(new Date()), 250);
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      volver.current();
      return true;
    });
    return () => {
      clearInterval(reloj);
      atras.remove();
    };
  }, []);

  const estado = estadoTiu(alumno.estado, comprobado, ahora.getTime());
  return (
    <View style={s.todo}>
      <View style={s.barra}>
        <Pressable onPress={onVolver} style={s.volver} accessibilityRole="button" accessibilityLabel="Volver"><View style={s.flecha} /></Pressable>
        <Text style={s.titulo} accessibilityRole="header">TIU VIRTUAL</Text>
      </View>
      {estado !== 'vigente' ? (
        <View style={s.aviso}>
          <Text style={[e.titulo, s.centro]}>{estado === 'inactivo' ? 'TIU no disponible' : 'Hay que comprobar tu matrícula'}</Text>
          <Text style={[e.texto, s.centro]}>
            {estado === 'inactivo'
              ? `UPC indica que tu estado es "${alumno.estado}".`
              : `Pasaron más de ${HORAS_TIU} horas desde la última comprobación. Conéctate a internet y actualiza.`}
          </Text>
          <Pressable style={e.boton} onPress={onActualizar} disabled={actualizando} accessibilityRole="button">
            <Text style={e.botonTexto}>{actualizando ? 'Actualizando…' : 'Actualizar'}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={s.todo}>
          <Fondo />
          <ScrollView contentContainerStyle={s.contenido}>
            <View style={s.reloj}><Text style={s.hora}>{horaExacta(ahora)}</Text></View>
            <Text style={s.fecha}>{fechaLarga(ahora)}</Text>
            <View style={s.centroFoto}>
              <View style={s.aire} />
              <Pressable onPress={() => setCambiando(true)} style={s.marcoFoto} accessibilityRole="button" accessibilityLabel={foto ? 'Tu foto. Toca para cambiarla' : 'Sin foto. Toca para poner la tuya'}>
                <Image source={foto ? { uri: foto } : require('../assets/sin-foto.jpg')} style={foto ? s.foto : s.sinFoto} />
              </Pressable>
              <View style={s.aireAbajo} />
            </View>
            <View style={s.tarjeta}>
              <Text style={s.nombre} numberOfLines={1} adjustsFontSizeToFit>{alumno.nombre.toUpperCase()}</Text>
              <Text style={s.etiqueta}>Código de alumno:</Text>
              <Text style={s.valor}>{alumno.codAlumno}</Text>
              <Text style={s.etiqueta}>ID Banner:</Text>
              <Text style={s.valor}>{alumno.idBanner}</Text>
              <Text style={[s.valor, s.carrera]}>{alumno.carrera.toUpperCase()}</Text>
              <View style={s.filaCampus}>
                <View style={s.pin}><View style={s.aguja} /><View style={s.bolita}><View style={s.brillo} /></View></View>
                <Text style={s.campus}>Campus {alumno.campus}</Text>
              </View>
            </View>
          </ScrollView>
        </View>
      )}
      {cambiando && <CambiarFoto actual={foto} onCambiar={cambiarFoto} onCerrar={() => setCambiando(false)} />}
    </View>
  );
}

/** La app oficial estira el fondo hasta llenar la pantalla; LottieView no tiene ese modo, por eso se escala a mano. */
function Fondo() {
  const [t, setT] = useState({ width: 0, height: 0 });
  const alto = (t.width * 702) / 440;
  return (
    <View
      style={[StyleSheet.absoluteFill, s.fondo]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      onLayout={(ev) => setT(ev.nativeEvent.layout)}
    >
      {alto > 0 && (
        <LottieView
          source={require('../assets/fondo-tiu.json')} autoPlay loop
          style={{ width: t.width, height: alto, transform: [{ scaleY: t.height / alto }] }}
        />
      )}
    </View>
  );
}

// Medidas tomadas de una captura de la TIU oficial. El alto de línea fijo evita que cada teléfono reparta distinto el espacio.
const s = StyleSheet.create({
  todo: { flex: 1, backgroundColor: C.fondo },
  barra: { flexDirection: 'row', alignItems: 'center', height: 61, borderBottomWidth: 1, borderColor: '#CCD9EC' },
  volver: { width: 72, height: 60, alignItems: 'center', justifyContent: 'center' },
  flecha: { width: 11, height: 11, borderLeftWidth: 3, borderBottomWidth: 3, borderColor: C.rojo, transform: [{ rotate: '45deg' }], marginLeft: 4 },
  titulo: { fontFamily: F.titular, fontSize: 19.8, lineHeight: 24, color: '#000000' },
  aviso: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  centro: { textAlign: 'center' },
  fondo: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  contenido: { flexGrow: 1 },
  reloj: { alignSelf: 'center', backgroundColor: C.lila, borderRadius: 8, paddingHorizontal: 22, paddingVertical: 8, marginTop: 20 },
  hora: { fontFamily: F.texto, fontSize: 36, color: '#000000' },
  fecha: { fontFamily: F.texto, fontSize: 16, color: C.suave, textAlign: 'center', marginTop: 8 },
  centroFoto: { flexGrow: 1, paddingTop: 15, paddingBottom: 35, alignItems: 'center' },
  // Más espacio debajo que encima de la foto, como en la oficial.
  aire: { flexGrow: 3 },
  aireAbajo: { flexGrow: 7 },
  // Medido en la TIU oficial: círculo de 254 sin color propio, así las nubes se ven a los costados de la foto vertical.
  marcoFoto: { width: 254, height: 254, borderRadius: 127, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  foto: { width: 212, height: 254 },
  sinFoto: { width: 289, height: 254 },
  tarjeta: { backgroundColor: '#FFFFFF', borderRadius: 12, marginHorizontal: 20, marginBottom: 40, paddingHorizontal: 16, paddingVertical: 20, alignItems: 'center' },
  nombre: { fontFamily: F.titular, fontSize: 40.5, lineHeight: 44, color: C.rojo, textAlign: 'center', marginBottom: 9.7 },
  etiqueta: { fontFamily: F.texto, fontSize: 13.6, lineHeight: 17, color: C.suave },
  valor: { fontFamily: F.texto, fontWeight: '700', fontSize: 16, lineHeight: 19, color: C.suave, marginTop: 6.3, marginBottom: 9.9 },
  carrera: { textAlign: 'center', marginTop: 8.8, marginBottom: 7.3 },
  filaCampus: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  campus: { fontFamily: F.texto, fontSize: 16, lineHeight: 19, color: C.suave },
  pin: { width: 16, height: 15, alignItems: 'center' },
  bolita: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#DE3434' },
  brillo: { width: 2.5, height: 2.5, borderRadius: 1.25, marginTop: 2, marginLeft: 3.5, backgroundColor: '#FFB3A8' },
  aguja: { position: 'absolute', top: 7, width: 1.5, height: 7.5, backgroundColor: '#85766F' },
});
