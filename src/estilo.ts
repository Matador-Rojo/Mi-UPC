import { createContext, useContext } from 'react';
import { StyleSheet } from 'react-native';

// Colores tomados de las capturas de la app oficial.
const claro = {
  rojo: '#E50A17', boton: '#E50A17', fondo: '#F9FAFF', tarjeta: '#FFFFFF', texto: '#1C1C22', fuerte: '#000000', suave: '#42526A',
  linea: '#DDE3F0', lineaTiu: '#CCD9EC', lila: '#DBD9FF', aviso: '#FFF3D6', bien: '#0B7A3B',
  /** Color con que termina el fondo animado del TIU. */
  franja: '#F1F3FF',
};
// El rojo de la marca resalta demasiado sobre oscuro: aquí va más suave, y más oscuro en los rellenos con letra blanca.
const oscuro: typeof claro = {
  rojo: '#DE5C62', boton: '#B23A40', fondo: '#0B1020', tarjeta: '#11172A', texto: '#EEF1FA', fuerte: '#FFFFFF', suave: '#AEB9D2',
  linea: '#2D3756', lineaTiu: '#2D3756', lila: '#2E3566', aviso: '#231B09', bien: '#63D591',
  franja: '#141B32',
};

export type ModoColor = 'claro' | 'oscuro';
export const Modo = createContext<ModoColor>('claro');
/** Prepara lo mismo para los dos modos. */
export const enModos = <T,>(crear: (C: typeof claro) => T): Record<ModoColor, T> => ({ claro: crear(claro), oscuro: crear(oscuro) });

export const F = { texto: 'PublicSans', titular: 'SolanoBold' };

export const colores = enModos((C) => C);
export const comunes = enModos((C) => StyleSheet.create({
  tarjeta: { backgroundColor: C.tarjeta, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.linea },
  titulo: { fontFamily: F.texto, fontSize: 17, fontWeight: '600', color: C.texto },
  texto: { fontFamily: F.texto, fontSize: 15, color: C.texto },
  suave: { fontFamily: F.texto, fontSize: 14, color: C.suave },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  boton: { backgroundColor: C.boton, borderRadius: 12, minHeight: 48, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { fontFamily: F.texto, color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  contenido: { padding: 16, paddingBottom: 32 },
}));

/** Colores (C), estilos comunes (e) y estilos de la pantalla (s) según el modo elegido. */
export function useEstilos<T>(estilos: Record<ModoColor, T>) {
  const modo = useContext(Modo);
  return { modo, C: colores[modo], e: comunes[modo], s: estilos[modo] };
}
