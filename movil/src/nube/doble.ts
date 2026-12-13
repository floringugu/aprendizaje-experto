import type { Nube, UsuarioDeNube } from './puerto.ts';

/** El uid del usuario del doble: no es de ninguna cuenta de verdad. */
export const UID_DEL_DOBLE = 'doble';

/** La nube de pega, en memoria: para Expo web y para las pruebas. Entrar siempre funciona. */
export function crearNubeDoble(): Nube {
  let usuario: UsuarioDeNube | undefined;
  return {
    usuario: async () => usuario,
    entrar: async () => {
      usuario = { uid: UID_DEL_DOBLE };
      return usuario;
    },
    salir: async () => {
      usuario = undefined;
    },
  };
}
