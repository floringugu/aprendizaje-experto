import { describe, expect, it, vi } from 'vitest';
import { aceptar, rechazar, rechazarPorCausa } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { MaterialAnadido } from '../../../../src/aplicacion/mate/material.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-material.ts';
import { RUTA_DE_LA_URL, RUTA_DE_REDACTAR, RUTA_DE_SUBIR } from '../../../../src/interfaz/pantallas/material/vista.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { conCasos, conFormulario, cuerpoDelDominio, enviarAccion, peticionEmparejada } from './peticion-de-prueba.ts';

// Las acciones de subir un fichero y de añadir una página (PANT, `pant-pantallas-material`): qué reciben de
// `anadirMaterial`, qué guarda la pantalla para el `GET` siguiente y adónde redirigen. La memoria de los resultados es
// del módulo y va por dominio: cada prueba usa el suyo.

const FICHERO = { nombre: 'apuntes.pdf', bytes: new Uint8Array([1, 2, 3]) };

/** Corre la acción de la ruta y devuelve adónde redirige. */
const enviar = (ruta: string, peticion: PeticionDePantalla): Promise<string> => enviarAccion(pantalla, ruta, peticion);

/** El cuerpo de `GET /material?dominio=<dominio>`. */
const cuerpoDe = (peticion: PeticionDePantalla, dominio: string): string =>
  cuerpoDelDominio(pantalla, peticion, dominio);

/** Una petición cuyo `anadirMaterial` devuelve siempre `resultado`; `anadirMaterial` es el espía para ver cómo se llamó. */
function conResultado(resultado: Resultado<MaterialAnadido>): {
  readonly peticion: PeticionDePantalla;
  readonly anadirMaterial: ReturnType<typeof vi.fn>;
} {
  const anadirMaterial = vi.fn(() => Promise.resolve(resultado));
  return { peticion: conCasos(peticionEmparejada(), { anadirMaterial }), anadirMaterial };
}

describe('POST /material/subir', () => {
  // @MATE-1.7
  it('manda el fichero a anadirMaterial, redirige al dominio y la página dice lo añadido y las páginas sin texto', async () => {
    const { peticion, anadirMaterial } = conResultado(aceptar({ paginasSinTexto: [2, 5, 7] }));
    const destino = await enviar(
      RUTA_DE_SUBIR,
      conFormulario(peticion, { dominio: 'subir-bien' }, { fichero: FICHERO }),
    );
    expect(destino).toBe('/material?dominio=subir-bien#anadido');
    expect(anadirMaterial).toHaveBeenCalledExactlyOnceWith({ dominio: 'subir-bien', ...FICHERO });
    const cuerpo = cuerpoDe(peticion, 'subir-bien');
    expect(cuerpo).toContain('<p role="status" id="anadido" tabindex="-1">Se ha añadido «apuntes.pdf».</p>');
    expect(cuerpo).toContain('<p>Las páginas 2, 5 y 7 no tienen texto.</p>');
  });

  it('un rechazo de la aplicación queda en el campo del fichero, con su motivo', async () => {
    const { peticion } = conResultado(rechazar('Solo se admiten PDF, PPTX y DOCX.'));
    const destino = await enviar(
      RUTA_DE_SUBIR,
      conFormulario(peticion, { dominio: 'subir-mal' }, { fichero: FICHERO }),
    );
    expect(destino).toBe('/material?dominio=subir-mal#error-fichero');
    const cuerpo = cuerpoDe(peticion, 'subir-mal');
    expect(cuerpo).toContain(
      '<p class="campo__error" id="error-fichero" tabindex="-1">Solo se admiten PDF, PPTX y DOCX.</p>',
    );
    expect(cuerpo).not.toContain('error-direccion');
  });

  it('el rechazo de un fichero de otro tipo no habla de URL en el campo del fichero', async () => {
    const { peticion } = conResultado(rechazarPorCausa('tipo_no_admitido', 'Solo se admiten PDF, PPTX, DOCX y URL.'));
    await enviar(RUTA_DE_SUBIR, conFormulario(peticion, { dominio: 'subir-tipo' }, { fichero: FICHERO }));
    const cuerpo = cuerpoDe(peticion, 'subir-tipo');
    expect(cuerpo).toContain('id="error-fichero" tabindex="-1">Solo se admiten PDF, PPTX y DOCX.</p>');
    expect(cuerpo).not.toContain('y URL');
  });

  it('sin fichero no llama a la aplicación y dice «Elige un fichero.»', async () => {
    const { peticion, anadirMaterial } = conResultado(aceptar({ paginasSinTexto: [] }));
    const destino = await enviar(RUTA_DE_SUBIR, conFormulario(peticion, { dominio: 'subir-nada' }));
    expect(destino).toBe('/material?dominio=subir-nada#error-fichero');
    expect(anadirMaterial).not.toHaveBeenCalled();
    expect(cuerpoDe(peticion, 'subir-nada')).toContain(
      '<p class="campo__error" id="error-fichero" tabindex="-1">Elige un fichero.</p>',
    );
  });

  it('el resultado sale una vez: pedir la página lo gasta y recargar ya no lo enseña', async () => {
    const { peticion } = conResultado(aceptar({ paginasSinTexto: [] }));
    await enviar(RUTA_DE_SUBIR, conFormulario(peticion, { dominio: 'subir-dos' }, { fichero: FICHERO }));
    expect(cuerpoDe(peticion, 'subir-dos')).toContain('Se ha añadido «apuntes.pdf».');
    expect(cuerpoDe(peticion, 'subir-dos')).not.toContain('Se ha añadido');
  });

  it('un rechazo tampoco reaparece al recargar', async () => {
    const { peticion } = conResultado(rechazar('No vale.'));
    await enviar(RUTA_DE_SUBIR, conFormulario(peticion, { dominio: 'subir-recarga' }, { fichero: FICHERO }));
    expect(cuerpoDe(peticion, 'subir-recarga')).toContain('No vale.');
    expect(cuerpoDe(peticion, 'subir-recarga')).not.toContain('No vale.');
  });

  it('el siguiente intento del mismo origen sustituye al anterior', async () => {
    const { peticion } = conResultado(aceptar({ paginasSinTexto: [] }));
    await enviar(RUTA_DE_SUBIR, conFormulario(peticion, { dominio: 'subir-tres' }, { fichero: FICHERO }));
    await enviar(RUTA_DE_SUBIR, conFormulario(peticion, { dominio: 'subir-tres' }));
    const cuerpo = cuerpoDe(peticion, 'subir-tres');
    expect(cuerpo).not.toContain('Se ha añadido');
    expect(cuerpo).toContain('Elige un fichero.');
  });

  it('el rechazo de la URL sigue ahí, con lo escrito, si luego se sube un fichero', async () => {
    const anadirMaterial = vi.fn((peticionDeMaterial: { readonly dominio: string }) =>
      Promise.resolve(
        'url' in peticionDeMaterial ? rechazar('La página no tiene texto.') : aceptar({ paginasSinTexto: [] }),
      ),
    );
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    await enviar(RUTA_DE_LA_URL, conFormulario(peticion, { dominio: 'subir-url', url: 'https://e.org/x' }));
    await enviar(RUTA_DE_SUBIR, conFormulario(peticion, { dominio: 'subir-url' }, { fichero: FICHERO }));
    const cuerpo = cuerpoDe(peticion, 'subir-url');
    expect(cuerpo).toContain('Se ha añadido «apuntes.pdf».');
    expect(cuerpo).toContain('La página no tiene texto.');
    expect(cuerpo).toContain('value="https://e.org/x"');
  });

  it('el resultado de un dominio no sale en la página de otro', async () => {
    const { peticion } = conResultado(aceptar({ paginasSinTexto: [] }));
    await enviar(RUTA_DE_SUBIR, conFormulario(peticion, { dominio: 'subir-uno' }, { fichero: FICHERO }));
    expect(cuerpoDe(peticion, 'subir-otro')).not.toContain('Se ha añadido');
  });
});

describe('POST /material/url', () => {
  it('manda la dirección, sin los espacios de los lados, y la página dice que se añadió', async () => {
    const { peticion, anadirMaterial } = conResultado(aceptar({ paginasSinTexto: [] }));
    const destino = await enviar(
      RUTA_DE_LA_URL,
      conFormulario(peticion, { dominio: 'url-bien', url: '  https://ejemplo.org/tema3 \n' }),
    );
    expect(destino).toBe('/material?dominio=url-bien#anadido');
    expect(anadirMaterial).toHaveBeenCalledExactlyOnceWith({ dominio: 'url-bien', url: 'https://ejemplo.org/tema3' });
    expect(cuerpoDe(peticion, 'url-bien')).toContain(
      '<p role="status" id="anadido" tabindex="-1">Se ha añadido «https://ejemplo.org/tema3».</p>',
    );
  });

  it('un rechazo queda en el campo de la dirección, que conserva lo escrito', async () => {
    const { peticion } = conResultado(rechazar('La página no tiene texto: no se ha añadido.'));
    const destino = await enviar(
      RUTA_DE_LA_URL,
      conFormulario(peticion, { dominio: 'url-mal', url: 'https://e.org/x' }),
    );
    expect(destino).toBe('/material?dominio=url-mal#error-direccion');
    const cuerpo = cuerpoDe(peticion, 'url-mal');
    expect(cuerpo).toContain(
      'inputmode="url" autocomplete="off" spellcheck="false" value="https://e.org/x" required aria-invalid="true"',
    );
    expect(cuerpo).toContain(
      '<p class="campo__error" id="error-direccion" tabindex="-1">La página no tiene texto: no se ha añadido.</p>',
    );
    expect(cuerpo).not.toContain('error-fichero');
  });

  it.each([
    ['', 'sin campo'],
    ['   ', 'solo espacios'],
  ])('una dirección vacía (%j, %s) no llama a la aplicación y pide que se escriba', async (url) => {
    const { peticion, anadirMaterial } = conResultado(aceptar({ paginasSinTexto: [] }));
    const destino = await enviar(RUTA_DE_LA_URL, conFormulario(peticion, { dominio: 'url-nada', url }));
    expect(destino).toBe('/material?dominio=url-nada#error-direccion');
    expect(anadirMaterial).not.toHaveBeenCalled();
    expect(cuerpoDe(peticion, 'url-nada')).toContain(
      '<p class="campo__error" id="error-direccion" tabindex="-1">Escribe la dirección de una página.</p>',
    );
  });

  it('sin el campo url tampoco llama a la aplicación', async () => {
    const { peticion, anadirMaterial } = conResultado(aceptar({ paginasSinTexto: [] }));
    await enviar(RUTA_DE_LA_URL, conFormulario(peticion, { dominio: 'url-sin-campo' }));
    expect(anadirMaterial).not.toHaveBeenCalled();
  });
});

describe('una acción con un dominio que no vale', () => {
  const REDACTAR = { documento: 'a.pdf' };
  it.each([
    [RUTA_DE_SUBIR, 'subir'],
    [RUTA_DE_LA_URL, 'url'],
    [RUTA_DE_REDACTAR, 'redactar'],
  ])('%s (%s) redirige a /material sin hacer nada', async (ruta) => {
    const anadirMaterial = vi.fn(() => Promise.resolve(aceptar({ paginasSinTexto: [] })));
    const redactarBorrador = vi.fn(() => Promise.resolve(aceptar({ apartadas: [] })));
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial, redactarBorrador });
    for (const dominio of ['', '../otro', 'Mayusculas']) {
      const campos = { dominio, url: 'https://e.org', ...REDACTAR };
      expect(await enviar(ruta, conFormulario(peticion, campos, { fichero: FICHERO }))).toBe('/material');
    }
    expect(await enviar(ruta, conFormulario(peticion, REDACTAR, { fichero: FICHERO }))).toBe('/material');
    expect(anadirMaterial).not.toHaveBeenCalled();
    expect(redactarBorrador).not.toHaveBeenCalled();
  });
});
