import { describe, expect, it } from 'vitest';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import {
  borrarElTema,
  exportarElTema,
  importarElTema,
  renombrarElTema,
} from '../../../../src/interfaz/pantallas/ajustes/acciones-de-temas.ts';
import { cuerpoDelBloqueDeMisTemas } from '../../../../src/interfaz/pantallas/ajustes/bloque-de-mis-temas.ts';
import type { VistaDeMisTemas } from '../../../../src/interfaz/pantallas/ajustes/bloque-de-mis-temas.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/pant-ajustes.ts';
import { apuntarElRechazoDeTemas } from '../../../../src/interfaz/pantallas/temas/rechazo-de-temas.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { SELECTOR_NUEVO } from '../../aplicacion/pant/tema-de-prueba.ts';
import { peticionEmparejada } from './peticion-de-prueba.ts';

// «Mis temas» dentro de la pantalla Ajustes: la página lleva el bloque con el rechazo apuntado y la pantalla registra las
// acciones y el recurso de los temas personales. El HTML del bloque está en `ajustes/bloque-de-mis-temas.test.ts`; lo que
// hace cada acción, en `ajustes/acciones-de-temas.test.ts`.

/** Lo que pinta el bloque en una instalación nueva: el selector de fábrica y ningún rechazo. */
const SIN_TEMAS_PERSONALES: VistaDeMisTemas = { selector: SELECTOR_NUEVO };

describe('«Mis temas» en la pantalla Ajustes (@PANT-5.1, @PANT-7.1, @PANT-8.1, @PANT-8.3)', () => {
  /** El cuerpo de la página de Ajustes de esa petición. */
  async function cuerpoDeLaPagina(peticion: PeticionDePantalla): Promise<string> {
    const resultado = await pantalla.pagina(peticion);
    return resultado.ok ? resultado.valor.cuerpo : '';
  }

  it('la página lleva el bloque «Mis temas» detrás del bloque del tema y delante del modo', async () => {
    const cuerpo = await cuerpoDeLaPagina(peticionEmparejada());
    expect(cuerpo).toContain(cuerpoDelBloqueDeMisTemas(SIN_TEMAS_PERSONALES));
    expect(cuerpo.indexOf('id="titulo-tema-elegido"')).toBeLessThan(cuerpo.indexOf('id="titulo-mis-temas"'));
    expect(cuerpo.indexOf('id="titulo-mis-temas"')).toBeLessThan(cuerpo.indexOf('id="titulo-modo"'));
  });

  it('los temas personales guardados salen en el bloque, con sus acciones', async () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.guardarTemaPersonal({ nombre: 'Bosque', borrador: borradorDeFabrica('Mar') });
    const cuerpo = await cuerpoDeLaPagina(peticion);
    expect(cuerpo).toContain('<summary>Bosque</summary>');
    expect(cuerpo).toContain('href="/temas/exportar?nombre=Bosque" download');
  });

  it('toma el rechazo apuntado, lo pinta con su foco y se gasta: la página siguiente no lo lleva', async () => {
    const peticion = peticionEmparejada();
    apuntarElRechazoDeTemas(peticion.aplicacion, 'Ya hay un tema con ese nombre.');
    const primera = await cuerpoDeLaPagina(peticion);
    expect(primera).toContain(
      '<p class="campo__error" id="error-temas" role="alert" tabindex="-1">Ya hay un tema con ese nombre.</p>',
    );
    expect(await cuerpoDeLaPagina(peticion)).not.toContain('error-temas');
  });

  it('registra los recursos de exportar el tema y de la hoja del tema, y exportar es el recurso de verdad', () => {
    expect(Object.keys(pantalla.recursos ?? {})).toEqual(['/temas/exportar', '/tema.css']);
    expect(pantalla.recursos?.['/temas/exportar']).toBe(exportarElTema);
  });

  it('las tres acciones son las de acciones-de-temas', () => {
    expect(pantalla.acciones?.['/temas/renombrar']).toBe(renombrarElTema);
    expect(pantalla.acciones?.['/temas/borrar']).toBe(borrarElTema);
    expect(pantalla.acciones?.['/temas/importar']).toBe(importarElTema);
  });
});
