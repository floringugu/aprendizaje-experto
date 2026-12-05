import { describe, expect, it } from 'vitest';
import { cuerpoDePractica, pantalla } from '../../../../src/interfaz/pantallas/pant-practica.ts';
import { peticionEmparejada, peticionSinEmparejar } from './peticion-de-prueba.ts';

// La Sesión de práctica, de momento solo su cabecera (`pant-pantallas`, primera parte): la puerta del dispositivo
// y el marcado de `docs/areas/PANT/maquetas/practica-pregunta.html`. Sin escenario propio: la puerta es PANT-1.2.

describe('cuerpoDePractica', () => {
  const html = cuerpoDePractica();

  it('es el <main class="pantalla pantalla--sin-pestanas"> con la cabecera', () => {
    expect(html.startsWith('<main class="pantalla pantalla--sin-pestanas"><div class="cabecera">')).toBe(true);
    expect(html.endsWith('</div></main>')).toBe(true);
  });

  it('lleva el enlace «Terminar la sesión» a /, con su icono escondido a los lectores de pantalla', () => {
    expect(html).toContain(
      '<a class="boton boton--secundario boton--icono" href="/" aria-label="Terminar la sesión">' +
        '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>',
    );
  });

  it('lleva el <h1 class="titulo-barra">Sesión de práctica</h1>', () => {
    expect(html).toContain('<h1 class="titulo-barra">Sesión de práctica</h1>');
  });
});

describe('la pantalla Sesión de práctica', () => {
  it('va en la ruta /practica y no tiene acciones', () => {
    expect(pantalla.ruta).toBe('/practica');
    expect(pantalla.acciones).toBeUndefined();
  });

  it('con el dispositivo emparejado da su cabecera, sin pestaña marcada (@PANT-1.2)', () => {
    const resultado = pantalla.pagina(peticionEmparejada());
    expect(resultado).toStrictEqual({ ok: true, valor: { titulo: 'Sesión de práctica', cuerpo: cuerpoDePractica() } });
  });

  it('con un dispositivo sin emparejar devuelve el rechazo de la aplicación, sin página (@PANT-1.2)', () => {
    const resultado = pantalla.pagina(peticionSinEmparejar());
    expect(resultado).toMatchObject({ ok: false, causa: 'sin_emparejar' });
  });
});
