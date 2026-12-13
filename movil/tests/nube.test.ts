import { describe, expect, it } from 'vitest';
import { crearNube } from '../src/nube/crear.ts';
import { UID_DEL_DOBLE } from '../src/nube/doble.ts';

describe('la nube de la app, con el doble de Expo web', () => {
  it('empieza sin sesión, entra, y la sesión dura hasta que se sale', async () => {
    const nube = crearNube();
    expect(await nube.usuario()).toBeUndefined();
    expect(await nube.entrar()).toEqual({ uid: UID_DEL_DOBLE });
    expect(await nube.usuario()).toEqual({ uid: UID_DEL_DOBLE });
    await nube.salir();
    expect(await nube.usuario()).toBeUndefined();
  });
});
