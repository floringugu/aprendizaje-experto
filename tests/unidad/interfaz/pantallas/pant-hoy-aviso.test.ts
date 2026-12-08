import { describe, expect, it } from 'vitest';
import { TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import type { DominioDeHoy } from '../../../../src/aplicacion/pant/pantallas.ts';
import { bloqueDeLaTarjeta } from '../../../../src/interfaz/render/bloque-de-la-tarjeta.ts';
import { cuerpoDelBloqueDelAviso } from '../../../../src/interfaz/render/bloque-del-aviso.ts';
import { cuerpoDeHoy, pantalla } from '../../../../src/interfaz/pantallas/pant-hoy.ts';
import { paginaSincrona, peticionEmparejada } from './peticion-de-prueba.ts';
import { TEMA_BASE } from '../../aplicacion/pant/tema-de-prueba.ts';

// El aviso y la tarjeta de los rangos en Hoy (@PANT-9.1, @PANT-12.1): los dos bloques de la primera vez, uno detrás del otro.

// Un dominio cualquiera: lo que importa aquí son los bloques que van delante de él.
const DOMINIO: DominioDeHoy = { dominio: 'ficticio', estado: 'diagnostico_pendiente' };

describe('el aviso en Hoy (@PANT-9.1)', () => {
  const AVISO = cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO);

  it('sin `aviso` en el modelo no hay bloque del aviso ni su texto (@PANT-9.3)', () => {
    expect(cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [DOMINIO] })).not.toContain(TEXTO_DEL_AVISO);
    expect(cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [DOMINIO] })).not.toContain('titulo-aviso');
  });

  it('con `aviso` va justo detrás del <h1>, antes de los dominios', () => {
    const html = cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [DOMINIO], aviso: TEXTO_DEL_AVISO });
    expect(html.startsWith(`<main class="pantalla"><h1>Hoy</h1>${AVISO}<section`)).toBe(true);
    expect(html.indexOf('titulo-aviso')).toBeLessThan(html.indexOf('dominio-0'));
  });

  it('sin dominios, va antes de «Aún no hay ningún dominio…»', () => {
    const html = cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [], aviso: TEXTO_DEL_AVISO });
    expect(html).toBe(
      `<main class="pantalla"><h1>Hoy</h1>${AVISO}<p>Aún no hay ningún dominio: añade tu material en la pestaña Material.</p></main>`,
    );
  });

  it('el texto va escapado', () => {
    const html = cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [], aviso: '<u>x</u>' });
    expect(html).toContain('<p>&lt;u&gt;x&lt;/u&gt;</p>');
  });

  it('la página de la primera petición lleva el aviso y la tarjeta, y la siguiente no (@PANT-9.1, @PANT-9.3, @PANT-12.1, @PANT-12.3)', () => {
    const peticion = peticionEmparejada();
    const cuerpos = [1, 2].map(() => {
      const resultado = paginaSincrona(pantalla, peticion);
      return resultado.ok ? resultado.valor.cuerpo : '';
    });
    expect(cuerpos[0]).toContain(AVISO);
    expect(cuerpos[1]).not.toContain(TEXTO_DEL_AVISO);
    expect(cuerpos[0]).toContain('titulo-rangos');
    expect(cuerpos[1]).not.toContain('titulo-rangos');
  });
});

describe('la tarjeta de los rangos en Hoy (@PANT-12.1)', () => {
  const TEXTO = 'Cada objetivo tiene un rango.';
  const TARJETA = bloqueDeLaTarjeta(TEXTO);

  it('sin `tarjetaDeRangos` en el modelo no hay bloque de la tarjeta (@PANT-12.3)', () => {
    expect(cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [DOMINIO] })).not.toContain('titulo-rangos');
  });

  it('con `tarjetaDeRangos` va justo detrás del aviso y antes de los dominios', () => {
    const html = cuerpoDeHoy({
      pantalla: 'hoy',
      tema: TEMA_BASE,
      dominios: [DOMINIO],
      aviso: TEXTO_DEL_AVISO,
      tarjetaDeRangos: TEXTO,
    });
    expect(
      html.startsWith(
        `<main class="pantalla"><h1>Hoy</h1>${cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO)}${TARJETA}<section`,
      ),
    ).toBe(true);
  });

  it('sin aviso, va justo detrás del <h1>', () => {
    const html = cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [DOMINIO], tarjetaDeRangos: TEXTO });
    expect(html.startsWith(`<main class="pantalla"><h1>Hoy</h1>${TARJETA}<section`)).toBe(true);
  });

  it('sin dominios, va antes de «Aún no hay ningún dominio…»', () => {
    const html = cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [], tarjetaDeRangos: TEXTO });
    expect(html).toBe(
      `<main class="pantalla"><h1>Hoy</h1>${TARJETA}<p>Aún no hay ningún dominio: añade tu material en la pestaña Material.</p></main>`,
    );
  });

  it('el bloque no lleva botón: no hay nada que aceptar (@PANT-12.2)', () => {
    expect(TARJETA).not.toContain('<button');
  });
});
