import LottieView from 'lottie-react-native';
import { useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { enModos, F, useEstilos } from './estilo';
import { Barra, FONDO } from './Tiu';

// Página de Microsoft a la que lleva la UPC para cambiar la contraseña. Se abre en el navegador: la app no interviene.
const RECUPERAR = 'https://passwordreset.microsoftonline.com/';
const WHATSAPP_UPC = { numero: '962 222 408', enlace: 'https://wa.me/51962222408' };
const abrir = (enlace: string) => Linking.openURL(enlace).catch(() => Alert.alert('No se pudo abrir', `Entra desde tu navegador a ${enlace}`));

type Props = { aviso?: string; cargando: boolean; onEntrar: () => void };

/** El campus del TIU con el logo en el cielo: el sol en el modo claro y la luna en el oscuro. */
export function Bienvenida({ aviso, cargando, onEntrar }: Props) {
  const { modo, C, e, s } = useEstilos(estilos);
  const { bottom } = useSafeAreaInsets();
  const [activando, setActivando] = useState(false);
  const [t, setT] = useState({ width: 0, height: 0 });
  if (activando) return <ActivarCuenta onVolver={() => setActivando(false)} />;

  const alto = (t.width * 702) / 440;
  // El logo va por encima de las nubes; si la pantalla es muy baja, al menos por encima del edificio.
  const despejado = t.height - t.width * 0.62;
  const cielo = despejado > 180 ? despejado : t.height - t.width * 0.373;
  const logo = Math.min(148, cielo * 0.62);
  return (
    <View style={s.todo}>
      <View style={[s.franja, { height: bottom, bottom: -bottom }]} pointerEvents="none" />
      <ScrollView contentContainerStyle={s.contenido}>
        <View style={s.escena} onLayout={(ev) => setT(ev.nativeEvent.layout)}>
          {alto > 0 && <>
            <View style={[s.campus, { bottom: -0.185 * alto }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <LottieView key={modo} source={FONDO[modo]} autoPlay loop style={{ width: t.width, height: alto }} />
            </View>
            <View style={[s.cielo, { height: cielo }]}>
              <Image source={require('../assets/logo-upc.png')} style={{ width: logo, height: logo, tintColor: C.rojo }} accessibilityLabel="Logo de la UPC" />
            </View>
          </>}
        </View>
        <View style={s.panel}>
          <Text style={s.titulo} accessibilityRole="header">ESTA ES TU UPC</Text>
          <Text style={s.texto}>Tu horario, tus notas y tu TIU en un solo lugar. Entras desde la página de Microsoft y la app no guarda tu contraseña.</Text>
          {aviso && <Text style={[s.texto, s.error]} accessibilityLiveRegion="polite">{aviso}</Text>}
          <Pressable style={[e.boton, s.boton]} disabled={cargando} onPress={onEntrar} accessibilityRole="button">
            <Text style={e.botonTexto}>{cargando ? 'Cargando tus datos…' : 'Iniciar sesión'}</Text>
          </Pressable>
          <View style={s.enlaces}>
            <Pressable onPress={() => abrir(RECUPERAR)} style={s.zona} accessibilityRole="link"><Text style={s.enlace}>Olvidé mi contraseña</Text></Pressable>
            <Pressable onPress={() => setActivando(true)} style={s.zona} accessibilityRole="button"><Text style={s.enlace}>Activa tu cuenta aquí</Text></Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function ActivarCuenta({ onVolver }: { onVolver: () => void }) {
  const { e, s } = useEstilos(estilos);
  return (
    <View style={s.hoja}>
      <Barra titulo="ACTIVA TU CUENTA" onVolver={onVolver} />
      <ScrollView contentContainerStyle={s.guia}>
        <Text style={s.texto}>Hazlo solo si nunca activaste tu cuenta en la Intranet. Se hace por el WhatsApp de la UPC.</Text>
        <Paso numero={1} titulo="Abre el chat de la UPC">
          <Text style={s.texto}>El número es <Text style={s.dato} selectable>{WHATSAPP_UPC.numero}</Text>.</Text>
        </Paso>
        <Paso numero={2} titulo="Busca este mensaje con la lupa">
          <View style={s.mensaje}><Text style={s.dato} selectable>PRIMER PASO OBLIGATORIO: ACTIVA TU CUENTA</Text></View>
        </Paso>
        <Paso numero={3} titulo="Sigue lo que dice el mensaje">
          <Text style={s.texto}>Cuando termines, vuelve aquí e inicia sesión.</Text>
        </Paso>
      </ScrollView>
      <View style={s.pie}>
        <Pressable style={[e.boton, s.boton]} onPress={() => abrir(WHATSAPP_UPC.enlace)} accessibilityRole="link"><Text style={e.botonTexto}>Abrir WhatsApp</Text></Pressable>
      </View>
    </View>
  );
}

function Paso({ numero, titulo, children }: { numero: number; titulo: string; children: React.ReactNode }) {
  const { e, s } = useEstilos(estilos);
  return (
    <View style={s.paso}>
      <Text style={s.numero}>{numero}</Text>
      <View style={s.detalle}>
        <Text style={e.titulo}>{titulo}</Text>
        {children}
      </View>
    </View>
  );
}

const estilos = enModos((C) => StyleSheet.create({
  // El suelo del campus sigue hasta abajo: los textos van sobre él.
  todo: { flex: 1, backgroundColor: C.franja },
  franja: { position: 'absolute', left: 0, right: 0, backgroundColor: C.franja },
  contenido: { flexGrow: 1 },
  escena: { flex: 1, minHeight: 250, backgroundColor: C.fondo, overflow: 'hidden' },
  campus: { position: 'absolute', left: 0 },
  cielo: { alignItems: 'center', justifyContent: 'center' },
  panel: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 12 },
  titulo: { fontFamily: F.titular, fontSize: 46, lineHeight: 54, color: C.rojo },
  texto: { fontFamily: F.texto, fontSize: 16, lineHeight: 23, color: C.suave },
  error: { color: C.rojo, marginTop: 12 },
  boton: { minHeight: 54, marginTop: 20 },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16, marginTop: 6 },
  zona: { minHeight: 48, justifyContent: 'center' },
  enlace: { fontFamily: F.texto, fontSize: 14.5, fontWeight: '700', color: C.suave, textDecorationLine: 'underline' },
  hoja: { flex: 1, backgroundColor: C.fondo },
  guia: { padding: 24, gap: 30 },
  paso: { flexDirection: 'row', gap: 16 },
  numero: { fontFamily: F.titular, fontSize: 46, lineHeight: 50, width: 30, color: C.rojo },
  detalle: { flex: 1, gap: 6, paddingTop: 4 },
  dato: { fontFamily: F.texto, fontSize: 16, lineHeight: 23, fontWeight: '700', color: C.texto },
  // Como se ve un mensaje recibido en un chat: la esquina de arriba a la izquierda va en punta.
  mensaje: { alignSelf: 'flex-start', backgroundColor: C.tarjeta, borderWidth: 1, borderColor: C.linea, borderRadius: 14, borderTopLeftRadius: 2, paddingHorizontal: 14, paddingVertical: 10, marginTop: 4 },
  pie: { paddingHorizontal: 24, paddingBottom: 20 },
}));
