import { afterEach, describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { FALTAS, pantalla } from '../../../../src/interfaz/pantallas/tare-examen.ts';
import {
  CONSULTA_HOSTIL,
  EMPEZAR_NO_CUMPLE,
  EMPEZAR_PRESENTADO,
  ENTREGADO_CORREGIDO,
  ENTREGADO_CORRIGIENDO,
  EN_CURSO,
  RESULTADO_CORRIGIENDO,
  TEXTO_DE_LA_FALTA,
  cuerpoDeLa,
  esperarElMotivo,
  esperarElTituloDelExamen,
  esperarEscapado,
  esperarRechazoSinLlamar,
  paginaDeLa,
  pedirA,
  peticionDeTare,
} from './tare-de-prueba.ts';

// La página de `GET /examen?dominio=<d>[&n=<k>]` (TARE-2.1, TARE-2.2, TARE-2.3, TARE-2.10): qué vista sale según el estado
// que guarda el dominio y cuándo se pide el examen a la IA. Con dobles de los casos de uso.

const CONSULTA = 'dominio=Micro+1';
const CORREGIR_Y_CONSULTAR = ['corregirExamenFinalPendiente', 'consultarExamenFinal'];
const SIN_EXAMEN = rechazar('Aún no has empezado ningún examen final.');
const SIN_OFERTA = aceptar({ ofrecido: false, avisos: ['el_examen_aparece_al_dominar_todos_los_objetivos'] as const });
const SIN_MODELOS = aceptar({
  presentado: false,
  faltas: [{ codigo: 'sin_modelos' }],
  ofrece: 'subir_examen_al_material',
} as const);

// El servidor guarda las faltas en memoria del módulo: se vacían para que un test no dependa del anterior.
afterEach(() => {
  FALTAS.clear();
});

describe('la ruta', () => {
  it('es /examen y tiene las tres acciones (TARE-2.1)', () => {
    expect(pantalla.ruta).toBe('/examen');
    expect(Object.keys(pantalla.acciones ?? {}).sort()).toEqual([
      '/examen/empezar',
      '/examen/entregar',
      '/examen/responder',
    ]);
  });
});

describe('cuándo rechaza', () => {
  it('sin dominio, sin llamar a ningún caso de uso (TARE-2.1)', async () => {
    await esperarRechazoSinLlamar(pantalla, ['', 'n=1']);
  });

  it('si corregirExamenFinalPendiente rechaza (el dominio no existe), con su motivo y sin consultar nada más (TARE-2.10)', async () => {
    await esperarElMotivo(
      pantalla,
      { corregir: rechazar('El dominio no existe.') },
      { consulta: CONSULTA, motivo: 'El dominio no existe.', orden: ['corregirExamenFinalPendiente'] },
    );
  });

  it('sin examen y sin oferta, con el aviso de que aparece al dominar todos los objetivos (TARE-2.1)', async () => {
    await esperarElMotivo(
      pantalla,
      { estado: SIN_EXAMEN, oferta: SIN_OFERTA },
      {
        consulta: CONSULTA,
        motivo: 'El examen final aparece al dominar todos los objetivos.',
        orden: [...CORREGIR_Y_CONSULTAR, 'consultarOfertaExamenFinal'],
      },
    );
  });

  it('entregado y corregido, y sin oferta, igual que sin examen (TARE-2.1)', async () => {
    await esperarElMotivo(
      pantalla,
      { estado: aceptar(ENTREGADO_CORREGIDO), oferta: SIN_OFERTA },
      {
        consulta: CONSULTA,
        motivo: 'El examen final aparece al dominar todos los objetivos.',
        orden: [...CORREGIR_Y_CONSULTAR, 'consultarOfertaExamenFinal'],
      },
    );
  });

  it('si consultarOfertaExamenFinal rechaza, con su motivo (TARE-2.1)', async () => {
    await esperarElMotivo(
      pantalla,
      { estado: SIN_EXAMEN, oferta: rechazar('El dominio no existe.') },
      {
        consulta: CONSULTA,
        motivo: 'El dominio no existe.',
        orden: [...CORREGIR_Y_CONSULTAR, 'consultarOfertaExamenFinal'],
      },
    );
  });

  it('si empezarExamenFinal rechaza, con su motivo (TARE-2.3)', async () => {
    await esperarElMotivo(
      pantalla,
      { estado: SIN_EXAMEN, empezar: rechazar('La IA no está disponible.') },
      {
        consulta: CONSULTA,
        motivo: 'La IA no está disponible.',
        orden: [...CORREGIR_Y_CONSULTAR, 'consultarOfertaExamenFinal', 'empezarExamenFinal'],
      },
    );
  });

  it('un examen que espera a la IA y cuyo resultado rechaza, con su motivo (TARE-2.10)', async () => {
    await esperarElMotivo(
      pantalla,
      {
        estado: aceptar(ENTREGADO_CORRIGIENDO),
        resultado: rechazar('Sin resultado.'),
      },
      {
        consulta: CONSULTA,
        motivo: 'Sin resultado.',
        orden: [...CORREGIR_Y_CONSULTAR, 'consultarExamenFinal', 'consultarResultadoExamenFinal'],
      },
    );
  });
});

describe('un examen en curso', () => {
  it('con n entre 1 y el total, enseña esa pregunta con el título del examen y sin pestaña (TARE-2.1)', async () => {
    const { peticion, llamadas } = peticionDeTare({ estado: aceptar(EN_CURSO) });

    const pagina = await paginaDeLa(pantalla, peticion, `${CONSULTA}&n=2`);

    esperarElTituloDelExamen(pagina);
    expect(pagina.cuerpo).toContain('<h2 class="enunciado">Segunda pregunta</h2>');
    expect(llamadas.orden).toEqual(CORREGIR_Y_CONSULTAR);
    expect(llamadas.dominios).toEqual(['Micro 1', 'Micro 1']);
  });

  it('con n igual a 1 y al total, también (TARE-2.1)', async () => {
    const { peticion } = peticionDeTare({ estado: aceptar(EN_CURSO) });

    expect(await cuerpoDeLa(pantalla, peticion, `${CONSULTA}&n=1`)).toContain('Primera pregunta');
    expect(await cuerpoDeLa(pantalla, peticion, `${CONSULTA}&n=2`)).toContain('Segunda pregunta');
  });

  it.each([
    ['sin n', ''],
    ['n cero', '&n=0'],
    ['n mayor que el total', '&n=3'],
    ['n negativo', '&n=-1'],
    ['n no entero', '&n=1.5'],
    ['n con letras', '&n=abc'],
    ['n vacío', '&n='],
  ])('%s: el resumen que lleva a la primera, sin ninguna pregunta (TARE-2.1)', async (_caso, resto) => {
    const { peticion, llamadas } = peticionDeTare({ estado: aceptar(EN_CURSO) });

    const pagina = await paginaDeLa(pantalla, peticion, `${CONSULTA}${resto}`);

    esperarElTituloDelExamen(pagina);
    expect(pagina.cuerpo).toContain('<h2 id="titulo-examen">Micro 1</h2>');
    expect(pagina.cuerpo).not.toContain('class="enunciado"');
    expect(llamadas.orden).toEqual(CORREGIR_Y_CONSULTAR);
  });

  it('escapa un dominio con caracteres especiales (TARE-2.1)', async () => {
    const { peticion } = peticionDeTare({ estado: aceptar(EN_CURSO) });

    esperarEscapado(await cuerpoDeLa(pantalla, peticion, `${CONSULTA_HOSTIL}&n=1`));
  });
});

describe('un examen entregado que espera a la IA', () => {
  it('enseña «Corrigiendo el examen» con el título del examen (TARE-2.10)', async () => {
    const { peticion, llamadas } = peticionDeTare({
      estado: aceptar(ENTREGADO_CORRIGIENDO),
      resultado: aceptar(RESULTADO_CORRIGIENDO),
    });

    const pagina = await paginaDeLa(pantalla, peticion, CONSULTA);

    esperarElTituloDelExamen(pagina);
    expect(pagina.cuerpo).toContain('<h2 id="titulo-corrigiendo">Corrigiendo el examen</h2>');
    expect(llamadas.orden).toEqual([...CORREGIR_Y_CONSULTAR, 'consultarExamenFinal', 'consultarResultadoExamenFinal']);
  });
});

describe('sin ningún examen en curso y con oferta', () => {
  it.each([
    ['sin ningún examen', SIN_EXAMEN],
    ['con el último ya corregido', aceptar(ENTREGADO_CORREGIDO)],
  ])('%s: pide el examen y, si se presenta, enseña el resumen (TARE-2.3)', async (_caso, estado) => {
    const { peticion, llamadas } = peticionDeTare({ estado, empezar: aceptar(EMPEZAR_PRESENTADO) });

    const pagina = await paginaDeLa(pantalla, peticion, CONSULTA);

    esperarElTituloDelExamen(pagina);
    expect(pagina.cuerpo).toContain('<h2 id="titulo-examen">Micro 1</h2>');
    expect(llamadas.orden).toEqual([...CORREGIR_Y_CONSULTAR, 'consultarOfertaExamenFinal', 'empezarExamenFinal']);
    expect(FALTAS.size).toBe(0);
  });

  it('si el examen no se presenta, enseña las faltas redactadas y las recuerda (TARE-2.7)', async () => {
    const { peticion } = peticionDeTare({ estado: SIN_EXAMEN, empezar: aceptar(EMPEZAR_NO_CUMPLE) });

    const pagina = await paginaDeLa(pantalla, peticion, CONSULTA);

    esperarElTituloDelExamen(pagina);
    expect(pagina.cuerpo).toContain('<h2 id="titulo-no-cumple">El examen no se presenta</h2>');
    expect(pagina.cuerpo).toContain(TEXTO_DE_LA_FALTA);
    expect([...FALTAS.values()]).toEqual([{ faltas: [TEXTO_DE_LA_FALTA], ofrece: 'pedirlo_otra_vez' }]);
    expect([...FALTAS.keys()]).toEqual([JSON.stringify([peticion.dispositivo, 'Micro 1'])]);
  });

  it('sin modelos, enseña «No hay examen todavía» y recuerda la falta (TARE-2.5)', async () => {
    const { peticion } = peticionDeTare({ estado: SIN_EXAMEN, empezar: SIN_MODELOS });

    const cuerpo = await cuerpoDeLa(pantalla, peticion, CONSULTA);

    expect(cuerpo).toContain('<h2 id="titulo-sin-modelos">No hay examen todavía</h2>');
    expect([...FALTAS.values()]).toEqual([
      { faltas: ['No hay exámenes de modelo.'], ofrece: 'subir_examen_al_material' },
    ]);
  });
});

describe('con faltas recordadas', () => {
  it('las enseña sin pedir otro examen ni consultar la oferta (TARE-2.7)', async () => {
    const { peticion, llamadas } = peticionDeTare({ estado: SIN_EXAMEN, empezar: aceptar(EMPEZAR_NO_CUMPLE) });
    await paginaDeLa(pantalla, peticion, CONSULTA);
    llamadas.orden.length = 0;

    const cuerpo = await cuerpoDeLa(pantalla, peticion, CONSULTA);

    expect(cuerpo).toContain(TEXTO_DE_LA_FALTA);
    expect(llamadas.orden).toEqual(CORREGIR_Y_CONSULTAR);
  });

  it.each([
    ['dispositivo', { dispositivo: 'otro-movil' }, CONSULTA],
    ['dominio', {}, 'dominio=Macro'],
  ])('son de su %s: con otro, se pide su propio examen (TARE-2.7)', async (_que, cambio, consulta) => {
    const { peticion, llamadas } = peticionDeTare({ estado: SIN_EXAMEN, empezar: aceptar(EMPEZAR_NO_CUMPLE) });
    await paginaDeLa(pantalla, peticion, CONSULTA);
    llamadas.orden.length = 0;

    await pedirA(pantalla, { ...peticion, ...cambio }, consulta);

    expect(llamadas.orden).toContain('empezarExamenFinal');
  });

  it('un examen en curso va antes que las faltas recordadas (TARE-2.1)', async () => {
    FALTAS.set(JSON.stringify(['d', 'Micro 1']), { faltas: ['x'], ofrece: 'pedirlo_otra_vez' });
    const { peticion } = peticionDeTare({ estado: aceptar(EN_CURSO) });

    const cuerpo = await cuerpoDeLa(pantalla, { ...peticion, dispositivo: 'd' }, `${CONSULTA}&n=1`);

    expect(cuerpo).toContain('Primera pregunta');
  });
});
