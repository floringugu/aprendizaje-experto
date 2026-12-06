import { describe, expect, it } from 'vitest';
import { modeloDelBucle } from '../../../../src/aplicacion/pant/pantalla-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../src/dominio/bucl/pasos.ts';
import { cuerpoDelBucle, intencionDelFormulario, pasoQueSeVe } from '../../../../src/interfaz/pantallas/bucl-bucle.ts';
import type { VistaDelBucle } from '../../../../src/interfaz/pantallas/bucl-bucle.ts';
import { DOMINIO, resultadoDelBucle } from './bucl-bucle-de-prueba.ts';
import type { Escenario } from './bucl-bucle-de-prueba.ts';

// El cuerpo del bucle semanal (BUCL, ticket `bucl-pantallas`): qué ficha de `bucl/` pone cada vista, con qué pie y qué
// aviso, y qué paso se ve o qué intención sale del formulario (BUCL-3.1).

const HOSTIL = '<b>"&';
const SEGMENTO_LLENO = 'fichas__segmento--lleno';

function vista(escenario: Escenario, ficha: VistaDelBucle['ficha'], aviso?: string): VistaDelBucle {
  const modelo = modeloDelBucle(resultadoDelBucle(escenario));
  return { dominio: DOMINIO, modelo, ficha, ...(aviso === undefined ? {} : { aviso }) };
}

/** Cuántos segmentos del progreso están llenos. */
const segmentosLlenos = (html: string): number => html.split(SEGMENTO_LLENO).length - 1;

describe('pasoQueSeVe', () => {
  it.each([
    ['sin ver', null, 'ajuste_ayuda'],
    ['con ver desconocido', 'otro', 'ajuste_ayuda'],
    ['con ver posterior al guardado', 'revision_plan', 'ajuste_ayuda'],
    ['con ver anterior al guardado', 'calibracion', 'calibracion'],
    ['con ver igual al guardado', 'ajuste_ayuda', 'ajuste_ayuda'],
    ['con ver el primer paso', 'resultados', 'resultados'],
  ] as const)('%s', (_caso, ver, esperado) => {
    expect(pasoQueSeVe(PASOS_DEL_BUCLE, 'ajuste_ayuda', ver)).toBe(esperado);
  });

  it('con un guardado que no está en los pasos, se queda con el guardado', () => {
    expect(pasoQueSeVe(['resultados'], 'repasos', 'resultados')).toBe('repasos');
  });
});

describe('cuerpoDelBucle', () => {
  it('la entrada lleva su ficha y su pie, con el progreso vacío', () => {
    const html = cuerpoDelBucle(vista({}, 'entrada'));

    expect(html).toContain('<h2 class="ficha__texto">Toca la revisión de la semana</h2>');
    expect(html).toContain('href="/bucle?dominio=fisica&amp;ver=resultados">Empezar</a>');
    expect(segmentosLlenos(html)).toBe(0);
    expect(html).not.toContain('bucle__aviso');
  });

  it.each([
    ['resultados', 'Paso 1 de 5 · Resultados', 1],
    ['calibracion', 'Paso 2 de 5 · Calibración', 2],
    ['ajuste_ayuda', 'Paso 3 de 5 · Ajuste de la ayuda', 3],
    ['repasos', 'Paso 4 de 5 · Repasos', 4],
    ['revision_plan', 'Paso 5 de 5 · Tu plan', 5],
  ] as const)('el paso %s lleva su ficha y tantos segmentos llenos como su número', (paso, etiqueta, numero) => {
    const html = cuerpoDelBucle(vista({ pasoActual: paso }, paso));

    expect(html).toContain(etiqueta);
    expect(segmentosLlenos(html)).toBe(numero);
  });

  it('el último paso lleva el formulario del dominio y el botón que termina', () => {
    const html = cuerpoDelBucle(vista({ pasoActual: 'revision_plan' }, 'revision_plan'));

    expect(html).toContain('<form id="terminar-bucle" method="post" action="/bucle/terminar" data-intencion>');
    expect(html).toContain('<input type="hidden" name="dominio" value="fisica">');
    expect(html).toContain('Terminar la revisión</button>');
  });

  it('el pie sale de lo que se ve y de lo guardado: viendo un paso anterior, «Siguiente» es un enlace', () => {
    const anterior = cuerpoDelBucle(vista({ pasoActual: 'repasos' }, 'calibracion'));
    const guardado = cuerpoDelBucle(vista({ pasoActual: 'calibracion' }, 'calibracion'));

    expect(anterior).toContain('<a class="boton" href="/bucle?dominio=fisica&amp;ver=ajuste_ayuda">Siguiente</a>');
    expect(guardado).toContain('<form method="post" action="/bucle/avanzar">');
  });

  it('el aviso va escapado dentro del marco', () => {
    const html = cuerpoDelBucle(vista({}, 'resultados', HOSTIL));

    expect(html).toContain('<p role="status" class="bucle__aviso">&lt;b&gt;&quot;&amp;</p>');
    expect(html).not.toContain(HOSTIL);
  });
});

describe('intencionDelFormulario (BUCL-3.1)', () => {
  const formulario = (campos: string): ReturnType<typeof intencionDelFormulario> =>
    intencionDelFormulario(new URLSearchParams(campos));

  it('«mantener» confirma la anterior, con o sin campos', () => {
    expect(formulario('intencion=mantener')).toEqual({ accion: 'confirmar_anterior' });
    expect(formulario('intencion=mantener&si=algo&entonces=otra cosa')).toEqual({ accion: 'confirmar_anterior' });
  });

  it('«otra» con los dos campos arma la frase y recorta los espacios', () => {
    expect(formulario('intencion=otra&si=+llego+a+casa+&entonces=+repaso+')).toEqual({
      accion: 'nueva',
      texto: 'Si llego a casa, entonces repaso.',
    });
  });

  it.each([
    ['sin elegir', 'si=a&entonces=b'],
    ['con una elección desconocida', 'intencion=nada&si=a&entonces=b'],
    ['sin el «si»', 'intencion=otra&entonces=b'],
    ['con el «si» en blanco', 'intencion=otra&si=+++&entonces=b'],
    ['sin el «entonces»', 'intencion=otra&si=a'],
    ['con el «entonces» en blanco', 'intencion=otra&si=a&entonces=+'],
    ['sin nada', ''],
  ])('%s no vale', (_caso, campos) => {
    expect(formulario(campos)).toBeUndefined();
  });
});
