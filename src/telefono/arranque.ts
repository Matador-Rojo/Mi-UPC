import { NativeModules } from 'react-native';
import { type Tema } from '../diseno/tema';

/** Android pinta con este tema el primer instante, antes de que cargue la app. Ver `plugins/splash.js`. */
export const guardarArranque = (tema: Tema) => NativeModules.Arranque?.tema(tema);
