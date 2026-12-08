import { describe, expect, it } from 'vitest';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-corregir.ts';
import { RUTA_DE_CORREGIR } from '../../../../src/interfaz/pantallas/material/vista-corregir.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { objetivo } from '../../aplicacion/comun/revision-fabricas.ts';
import { conFormulario, enviarAccion, paginasDe, peticionConBorrador } from './peticion-de-prueba.ts';

// Corregir el nombre y el icono de un objetivo del borrador (@MATE-10.4, @MATE-10.5, @MATE-10.17): `GET` y `POST
// /material/corregir` con la aplicación real y ficheros en memoria; cada prueba usa su propio dominio.

const { cuerpoDe } = paginasDe(pantalla);

/** El cuerpo de la página de Corregir; falla si la aplicación la rechaza. */
const paginaDeCorregir = (peticion: PeticionDePantalla, consulta: string): string => cuerpoDe(peticion, consulta);

/** El `POST` del formulario de Corregir con esos campos; devuelve adónde redirige. */
const enviar = (peticion: PeticionDePantalla, campos: Record<string, string>): Promise<string> =>
  enviarAccion(pantalla, RUTA_DE_CORREGIR, conFormulario(peticion, campos));

describe('/material/corregir: el nombre y el icono de un objetivo', () => {
  const NOMBRADO = { ...objetivo('O4'), nombre: 'Derivadas', icono: 'derivadas' };

  // @MATE-10.4, @MATE-10.17
  it('GET enseña el nombre, el icono elegido y «Ver todos» con la rejilla de la aplicación', () => {
    const peticion = peticionConBorrador('corregir-nombre', { objetivos: [NOMBRADO] });
    const cuerpo = paginaDeCorregir(peticion, 'dominio=corregir-nombre&pieza=O4');
    expect(cuerpo).toContain('id="nombre" name="nombre" value="Derivadas"');
    expect(cuerpo).toContain('type="radio" name="icono" value="derivadas" checked');
    expect(cuerpo).toContain(
      'href="/material/iconos?dominio=corregir-nombre&amp;objetivo=O4&amp;desde=corregir">Ver todos</a>',
    );
  });

  // @MATE-10.4
  it('POST cambia el nombre y el icono del objetivo pendiente', async () => {
    const peticion = peticionConBorrador('corregir-guarda', { objetivos: [NOMBRADO] });
    const destino = await enviar(peticion, {
      dominio: 'corregir-guarda',
      pieza: 'O4',
      nombre: 'Reglas de derivación',
      icono: 'tema-general',
      texto: 'Instrucción de O4',
    });
    expect(destino).toBe('/material/revision?dominio=corregir-guarda');
    const cuerpo = cuerpoDe(peticion, 'dominio=corregir-guarda&pieza=O4');
    expect(cuerpo).toContain('value="Reglas de derivación"');
    expect(cuerpo).toContain('value="tema-general" checked');
  });

  // @MATE-10.5
  it('POST con el nombre borrado se rechaza junto al campo del nombre y no cambia nada', async () => {
    const peticion = peticionConBorrador('corregir-sin-nombre', { objetivos: [NOMBRADO] });
    const destino = await enviar(peticion, {
      dominio: 'corregir-sin-nombre',
      pieza: 'O4',
      nombre: '',
      icono: 'derivadas',
      texto: 'Instrucción de O4',
    });
    expect(destino).toContain('#error-nombre');
    const cuerpo = paginaDeCorregir(peticion, 'dominio=corregir-sin-nombre&pieza=O4');
    expect(cuerpo).toContain('id="error-nombre"');
  });

  // @MATE-10.5
  it('POST con un nombre de 31 caracteres se rechaza', async () => {
    const peticion = peticionConBorrador('corregir-largo', { objetivos: [NOMBRADO] });
    const destino = await enviar(peticion, {
      dominio: 'corregir-largo',
      pieza: 'O4',
      nombre: 'x'.repeat(31),
      icono: 'derivadas',
      texto: 'Instrucción de O4',
    });
    expect(destino).toContain('#error-nombre');
  });
});
