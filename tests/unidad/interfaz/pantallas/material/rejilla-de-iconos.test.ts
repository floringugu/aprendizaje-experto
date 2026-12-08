import { describe, expect, it } from 'vitest';
import { rejillaDeIconos } from '../../../../../src/interfaz/pantallas/material/rejilla-de-iconos.ts';
import { enlaceDeVerTodos } from '../../../../../src/interfaz/pantallas/material/vista-iconos.ts';
import { iconoDeObjetivo } from '../../../../../src/interfaz/iconos/icono.ts';

// La rejilla de iconos compartida y el enlace de «Ver todos» (@MATE-10.17, @MATE-10.18, PANT-12).

const NOMBRES = { derivadas: 'Derivadas', limites: 'Límites' };

describe('rejillaDeIconos', () => {
  it('es un div .rejilla con una opción de radio por icono, en su orden, con el dibujo y el nombre oculto', () => {
    const html = rejillaDeIconos({
      campo: 'icono',
      iconos: ['derivadas', 'limites'],
      elegido: 'limites',
      nombresDeLosIconos: NOMBRES,
    });
    expect(html).toBe(
      '<div class="rejilla">' +
        `<label class="rejilla__opcion"><input type="radio" name="icono" value="derivadas">${iconoDeObjetivo('derivadas')}<span class="oculto">Derivadas</span></label>` +
        `<label class="rejilla__opcion"><input type="radio" name="icono" value="limites" checked>${iconoDeObjetivo('limites')}<span class="oculto">Límites</span></label>` +
        '</div>',
    );
  });

  it('si el elegido no está en la rejilla, no marca ninguno', () => {
    const html = rejillaDeIconos({
      campo: 'icono',
      iconos: ['derivadas'],
      elegido: 'cohete',
      nombresDeLosIconos: NOMBRES,
    });
    expect(html).not.toContain('checked');
  });

  it('un icono sin nombre se escribe con su id, y el texto de fuera va escapado', () => {
    const html = rejillaDeIconos({ campo: 'i"<', iconos: ['tema-general'], elegido: '', nombresDeLosIconos: {} });
    expect(html).toContain('<span class="oculto">tema-general</span>');
    expect(html).toContain('name="i&quot;&lt;"');
  });

  it('con etiquetadaPor es un grupo de radio nombrado por ese título', () => {
    const html = rejillaDeIconos({
      campo: 'icono',
      iconos: [],
      elegido: '',
      nombresDeLosIconos: NOMBRES,
      etiquetadaPor: 'ambito-mate',
    });
    expect(html).toBe('<div class="rejilla" role="radiogroup" aria-labelledby="ambito-mate"></div>');
  });
});

describe('enlaceDeVerTodos', () => {
  it('lleva el dominio, el objetivo y de dónde se viene, con encodeURIComponent', () => {
    expect(enlaceDeVerTodos('mi dom', 'O 1', { desde: 'nombres' })).toBe(
      '/material/iconos?dominio=mi%20dom&objetivo=O%201&desde=nombres',
    );
  });

  it('añade el filtro solo si no es «pendientes»', () => {
    expect(enlaceDeVerTodos('d', 'O1', { desde: 'corregir', filtro: 'sin_fuente' })).toBe(
      '/material/iconos?dominio=d&objetivo=O1&desde=corregir&filtro=sin_fuente',
    );
    expect(enlaceDeVerTodos('d', 'O1', { desde: 'corregir', filtro: 'pendientes' })).toBe(
      '/material/iconos?dominio=d&objetivo=O1&desde=corregir',
    );
  });
});
