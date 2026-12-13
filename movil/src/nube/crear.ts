// La nube que usa la app. Expo elige por la extensión: en Android e iOS, `crear.native.ts` si existe, y en web y en las
// pruebas, este fichero. Hasta que `movil-practica` instale `@react-native-firebase` y escriba `crear.native.ts`,
// en todas partes es el doble.
import { crearNubeDoble } from './doble.ts';
import type { Nube } from './puerto.ts';

export function crearNube(): Nube {
  return crearNubeDoble();
}
