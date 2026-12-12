import { StyleSheet } from 'react-native';

// Colores tomados de las capturas de la app oficial.
export const C = { rojo: '#E50A17', fondo: '#F9FAFF', tarjeta: '#FFFFFF', texto: '#1C1C22', suave: '#42526A', linea: '#DDE3F0', lila: '#DBD9FF' };
/** Public Sans es la misma letra de la app oficial. Saira Extra Condensed reemplaza a su letra de títulos (Solano Gothic), que es de pago. */
export const F = { texto: 'PublicSans', titular: 'SairaExtraCondensed' };

export const e = StyleSheet.create({
  tarjeta: { backgroundColor: C.tarjeta, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.linea },
  titulo: { fontFamily: F.texto, fontSize: 17, fontWeight: '600', color: C.texto },
  texto: { fontFamily: F.texto, fontSize: 15, color: C.texto },
  suave: { fontFamily: F.texto, fontSize: 14, color: C.suave },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  boton: { backgroundColor: C.rojo, borderRadius: 12, minHeight: 48, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { fontFamily: F.texto, color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  contenido: { padding: 16, paddingBottom: 32 },
});
