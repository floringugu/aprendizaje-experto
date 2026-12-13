// El puerto por el que entrará Firebase (docs/areas/MOVI.md, «Dónde vive cada cosa»): lo que la app necesita de la
// nube, sin saber quién lo hace. `@react-native-firebase` es nativo y no carga en Expo web, así que hay dos
// implementaciones: el doble (`doble.ts`), que sirve en Expo web y en las pruebas, y la de verdad, que instala
// `movil-practica` (con la dependencia) como `crear.native.ts`, junto a `crear.ts`.
//
// Ahora solo tiene la identidad (MOVI-1); `movil-practica` añade la copia del progreso, el material y la cola de
// peticiones a medida que los usa.

/** Quién ha entrado: el uid de Firebase Authentication. */
export interface UsuarioDeNube {
  readonly uid: string;
}

export interface Nube {
  /** El usuario con la sesión abierta, o `undefined` si no hay (la sesión dura hasta que se cierra en la app). */
  usuario(): Promise<UsuarioDeNube | undefined>;
  /** Entra con la cuenta de Google. */
  entrar(): Promise<UsuarioDeNube>;
  salir(): Promise<void>;
}
