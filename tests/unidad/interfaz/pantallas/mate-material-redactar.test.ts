import { describe, expect, it, vi } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { LimiteDeUsoDeLaIa } from '../../../../src/aplicacion/mate/limite-de-uso.ts';
import type { BorradorRedactado } from '../../../../src/aplicacion/mate/material.ts';
import { pantalla, redactarEnSegundoPlano, textoDelFallo } from '../../../../src/interfaz/pantallas/mate-material.ts';
import {
  RUTA_DE_REDACTAR,
  TEXTO_DEL_FALLO,
  TEXTO_DEL_LIMITE,
} from '../../../../src/interfaz/pantallas/material/vista.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { conCasos, conFormulario, cuerpoDelDominio, enviarAccion, peticionEmparejada } from './peticion-de-prueba.ts';

// Redactar un borrador en segundo plano (PANT, `pant-pantallas-material`, decisiones 6 y 7). La memoria de las
// redacciones es del módulo y va por dominio: cada prueba usa el suyo, y lo que ve la persona se lee del aviso de la página.

const BORRADOR: Resultado<BorradorRedactado> = aceptar({ apartadas: [] });

/** Una petición cuyo material es `documentos` y cuyo `redactarBorrador` es `redactar`, que la prueba controla. */
function conRedactor(
  redactar: () => Promise<Resultado<BorradorRedactado>>,
  documentos: readonly string[] = ['a.pdf', 'b.pdf'],
): { readonly peticion: PeticionDePantalla; readonly redactarBorrador: ReturnType<typeof vi.fn> } {
  const redactarBorrador = vi.fn(redactar);
  const listarMaterial = () => aceptar(documentos);
  const documentosDeMaterial = () => aceptar(documentos.map((documento) => ({ documento })));
  const casos = { redactarBorrador, listarMaterial, documentosDeMaterial };
  return { peticion: conCasos(peticionEmparejada(), casos), redactarBorrador };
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

/** Una promesa que la prueba resuelve a mano, para ver qué pasa mientras la redacción sigue en marcha. */
function pendiente(): {
  readonly promesa: Promise<Resultado<BorradorRedactado>>;
  readonly terminar: (r: Resultado<BorradorRedactado>) => void;
  readonly fallar: (e: unknown) => void;
} {
  let terminar: (r: Resultado<BorradorRedactado>) => void = () => undefined;
  let fallar: (e: unknown) => void = () => undefined;
  const promesa = new Promise<Resultado<BorradorRedactado>>((resolver, rechazarla) => {
    terminar = resolver;
    fallar = rechazarla;
  });
  return { promesa, terminar, fallar };
}

describe('textoDelFallo', () => {
  it('con LimiteDeUsoDeLaIa es el texto del límite', () => {
    expect(textoDelFallo(new LimiteDeUsoDeLaIa())).toBe(TEXTO_DEL_LIMITE);
  });

  it.each([
    ['un Error corriente', new Error('lo que escribió claude')],
    ['un Error que lleva el límite en su causa', new Error('x', { cause: new LimiteDeUsoDeLaIa() })],
    ['un texto', 'Claude Code ha llegado a su límite de uso.'],
    ['undefined', undefined],
  ])('con %s es el texto general, sin su mensaje', (_caso, error) => {
    expect(textoDelFallo(error)).toBe(TEXTO_DEL_FALLO);
  });
});

describe('redactarEnSegundoPlano', () => {
  it('lanza la redacción del documento y devuelve enseguida, con el aviso en «redactando»', () => {
    const { peticion, redactarBorrador } = conRedactor(() => pendiente().promesa);
    // La promesa de la IA no se resuelve nunca: si la llamada la esperara, la prueba no acabaría.
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-uno', documento: 'a.pdf' });
    expect(redactarBorrador).toHaveBeenCalledExactlyOnceWith({ dominio: 'redacta-uno', documento: 'a.pdf' });
    expect(avisoDe(peticion, 'redacta-uno')).toBe(
      '<div id="aviso-del-borrador" role="status" data-sondear>' +
        '<section class="bloque bloque--limon" aria-labelledby="titulo-borrador">' +
        '<h2 id="titulo-borrador">Borrador de redacta-uno</h2><p>Redactando el borrador…</p></section></div>',
    );
  });

  it('si la aplicación acepta, se borra el apunte: el aviso lo decide el borrador guardado', async () => {
    const espera = pendiente();
    const { peticion } = conRedactor(() => espera.promesa);
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-bien', documento: 'a.pdf' });
    espera.terminar(BORRADOR);
    await esperar();
    expect(avisoDe(peticion, 'redacta-bien')).toBe(AVISO_VACIO);
  });

  it('con piezas en el borrador guardado, el aviso pasa a pendiente de revisar', async () => {
    const espera = pendiente();
    const { peticion } = conRedactor(() => espera.promesa);
    const revisada = conCasos(peticion, {
      abrirRevision: () =>
        aceptar({ grupos: [{ piezas: [{ id: 'I1', tipo: 'item', marcas: [], reservado: false }] }], avisos: [] }),
    });
    redactarEnSegundoPlano(revisada.aplicacion, { dominio: 'redacta-pieza', documento: 'a.pdf' });
    expect(avisoDe(revisada, 'redacta-pieza')).toContain('Redactando el borrador…');
    espera.terminar(BORRADOR);
    await esperar();
    expect(avisoDe(revisada, 'redacta-pieza')).toContain('<p>Tiene piezas pendientes de revisar.</p>');
  });

  it('si la aplicación rechaza, queda un fallo con su motivo, escapado y sin data-sondear', async () => {
    const { peticion } = conRedactor(() => Promise.resolve(rechazar('No hay <IA> configurada.')));
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-sin-ia', documento: 'a.pdf' });
    await esperar();
    expect(avisoDe(peticion, 'redacta-sin-ia')).toBe(
      '<div id="aviso-del-borrador" role="status">' +
        '<section class="bloque bloque--limon" aria-labelledby="titulo-borrador">' +
        '<h2 id="titulo-borrador">Borrador de redacta-sin-ia</h2><p>No hay &lt;IA&gt; configurada.</p></section></div>',
    );
  });

  it('si la promesa rechaza con LimiteDeUsoDeLaIa, el fallo es el texto del límite', async () => {
    const { peticion } = conRedactor(() => Promise.reject(new LimiteDeUsoDeLaIa()));
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-limite', documento: 'a.pdf' });
    await esperar();
    expect(avisoDe(peticion, 'redacta-limite')).toContain(`<p>${TEXTO_DEL_LIMITE}</p>`);
  });

  it('si la promesa rechaza con otro error, el fallo es el texto general y no filtra el mensaje', async () => {
    const { peticion } = conRedactor(() => Promise.reject(new Error('salida secreta de claude')));
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-error', documento: 'a.pdf' });
    await esperar();
    expect(avisoDe(peticion, 'redacta-error')).toContain(`<p>${TEXTO_DEL_FALLO}</p>`);
    expect(avisoDe(peticion, 'redacta-error')).not.toContain('secreta');
  });

  it('si redactarBorrador lanza sin devolver promesa, no lanza y queda el fallo', async () => {
    const { peticion } = conRedactor(() => {
      throw new Error('salida secreta de claude');
    });
    expect(() => {
      redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-lanza', documento: 'a.pdf' });
    }).not.toThrow();
    await esperar();
    expect(avisoDe(peticion, 'redacta-lanza')).toContain(`<p>${TEXTO_DEL_FALLO}</p>`);
  });

  it('con una redacción en marcha, otra orden del mismo dominio no la lanza dos veces', async () => {
    const espera = pendiente();
    const { peticion, redactarBorrador } = conRedactor(() => espera.promesa);
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-doble', documento: 'a.pdf' });
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-doble', documento: 'b.pdf' });
    expect(redactarBorrador).toHaveBeenCalledTimes(1);
    espera.terminar(BORRADOR);
    await esperar();
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-doble', documento: 'b.pdf' });
    expect(redactarBorrador).toHaveBeenCalledTimes(2);
  });

  it('cada dominio tiene su redacción', () => {
    const { peticion, redactarBorrador } = conRedactor(() => pendiente().promesa);
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-x', documento: 'a.pdf' });
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-y', documento: 'a.pdf' });
    expect(redactarBorrador).toHaveBeenCalledTimes(2);
    expect(avisoDe(peticion, 'redacta-z')).toBe(AVISO_VACIO);
  });

  it('tras un fallo, un nuevo intento vuelve a «redactando»', async () => {
    const espera = pendiente();
    let intentos = 0;
    const { peticion, redactarBorrador } = conRedactor(() =>
      intentos++ === 0 ? Promise.reject(new Error('x')) : espera.promesa,
    );
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-otra-vez', documento: 'a.pdf' });
    await esperar();
    expect(avisoDe(peticion, 'redacta-otra-vez')).toContain(TEXTO_DEL_FALLO);
    redactarEnSegundoPlano(peticion.aplicacion, { dominio: 'redacta-otra-vez', documento: 'a.pdf' });
    expect(redactarBorrador).toHaveBeenCalledTimes(2);
    expect(avisoDe(peticion, 'redacta-otra-vez')).toContain('Redactando el borrador…');
    expect(avisoDe(peticion, 'redacta-otra-vez')).not.toContain(TEXTO_DEL_FALLO);
  });
});

describe('POST /material/redactar', () => {
  const enviar = (peticion: PeticionDePantalla): Promise<string> => enviarAccion(pantalla, RUTA_DE_REDACTAR, peticion);

  it('lanza la redacción del documento elegido y redirige al dominio sin esperarla', async () => {
    const { peticion, redactarBorrador } = conRedactor(() => pendiente().promesa);
    const destino = await enviar(conFormulario(peticion, { dominio: 'accion-uno', documento: 'b.pdf' }));
    expect(destino).toBe('/material?dominio=accion-uno');
    expect(redactarBorrador).toHaveBeenCalledExactlyOnceWith({ dominio: 'accion-uno', documento: 'b.pdf' });
    expect(avisoDe(peticion, 'accion-uno')).toContain('Redactando el borrador…');
  });

  it.each([['otro.pdf'], ['']])('el documento «%s», que no está en el material, no se redacta', async (documento) => {
    const { peticion, redactarBorrador } = conRedactor(() => pendiente().promesa);
    const destino = await enviar(conFormulario(peticion, { dominio: 'accion-dos', documento }));
    expect(destino).toBe('/material?dominio=accion-dos');
    expect(redactarBorrador).not.toHaveBeenCalled();
    expect(avisoDe(peticion, 'accion-dos')).toBe(AVISO_VACIO);
  });

  it('sin el campo documento tampoco redacta', async () => {
    const { peticion, redactarBorrador } = conRedactor(() => pendiente().promesa);
    await enviar(conFormulario(peticion, { dominio: 'accion-tres' }));
    expect(redactarBorrador).not.toHaveBeenCalled();
  });

  it('si el material del dominio no se puede listar, no redacta', async () => {
    const { peticion, redactarBorrador } = conRedactor(() => pendiente().promesa);
    const sinLista = conCasos(peticion, { listarMaterial: () => rechazar('no hay lista') });
    await enviar(conFormulario(sinLista, { dominio: 'accion-cuatro', documento: 'a.pdf' }));
    expect(redactarBorrador).not.toHaveBeenCalled();
  });
});
