import { describe, expect, it } from 'vitest';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/pant-ajustes.ts';
import { hojaDelTema } from '../../../../src/interfaz/render/hoja-de-tema.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { enviarAccion, peticionEmparejada } from './peticion-de-prueba.ts';

// El tema elegido en Ajustes (PANT-4): la acción que lo elige y la hoja de un tema personal. El bloque se prueba en
// `ajustes/bloque-del-tema.test.ts` y la página de Ajustes, en `pant-ajustes.test.ts`.

describe('la acción POST /ajustes/elegir-tema (@PANT-4.3, @PANT-4.5)', () => {
  /** Envía el formulario del selector y devuelve la ruta a la que redirige. */
  async function elegir(peticion: PeticionDePantalla, formulario: string): Promise<string> {
    const ruta = await enviarAccion(pantalla, '/ajustes/elegir-tema', {
      ...peticion,
      parametros: new URLSearchParams(formulario),
    });
    return ruta;
  }

  it('elige el tema que trae tema-elegido y redirige a /ajustes', async () => {
    const peticion = peticionEmparejada();
    expect(await elegir(peticion, 'tema-elegido=Mar')).toBe('/ajustes');
    expect(peticion.aplicacion.consultarTemaElegido().nombre).toBe('Mar');
  });

  it('elige un tema personal ya guardado', async () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.guardarTemaPersonal({
      nombre: 'Bosque',
      borrador: { ...borradorDeFabrica('Mar'), acento: '#1d6a4f' },
    });
    expect(await elegir(peticion, 'tema-elegido=Bosque')).toBe('/ajustes');
    expect(peticion.aplicacion.consultarTemaElegido()).toMatchObject({ nombre: 'Bosque', personal: true });
  });

  it.each(['tema-elegido=Inexistente', 'tema-elegido=', 'otro=Mar', ''])(
    'con un formulario que no elige un tema que exista (%j) no cambia el elegido y redirige a /ajustes',
    async (formulario) => {
      const peticion = peticionEmparejada();
      peticion.aplicacion.elegirTema({ nombre: 'Prado' });
      expect(await elegir(peticion, formulario)).toBe('/ajustes');
      expect(peticion.aplicacion.consultarTemaElegido().nombre).toBe('Prado');
    },
  );

  it('no toca el modo ni la vibración', async () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.cambiarPreferencias({ tema: 'oscuro', vibracion: false });
    await elegir(peticion, 'tema-elegido=Arcilla');
    expect(peticion.aplicacion.consultarPreferencias()).toEqual({ tema: 'oscuro', vibracion: false });
  });
});

describe('el recurso /tema.css (@PANT-4.3, @PANT-4.5)', () => {
  const recurso = pantalla.recursos?.['/tema.css'];

  /** El recurso de la hoja con la petición dada, en el tipo que devuelve. */
  function pedirLaHoja(peticion: PeticionDePantalla) {
    if (recurso === undefined) {
      throw new Error('Ajustes no tiene el recurso /tema.css');
    }
    return recurso(peticion);
  }

  it('es un recurso de la pantalla de Ajustes, el único', () => {
    expect(Object.keys(pantalla.recursos ?? {})).toEqual(['/tema.css']);
  });

  it('con un tema de fábrica da una hoja vacía, como text/css', () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.elegirTema({ nombre: 'Mar' });
    expect(pedirLaHoja(peticion)).toStrictEqual({
      ok: true,
      valor: { tipo: 'text/css; charset=utf-8', cuerpo: '' },
    });
  });

  it('con un tema personal elegido da la hoja de sus colores', () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.guardarTemaPersonal({
      nombre: 'Bosque',
      borrador: { ...borradorDeFabrica('Mar'), acento: '#1d6a4f' },
    });
    peticion.aplicacion.elegirTema({ nombre: 'Bosque' });
    const tema = peticion.aplicacion.consultarTemaElegido();
    const hoja = pedirLaHoja(peticion);
    expect(hoja).toStrictEqual({ ok: true, valor: { tipo: 'text/css; charset=utf-8', cuerpo: hojaDelTema(tema) } });
    expect(hojaDelTema(tema).startsWith(':root{--papel: light-dark(')).toBe(true);
  });
});
