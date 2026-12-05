import { describe, expect, it } from 'vitest';
import type { Tema } from '../../../../src/aplicacion/pant/preferencias.ts';
import { cuerpoDeAjustes, pantalla } from '../../../../src/interfaz/pantallas/pant-ajustes.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { conModelo, peticionEmparejada, peticionSinEmparejar } from './peticion-de-prueba.ts';

// Ajustes (PANT-3): el tema y la vibración, y la acción que los guarda. Los escenarios (PANT-3.1, PANT-3.2) cubren
// lo que hace la aplicación con las preferencias; aquí, cómo se muestran y cómo llega el formulario.

const TEMAS: readonly Tema[] = ['automatico', 'claro', 'oscuro'];

/** Las opciones del control segmentado que llevan `checked`. */
function temasMarcados(html: string): string[] {
  return [...html.matchAll(/<input type="radio" name="tema" value="(\w+)" checked>/g)].map(([, tema]) => tema ?? '');
}

describe('cuerpoDeAjustes (@PANT-3.1)', () => {
  const html = cuerpoDeAjustes({ tema: 'automatico', vibracion: true });

  it('es el <main class="pantalla"> con el <h1>Ajustes</h1> y un solo formulario POST a /ajustes', () => {
    expect(html.startsWith('<main class="pantalla"><h1>Ajustes</h1>')).toBe(true);
    expect(html.match(/<form /g)).toHaveLength(1);
    expect(html).toContain('<form class="bloque" method="post" action="/ajustes">');
  });

  it('lleva el fieldset «Tema» con el control segmentado de los tres temas, en orden', () => {
    expect(html).toContain('<fieldset><legend><h2 id="titulo-tema">Tema</h2></legend><div class="segmentos">');
    expect(html).toContain(
      '<label class="segmento"><input type="radio" name="tema" value="automatico" checked>Automático</label>',
    );
    expect(html).toContain('<label class="segmento"><input type="radio" name="tema" value="claro">Claro</label>');
    expect(html).toContain('<label class="segmento"><input type="radio" name="tema" value="oscuro">Oscuro</label>');
    expect(html).toContain('<p class="texto-suave">Automático sigue el tema del sistema.</p>');
  });

  it('lleva «Vibración» con el interruptor y sus dos frases', () => {
    expect(html).toContain('<h2 id="titulo-vibracion">Vibración</h2>');
    expect(html).toContain('<label for="vibracion">Vibrar al comprobar una respuesta</label>');
    expect(html).toContain(
      '<input class="interruptor" id="vibracion" name="vibracion" type="checkbox" role="switch" value="si" checked>',
    );
    expect(html).toContain(
      '<p class="texto-suave">Un toque corto, el mismo con una respuesta correcta que con una incorrecta.</p>',
    );
  });

  it('acaba con el botón «Guardar los ajustes» dentro de <noscript>: con JavaScript, el cliente envía el formulario al cambiar', () => {
    expect(html).toContain(
      '<noscript><button class="boton boton--ancho" type="submit">Guardar los ajustes</button></noscript></form></main>',
    );
  });

  it.each(TEMAS)('con el tema %s marca solo ese', (tema) => {
    expect(temasMarcados(cuerpoDeAjustes({ tema, vibracion: true }))).toEqual([tema]);
  });

  it('con la vibración apagada el interruptor no lleva checked', () => {
    const apagada = cuerpoDeAjustes({ tema: 'claro', vibracion: false });
    expect(apagada).toContain('role="switch" value="si"></div>');
    expect(apagada).not.toContain('value="si" checked');
  });
});

describe('la pantalla Ajustes', () => {
  it('va en la ruta /ajustes', () => {
    expect(pantalla.ruta).toBe('/ajustes');
  });

  it('da la página con las preferencias de la aplicación y la pestaña Ajustes marcada (@PANT-3.1)', () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.cambiarPreferencias({ tema: 'oscuro', vibracion: false });
    const resultado = pantalla.pagina(peticion);
    expect(resultado).toStrictEqual({
      ok: true,
      valor: {
        titulo: 'Ajustes',
        cuerpo: cuerpoDeAjustes({ tema: 'oscuro', vibracion: false }),
        pestana: 'ajustes',
      },
    });
  });

  it('sin preferencias guardadas muestra las de por defecto: tema automático y vibración encendida', () => {
    const resultado = pantalla.pagina(peticionEmparejada());
    expect(resultado.ok ? resultado.valor.cuerpo : '').toBe(cuerpoDeAjustes({ tema: 'automatico', vibracion: true }));
  });

  it('si la aplicación rechaza (dispositivo sin emparejar), devuelve el rechazo tal cual', () => {
    expect(pantalla.pagina(peticionSinEmparejar())).toMatchObject({ ok: false, causa: 'sin_emparejar' });
  });

  it('si la aplicación devuelve el modelo de otra pantalla, rechaza en vez de pintar Ajustes con él', () => {
    const practica = { pantalla: 'practica', dominio: 'e', sesion: 'repaso', paso: { paso: 'sin_items' } } as const;
    expect(pantalla.pagina(conModelo(peticionEmparejada(), practica)).ok).toBe(false);
  });
});

describe('la acción POST /ajustes (@PANT-3.2)', () => {
  /** Envía el formulario a la acción de `/ajustes` y devuelve la ruta a la que redirige. */
  function enviar(peticion: PeticionDePantalla, formulario: string): string {
    const accion = pantalla.acciones?.['/ajustes'];
    if (accion === undefined) {
      throw new Error('Ajustes no tiene la acción /ajustes');
    }
    return accion({ ...peticion, parametros: new URLSearchParams(formulario) });
  }

  it('es la única acción de la pantalla', () => {
    expect(Object.keys(pantalla.acciones ?? {})).toEqual(['/ajustes']);
  });

  it.each(TEMAS)('guarda el tema %s y redirige a /ajustes', (tema) => {
    const peticion = peticionEmparejada();
    expect(enviar(peticion, `tema=${tema}&vibracion=si`)).toBe('/ajustes');
    expect(peticion.aplicacion.consultarPreferencias().tema).toBe(tema);
  });

  it.each(['rojo', '', 'OSCURO', 'oscuro '])('un tema inválido (%j) no cambia el tema', (tema) => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.cambiarPreferencias({ tema: 'claro' });
    expect(enviar(peticion, new URLSearchParams({ tema }).toString())).toBe('/ajustes');
    expect(peticion.aplicacion.consultarPreferencias().tema).toBe('claro');
  });

  it('sin tema en el formulario no cambia el tema', () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.cambiarPreferencias({ tema: 'oscuro' });
    enviar(peticion, 'vibracion=si');
    expect(peticion.aplicacion.consultarPreferencias()).toEqual({ tema: 'oscuro', vibracion: true });
  });

  it('con vibracion=si la vibración queda encendida', () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.cambiarPreferencias({ vibracion: false });
    enviar(peticion, 'tema=claro&vibracion=si');
    expect(peticion.aplicacion.consultarPreferencias().vibracion).toBe(true);
  });

  it.each(['tema=claro', 'tema=claro&vibracion=no', 'tema=claro&vibracion='])(
    'sin vibracion=si (%s) la vibración queda apagada: una casilla sin marcar no se envía',
    (formulario) => {
      const peticion = peticionEmparejada();
      enviar(peticion, formulario);
      expect(peticion.aplicacion.consultarPreferencias()).toEqual({ tema: 'claro', vibracion: false });
    },
  );
});
