import { describe, expect, it } from 'vitest';
import {
  apuntarElRechazoDelCodigo,
  quitarElRechazoDelCodigo,
  rechazoDelCodigoDe,
} from '../../../../../src/interfaz/pantallas/ajustes/rechazo-del-codigo.ts';
import { peticionEmparejada } from '../peticion-de-prueba.ts';

// El motivo del último código rechazado, por aplicación (@MATE-8.6): solo el motivo, nunca el código.

describe('el rechazo del código apuntado', () => {
  it('sin nada apuntado, no hay rechazo', () => {
    expect(rechazoDelCodigoDe(peticionEmparejada().aplicacion)).toBeUndefined();
  });

  it('lo apuntado se lee, y se lee las veces que haga falta: el cliente sondea y no debe perderlo', () => {
    const { aplicacion } = peticionEmparejada();
    apuntarElRechazoDelCodigo(aplicacion, 'Escribe el código para continuar.');
    expect(rechazoDelCodigoDe(aplicacion)).toBe('Escribe el código para continuar.');
    expect(rechazoDelCodigoDe(aplicacion)).toBe('Escribe el código para continuar.');
  });

  it('apuntar otro motivo sustituye al anterior', () => {
    const { aplicacion } = peticionEmparejada();
    apuntarElRechazoDelCodigo(aplicacion, 'uno');
    apuntarElRechazoDelCodigo(aplicacion, 'dos');
    expect(rechazoDelCodigoDe(aplicacion)).toBe('dos');
  });

  it('quitarlo deja la aplicación sin rechazo, y quitarlo sin nada apuntado no falla', () => {
    const { aplicacion } = peticionEmparejada();
    quitarElRechazoDelCodigo(aplicacion);
    apuntarElRechazoDelCodigo(aplicacion, 'motivo');
    quitarElRechazoDelCodigo(aplicacion);
    expect(rechazoDelCodigoDe(aplicacion)).toBeUndefined();
  });

  it('cada aplicación tiene el suyo: apuntar o quitar en una no toca el de otra', () => {
    const una = peticionEmparejada().aplicacion;
    const otra = peticionEmparejada().aplicacion;
    apuntarElRechazoDelCodigo(una, 'de una');
    expect(rechazoDelCodigoDe(otra)).toBeUndefined();
    apuntarElRechazoDelCodigo(otra, 'de otra');
    quitarElRechazoDelCodigo(una);
    expect(rechazoDelCodigoDe(una)).toBeUndefined();
    expect(rechazoDelCodigoDe(otra)).toBe('de otra');
  });
});
