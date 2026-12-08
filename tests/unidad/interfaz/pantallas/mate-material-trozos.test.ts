import { describe, expect, it, vi } from 'vitest';
import { aceptar, rechazarElCampo } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { BorradorRedactado } from '../../../../src/aplicacion/mate/material.ts';
import { pantalla, redactarEnSegundoPlano } from '../../../../src/interfaz/pantallas/mate-material.ts';
import { RUTA_DE_REDACTAR } from '../../../../src/interfaz/pantallas/material/vista.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { conCasos, conFormulario, cuerpoDelDominio, enviarAccion, peticionEmparejada } from './peticion-de-prueba.ts';

// Redactar un trozo de un PDF largo desde Material (MATE-2.19 a 2.36): las páginas `desde` y `hasta` del formulario
// llegan a `redactarBorrador` como números, y el rechazo de la aplicación se ve como el fallo del borrador. La memoria de
// las redacciones es del módulo y va por dominio: cada prueba usa el suyo.

const BORRADOR: Resultado<BorradorRedactado> = aceptar({ apartadas: [] });

type Redactor = (peticion: unknown) => Promise<Resultado<BorradorRedactado>>;

/** Una petición cuyo material es `a.pdf` y cuyo `redactarBorrador` es un espía que devuelve `resultado`. */
function conRedactor(resultado: Resultado<BorradorRedactado> = BORRADOR): {
  readonly peticion: PeticionDePantalla;
  readonly redactarBorrador: ReturnType<typeof vi.fn<Redactor>>;
} {
  const redactarBorrador = vi.fn<Redactor>(() => Promise.resolve(resultado));
  const listarMaterial = () => aceptar(['a.pdf']);
  const documentosDeMaterial = () => aceptar([{ documento: 'a.pdf' }]);
  const casos = { redactarBorrador, listarMaterial, documentosDeMaterial };
  return { peticion: conCasos(peticionEmparejada(), casos), redactarBorrador };
}

/** Lo que recibió `redactarBorrador` en su única llamada, tal cual (para ver qué claves lleva y cuáles no). */
function peticionRecibida(redactarBorrador: ReturnType<typeof vi.fn<Redactor>>): unknown {
  expect(redactarBorrador).toHaveBeenCalledTimes(1);
  return redactarBorrador.mock.calls[0]?.[0];
}

/** El `#aviso-del-borrador` de `GET /material?dominio=<dominio>`: lo que hay entre la cabecera y el bloque del material. */
function avisoDe(peticion: PeticionDePantalla, dominio: string): string {
  const [, resto = ''] = cuerpoDelDominio(pantalla, peticion, dominio).split('<h1>Material</h1>');
  return resto.split('<section class="bloque" aria-labelledby="titulo-material">')[0] ?? '';
}

/** El aviso vacío: el contenedor siempre existe y es una región viva, aunque no haya nada que decir. */
const AVISO_VACIO = '<div id="aviso-del-borrador" role="status"></div>';

/** Cede el turno hasta que se hayan atendido todas las promesas que ya están resueltas. */
const esperar = (): Promise<void> => new Promise((resolver) => setTimeout(resolver));

describe('redactarEnSegundoPlano con un trozo', () => {
  // @MATE-2.19
  it('pasa tal cual desde y hasta a redactarBorrador', async () => {
    const { peticion, redactarBorrador } = conRedactor();
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'trozo-con', documento: 'a.pdf', desde: 21, hasta: 30 });
    await esperar();
    expect(peticionRecibida(redactarBorrador)).toStrictEqual({
      dominio: 'trozo-con',
      documento: 'a.pdf',
      desde: 21,
      hasta: 30,
    });
  });

  it('sin desde ni hasta no añade esas claves', async () => {
    const { peticion, redactarBorrador } = conRedactor();
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'trozo-sin', documento: 'a.pdf' });
    await esperar();
    expect(peticionRecibida(redactarBorrador)).toStrictEqual({ dominio: 'trozo-sin', documento: 'a.pdf' });
  });
});

describe('POST /material/redactar con desde y hasta', () => {
  const enviar = (peticion: PeticionDePantalla): Promise<string> => enviarAccion(pantalla, RUTA_DE_REDACTAR, peticion);

  /** Manda el formulario con `campos` y devuelve lo que recibió `redactarBorrador`, una vez asentada la redacción. */
  async function recibidoCon(dominio: string, campos: Record<string, string>): Promise<unknown> {
    const { peticion, redactarBorrador } = conRedactor();
    await enviar(conFormulario(peticion, { dominio, documento: 'a.pdf', ...campos }));
    await esperar();
    return peticionRecibida(redactarBorrador);
  }

  // @MATE-2.33
  it('manda desde y hasta como números', async () => {
    const recibido = await recibidoCon('post-ambos', { desde: '21', hasta: '30' });
    expect(recibido).toStrictEqual({ dominio: 'post-ambos', documento: 'a.pdf', desde: 21, hasta: 30 });
  });

  it.each([
    ['cadenas vacías', 'post-vacios', ''],
    ['solo espacios', 'post-espacios-solos', '   '],
  ])('con desde y hasta como %s no manda las claves', async (_caso, dominio, texto) => {
    const recibido = await recibidoCon(dominio, { desde: texto, hasta: texto });
    expect(recibido).toStrictEqual({ dominio, documento: 'a.pdf' });
  });

  it('sin los campos en el formulario no manda las claves', async () => {
    const recibido = await recibidoCon('post-ausentes', {});
    expect(recibido).toStrictEqual({ dominio: 'post-ausentes', documento: 'a.pdf' });
  });

  it('con solo desde manda solo desde', async () => {
    const recibido = await recibidoCon('post-desde', { desde: '21', hasta: '' });
    expect(recibido).toStrictEqual({ dominio: 'post-desde', documento: 'a.pdf', desde: 21 });
  });

  it('con solo hasta manda solo hasta', async () => {
    const recibido = await recibidoCon('post-hasta', { desde: '  ', hasta: '30' });
    expect(recibido).toStrictEqual({ dominio: 'post-hasta', documento: 'a.pdf', hasta: 30 });
  });

  it('con un texto que no es número manda NaN y no lanza: la aplicación lo rechaza', async () => {
    const { peticion, redactarBorrador } = conRedactor();
    await expect(
      enviar(conFormulario(peticion, { dominio: 'post-texto', documento: 'a.pdf', desde: 'abc' })),
    ).resolves.toBe('/material?dominio=post-texto');
    await esperar();
    const recibido = peticionRecibida(redactarBorrador) as { desde?: number };
    expect(recibido.desde).toBeNaN();
    expect(Object.keys(recibido)).toStrictEqual(['dominio', 'documento', 'desde']);
  });

  it('recorta los espacios de alrededor: « 5 » llega como 5', async () => {
    const recibido = await recibidoCon('post-espacios', { desde: '  5 ', hasta: ' 9  ' });
    expect(recibido).toStrictEqual({ dominio: 'post-espacios', documento: 'a.pdf', desde: 5, hasta: 9 });
  });

  it('un documento que no está en el material no redacta aunque lleve desde y hasta', async () => {
    const { peticion, redactarBorrador } = conRedactor();
    const destino = await enviar(
      conFormulario(peticion, { dominio: 'post-ajeno', documento: 'otro.pdf', desde: '21', hasta: '30' }),
    );
    expect(destino).toBe('/material?dominio=post-ajeno');
    expect(redactarBorrador).not.toHaveBeenCalled();
    expect(avisoDe(peticion, 'post-ajeno')).toBe(AVISO_VACIO);
  });

  // @MATE-2.21
  it.each([
    [
      'trozo-demasiado-grande',
      'Son demasiadas páginas: el máximo es de 20 páginas por borrador.',
      'Son demasiadas páginas: el máximo es de 20 páginas por borrador.',
    ],
    ['trozo-con-marcas', 'La página <1> & «2» no existe.', 'La página &lt;1&gt; &amp; «2» no existe.'],
  ])(
    'si la aplicación rechaza el trozo (%s), el aviso es el fallo con su motivo, escapado',
    async (dominio, motivo, html) => {
      const { peticion } = conRedactor(rechazarElCampo('hasta', motivo));
      await enviar(conFormulario(peticion, { dominio, documento: 'a.pdf', desde: '1', hasta: '99' }));
      await esperar();
      expect(avisoDe(peticion, dominio)).toBe(
        '<div id="aviso-del-borrador" role="status">' +
          '<section class="bloque bloque--limon" aria-labelledby="titulo-borrador">' +
          `<h2 id="titulo-borrador">Borrador de ${dominio}</h2><p>${html}</p></section></div>`,
      );
    },
  );
});
