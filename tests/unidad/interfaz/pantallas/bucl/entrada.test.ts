import { describe, expect, it } from 'vitest';
import { PASOS_DEL_BUCLE } from '../../../../../src/dominio/bucl/pasos.ts';
import { cuerpoDeEntrada, pieDeEntrada } from '../../../../../src/interfaz/pantallas/bucl/entrada.ts';

// La ficha de entrada del bucle semanal (BUCL-2.1): explica los cinco pasos antes de empezar.

describe('cuerpoDeEntrada', () => {
  it('explica que son cinco pasos y que se puede dejar a medias (BUCL-2.1)', () => {
    const html = cuerpoDeEntrada(PASOS_DEL_BUCLE);

    expect(html).toContain('<p class="etiqueta texto-suave">Antes de practicar</p>');
    expect(html).toContain('<h2 class="ficha__texto">Toca la revisión de la semana</h2>');
    expect(html).toContain('Son cinco pasos, uno por ficha.');
  });

  it('lista los pasos numerados, en orden y con su nombre (BUCL-2.1)', () => {
    const html = cuerpoDeEntrada(PASOS_DEL_BUCLE);

    const nombres = ['Resultados', 'Calibración', 'Ajuste de la ayuda', 'Repasos', 'Tu plan'];
    nombres.forEach((nombre, posicion) => {
      expect(html).toContain(`<li><span class="bucle__numero">${String(posicion + 1)}</span>${nombre}</li>`);
    });
    expect(html.indexOf('Resultados</li>')).toBeLessThan(html.indexOf('Tu plan</li>'));
  });

  it('con un solo paso, la lista tiene una sola línea (BUCL-2.1)', () => {
    const html = cuerpoDeEntrada(['repasos']);

    expect(html.split('<li>').length - 1).toBe(1);
    expect(html).toContain('<span class="bucle__numero">1</span>Repasos</li>');
  });
});

describe('pieDeEntrada', () => {
  it('lleva un enlace «Empezar» al paso de resultados (BUCL-2.1)', () => {
    expect(pieDeEntrada('mate')).toBe(
      '<div class="fichas__pie"><a class="boton boton--ancho" href="/bucle?dominio=mate&amp;ver=resultados">Empezar</a></div>',
    );
  });

  it('codifica el dominio en la dirección y escapa el href (BUCL-2.1)', () => {
    const html = pieDeEntrada(`a"<b`);

    expect(html).toContain('href="/bucle?dominio=a%22%3Cb&amp;ver=resultados"');
    expect(html).not.toContain('<b');
  });
});
