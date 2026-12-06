import { describe, expect, it } from 'vitest';
import { apuntarDominio } from '../../../../../src/aplicacion/mate/indice-de-dominios.ts';
import type { DominioDeHoy } from '../../../../../src/aplicacion/pant/pantallas.ts';
import { TEXTO_DEL_AVISO } from '../../../../../src/aplicacion/pant/aviso.ts';
import { dominiosDeHoy } from '../../../../../src/interfaz/pantallas/material/dominios-de-hoy.ts';
import type { PeticionDePantalla } from '../../../../../src/interfaz/render/pantalla-web.ts';
import { ficherosEnMemoria } from '../../../aplicacion/comun/ficheros-en-memoria.ts';
import {
  conModelo,
  DOMINIO_DE_PRUEBA,
  escribirDominioDePrueba,
  peticionConFicheros,
  peticionEmparejada,
  peticionSinEmparejar,
} from '../peticion-de-prueba.ts';
import { SELECTOR_NUEVO, TEMA_BASE } from '../../../aplicacion/pant/tema-de-prueba.ts';

// Los dominios de Material con lo que se puede descargar de cada uno (MATE-9, @MATE-9.13): salen del modelo de Hoy.

const EN_CURSO: DominioDeHoy = {
  dominio: 'avanzado',
  estado: 'en_curso',
  fase: 'novato',
  objetivos: [],
  repasosPendientes: false,
};
const PENDIENTE: DominioDeHoy = { dominio: 'pendiente', estado: 'diagnostico_pendiente' };
const ROTO: DominioDeHoy = {
  dominio: 'roto',
  estado: 'no_se_puede_abrir',
  motivo: 'El contenido no cumple el formato.',
};

/** La misma petición con una aplicación cuyo Hoy tiene exactamente estos dominios. */
function peticionConHoy(...dominios: readonly DominioDeHoy[]): PeticionDePantalla {
  return conModelo(peticionEmparejada(), { pantalla: 'hoy', tema: TEMA_BASE, dominios });
}

const vistaDe = ({ aplicacion, dispositivo }: PeticionDePantalla) => dominiosDeHoy(aplicacion, dispositivo);

describe('dominiosDeHoy', () => {
  it('@MATE-9.13 un dominio en curso tiene la descarga disponible', () => {
    const { dominios, descargas } = vistaDe(peticionConHoy(EN_CURSO));
    expect(dominios).toStrictEqual(['avanzado']);
    expect(descargas.get('avanzado')).toBe('disponible');
  });

  it('@MATE-9.13 un dominio con el diagnóstico pendiente lo dice: la descarga es tras el diagnóstico', () => {
    const { dominios, descargas } = vistaDe(peticionConHoy(PENDIENTE));
    expect(dominios).toStrictEqual(['pendiente']);
    expect(descargas.get('pendiente')).toBe('tras_el_diagnostico');
  });

  it('un dominio cuyo contenido no se puede abrir sigue en la lista, pero sin entrada de descarga', () => {
    const { dominios, descargas } = vistaDe(peticionConHoy(ROTO));
    expect(dominios).toStrictEqual(['roto']);
    expect(descargas.has('roto')).toBe(false);
  });

  it('con varios dominios guarda el orden de Hoy y una entrada por cada uno que se puede descargar', () => {
    const { dominios, descargas } = vistaDe(peticionConHoy(PENDIENTE, ROTO, EN_CURSO));
    expect(dominios).toStrictEqual(['pendiente', 'roto', 'avanzado']);
    expect([...descargas]).toStrictEqual([
      ['pendiente', 'tras_el_diagnostico'],
      ['avanzado', 'disponible'],
    ]);
  });

  it('si la aplicación rechaza (móvil sin emparejar) no hay ningún dominio ni ninguna descarga', () => {
    const { dominios, descargas } = vistaDe(peticionSinEmparejar());
    expect(dominios).toStrictEqual([]);
    expect(descargas.size).toBe(0);
  });

  it('si la aplicación devuelve el modelo de otra pantalla, tampoco hay dominios', () => {
    const otraPantalla = conModelo(peticionEmparejada(), {
      pantalla: 'ajustes',
      tema: TEMA_BASE,
      selectorDeTema: SELECTOR_NUEVO,
      preferencias: { tema: 'claro', vibracion: true },
      queEsEstaAplicacion: TEXTO_DEL_AVISO,
    });
    expect(vistaDe(otraPantalla).dominios).toStrictEqual([]);
  });

  it('@MATE-9.13 con la aplicación de verdad, un dominio del índice sin diagnóstico empezado es tras el diagnóstico', () => {
    const { ficheros } = ficherosEnMemoria();
    escribirDominioDePrueba(ficheros);
    apuntarDominio(ficheros, DOMINIO_DE_PRUEBA);
    const { dominios, descargas } = vistaDe(peticionConFicheros(ficheros));
    expect(dominios).toStrictEqual([DOMINIO_DE_PRUEBA]);
    expect(descargas.get(DOMINIO_DE_PRUEBA)).toBe('tras_el_diagnostico');
  });
});
