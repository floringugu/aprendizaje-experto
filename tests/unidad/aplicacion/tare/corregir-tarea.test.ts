import { describe, expect, it } from 'vitest';
import type { TareaContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { PeticionDeCorreccion } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { crearCasosDeTareas } from '../../../../src/aplicacion/tare/casos-de-tareas.ts';
import {
  CAUSA_SIN_CORRECCION,
  CAUSA_TAREA_DESCONOCIDA,
  CAUSA_TAREA_NO_PRACTICADA,
  CAUSA_TRABAJO_EN_BLANCO,
} from '../../../../src/aplicacion/tare/corregir-tarea.ts';
import type { CasosDeTareas, CorreccionDeTarea } from '../../../../src/aplicacion/tare/tareas.ts';
import { escribirMesa, mesaDe, objetivo, tarea } from '../comun/revision-fabricas.ts';
import { DOMINIO, INICIO, PASADAS_POR_PREGUNTA, prepararExamen, type Preparado } from './preparacion-examen.ts';

// La corrección con la IA del trabajo de una tarea (TARE-1.2, TARE-1.7 a TARE-1.10): `entregarTrabajoDeTarea` la pide
// con el método de las preguntas abiertas del examen y la guarda; `consultarCorreccionDeTarea` devuelve la guardada.

const AVISO = 'la_nota_de_la_ia_puede_tener_errores';
const REFERENCIA = 'Se plantea la ecuación con los datos A y B.';
const EJEMPLOS = [{ criterio: 'Planteamiento', nivel: 2, ejemplo: 'Ejemplo del nivel 2' }];
const TRABAJO = 'Mi trabajo de T1';

/** T1 es la tarea que se corrige: un criterio «Planteamiento» de tres niveles, referencia y ejemplos. */
const T1: TareaContenido = {
  ...tarea('T1'),
  rubrica: [
    {
      criterio: 'Planteamiento',
      niveles: [
        { nivel: 0, descriptor: 'no lo identifica' },
        { nivel: 1, descriptor: 'lo identifica, pero elige mal datos' },
        { nivel: 2, descriptor: 'lo identifica y elige bien los datos' },
      ],
    },
  ],
  referencia: REFERENCIA,
  ejemplos: EJEMPLOS,
};

/** Una pasada de la IA en el formato de R2 con la nota de «Planteamiento»; la justificación dice qué pasada fue. */
function pasadaDeLaIa(nivel: number, numero: number): unknown {
  const justificacion = `Justificación de la pasada ${String(numero)}`;
  return { criterios: [{ criterio: 'Planteamiento', nivel, justificacion }] };
}

/** Lo que da la IA en cada pasada: `notas[n]` es el nivel de «Planteamiento» en la pasada `n`; las que sobran las rechaza. */
function niveles(...notas: number[]): (peticion: PeticionDeCorreccion, numero: number) => Promise<unknown> {
  return (_peticion, numero) => {
    const nota = notas[numero];
    if (nota === undefined) {
      return Promise.reject(new Error('La IA no da más pasadas'));
    }
    return Promise.resolve(pasadaDeLaIa(nota, numero));
  };
}

interface Preparada extends Preparado {
  readonly tareas: CasosDeTareas;
}

/** Un dominio con T1 (la de arriba) y T2, con la persona en `avanzado_experto`: nadie ha practicado nada aún. */
function preparar(): Preparada {
  const preparado = prepararExamen();
  escribirMesa(preparado.ficheros, mesaDe({}, { objetivos: [objetivo('O1')], tareas: [T1, tarea('T2')] }), DOMINIO);
  preparado.estado.avance.cambiarFase(INICIO, 'avanzado_experto');
  return { ...preparado, tareas: crearCasosDeTareas(preparado.entorno) };
}

/** Lo mismo, con T1 ya presentada (practicada) y la IA dando los `notas` en «Planteamiento». */
function conT1Practicada(...notas: number[]): Preparada {
  const preparada = preparar();
  preparada.tareas.pedirTarea({ dominio: DOMINIO });
  preparada.ia.pasadaDe = niveles(...notas);
  return preparada;
}

/** La corrección, o un error claro si se rechazó. */
function corregida(resultado: Resultado<CorreccionDeTarea>): CorreccionDeTarea {
  if (resultado.ok) {
    return resultado.valor;
  }
  throw new Error(`Se esperaba una corrección y se rechazó: ${resultado.motivo}`);
}

/** El rechazo, o un error claro si se corrigió. */
function rechazo(resultado: Resultado<CorreccionDeTarea>): Extract<Resultado<CorreccionDeTarea>, { ok: false }> {
  if (resultado.ok) {
    throw new Error('Se esperaba un rechazo y se corrigió la tarea');
  }
  return resultado;
}

/** Entrega `trabajo` de T1 y da la corrección. */
async function entregarT1(preparada: Preparada, trabajo = TRABAJO): Promise<CorreccionDeTarea> {
  return corregida(await preparada.tareas.entregarTrabajoDeTarea({ dominio: DOMINIO, tarea: 'T1', trabajo }));
}

describe('entregarTrabajoDeTarea: la mediana de cada criterio (TARE-1.7)', () => {
  it.each([
    { notas: [2, 2, 1], mediana: 2 },
    { notas: [1, 2, 1], mediana: 1 },
    { notas: [0, 1, 1], mediana: 1 },
  ])('@TARE-1.7 con los niveles $notas la nota de «Planteamiento» es $mediana', async ({ notas, mediana }) => {
    const preparada = conT1Practicada(...notas);
    const correccion = await entregarT1(preparada);
    expect(correccion.criterios).toHaveLength(1);
    expect(correccion.criterios[0]).toMatchObject({
      criterio: 'Planteamiento',
      nivel: mediana,
      notaDudosa: false,
      notas,
    });
  });

  it('@TARE-1.7 pide correcciones_por_pregunta_abierta pasadas con el enunciado, la referencia, los ejemplos y el trabajo', async () => {
    const preparada = conT1Practicada(2, 2, 2);
    await entregarT1(preparada);
    expect(preparada.ia.correcciones).toHaveLength(PASADAS_POR_PREGUNTA);
    const esperada: PeticionDeCorreccion = {
      pregunta: 'Enunciado de T1',
      rubrica: T1.rubrica,
      respuestaDeReferencia: REFERENCIA,
      ejemplosPorNivel: [{ nivel: 2, ejemplo: 'Ejemplo del nivel 2' }],
      respuesta: TRABAJO,
    };
    preparada.ia.correcciones.forEach((peticion) => {
      expect(peticion).toStrictEqual(esperada);
    });
  });

  it('@TARE-1.7 una tarea sin referencia ni ejemplos pide la referencia vacía y ningún ejemplo', async () => {
    const preparada = preparar();
    // T2 es la segunda en practicarse: se presenta T1 y luego T2.
    preparada.tareas.pedirTarea({ dominio: DOMINIO });
    preparada.tareas.pedirTarea({ dominio: DOMINIO });
    preparada.ia.pasadaDe = (peticion) =>
      Promise.resolve({ criterios: [{ criterio: 'Planteamiento', nivel: 0, justificacion: peticion.pregunta }] });
    const resultado = await preparada.tareas.entregarTrabajoDeTarea({ dominio: DOMINIO, tarea: 'T2', trabajo: 'Algo' });
    expect(resultado.ok).toBe(true);
    expect(preparada.ia.correcciones[0]).toMatchObject({ respuestaDeReferencia: '', ejemplosPorNivel: [] });
  });
});

describe('entregarTrabajoDeTarea: la nota dudosa (TARE-1.8)', () => {
  it('@TARE-1.8 con los niveles 0, 2 y 1 «Planteamiento» es nota dudosa, sin nivel, descriptor ni justificación', async () => {
    const correccion = await entregarT1(conT1Practicada(0, 2, 1));
    const criterio = correccion.criterios[0];
    expect(criterio).toStrictEqual({
      criterio: 'Planteamiento',
      nivel: undefined,
      notaDudosa: true,
      descriptorNivel: undefined,
      descriptorNivelMaximo: 'lo identifica y elige bien los datos',
      justificacion: undefined,
      notas: [0, 2, 1],
    });
  });

  it('@TARE-1.8 un criterio que no es dudoso trae su nivel, su descriptor y su justificación', async () => {
    const criterio = (await entregarT1(conT1Practicada(1, 2, 1))).criterios[0];
    expect(criterio?.nivel).toBe(1);
    expect(criterio?.descriptorNivel).toBe('lo identifica, pero elige mal datos');
    expect(criterio?.justificacion).toBe('Justificación de la pasada 0');
  });
});

describe('entregarTrabajoDeTarea: lo que ve la persona (TARE-1.9)', () => {
  it('@TARE-1.9 enseña la mediana con su descriptor y su justificación, el descriptor del nivel más alto, la referencia y el aviso', async () => {
    // Niveles 2, 1, 1: la mediana es 1 y la primera pasada con ese nivel es la segunda (la número 1).
    const correccion = await entregarT1(conT1Practicada(2, 1, 1));
    expect(correccion).toStrictEqual({
      tarea: 'T1',
      criterios: [
        {
          criterio: 'Planteamiento',
          nivel: 1,
          notaDudosa: false,
          descriptorNivel: 'lo identifica, pero elige mal datos',
          descriptorNivelMaximo: 'lo identifica y elige bien los datos',
          justificacion: 'Justificación de la pasada 1',
          notas: [2, 1, 1],
        },
      ],
      respuestaDeReferencia: REFERENCIA,
      avisos: [AVISO],
    });
  });

  it('@TARE-1.9 la persona consulta la corrección guardada de la tarea', async () => {
    const preparada = conT1Practicada(2, 1, 1);
    const entregada = await entregarT1(preparada);
    const consultada = corregida(preparada.tareas.consultarCorreccionDeTarea({ dominio: DOMINIO, tarea: 'T1' }));
    expect(consultada).toStrictEqual(entregada);
  });

  it('@TARE-1.9 consultar sin haber entregado el trabajo se rechaza con CAUSA_SIN_CORRECCION', () => {
    const preparada = conT1Practicada(1, 1, 1);
    const fallo = rechazo(preparada.tareas.consultarCorreccionDeTarea({ dominio: DOMINIO, tarea: 'T1' }));
    expect(fallo.causa).toBe(CAUSA_SIN_CORRECCION);
  });

  it('@TARE-1.9 entregar otra vez sustituye la corrección anterior', async () => {
    const preparada = conT1Practicada(2, 2, 2, 0, 0, 0);
    await entregarT1(preparada);
    await entregarT1(preparada, 'Mi segundo trabajo');
    const consultada = corregida(preparada.tareas.consultarCorreccionDeTarea({ dominio: DOMINIO, tarea: 'T1' }));
    expect(consultada.criterios[0]?.notas).toStrictEqual([0, 0, 0]);
    expect(preparada.ia.correcciones).toHaveLength(PASADAS_POR_PREGUNTA * 2);
  });
});

describe('entregarTrabajoDeTarea: no cuenta para el dominio, la ayuda ni la fase (TARE-1.10, TARE-1.2)', () => {
  it('@TARE-1.10 no cambia lo que se guarda de la persona, ni la fase, ni escribe ficheros', async () => {
    const preparada = conT1Practicada(2, 2, 2);
    const antes = {
      cambios: preparada.entorno.persona.cambios,
      cambiosDeTareas: preparada.estado.tareas.cambios,
      fase: preparada.estado.avance.fase,
      practicadas: [...preparada.estado.tareas.practicadas],
      ficheros: [...preparada.contenidos.keys()].sort(),
    };
    await entregarT1(preparada);
    expect(preparada.entorno.persona.cambios).toBe(antes.cambios);
    expect(preparada.estado.tareas.cambios).toBe(antes.cambiosDeTareas);
    expect(preparada.estado.avance.fase).toBe(antes.fase);
    expect([...preparada.estado.tareas.practicadas]).toStrictEqual(antes.practicadas);
    expect([...preparada.contenidos.keys()].sort()).toStrictEqual(antes.ficheros);
    expect(preparada.contenidos.has(`dominios/${DOMINIO}/respuestas.csv`)).toBe(false);
  });

  it('@TARE-1.10 la corrección no lleva nota en conjunto ni resultado de acertada o fallada', async () => {
    const correccion = await entregarT1(conT1Practicada(2, 2, 2));
    expect(Object.keys(correccion).sort()).toStrictEqual(['avisos', 'criterios', 'respuestaDeReferencia', 'tarea']);
  });

  it('@TARE-1.2 no hay autoevaluación: lo corrige la IA, que recibe el trabajo de la persona', async () => {
    const preparada = conT1Practicada(1, 1, 1);
    await entregarT1(preparada, 'Un trabajo concreto');
    expect(preparada.ia.correcciones.every(({ respuesta }) => respuesta === 'Un trabajo concreto')).toBe(true);
    expect(preparada.ia.correcciones.length).toBeGreaterThan(0);
  });
});

describe('entregarTrabajoDeTarea: rechazos', () => {
  it('@TARE-1.2 una tarea que no existe en el contenido aprobado se rechaza sin llamar a la IA', async () => {
    const preparada = conT1Practicada(1, 1, 1);
    const fallo = rechazo(
      await preparada.tareas.entregarTrabajoDeTarea({ dominio: DOMINIO, tarea: 'T9', trabajo: 'x' }),
    );
    expect(fallo.causa).toBe(CAUSA_TAREA_DESCONOCIDA);
    expect(preparada.ia.correcciones).toHaveLength(0);
  });

  it('@TARE-1.2 una tarea que la persona aún no ha practicado se rechaza sin llamar a la IA', async () => {
    const preparada = conT1Practicada(1, 1, 1);
    // Solo T1 está presentada: T2 existe, pero no se ha practicado.
    const fallo = rechazo(
      await preparada.tareas.entregarTrabajoDeTarea({ dominio: DOMINIO, tarea: 'T2', trabajo: 'x' }),
    );
    expect(fallo.causa).toBe(CAUSA_TAREA_NO_PRACTICADA);
    expect(preparada.ia.correcciones).toHaveLength(0);
  });

  it.each(['', '   ', '\n\t '])(
    '@TARE-1.2 un trabajo en blanco (%j) se rechaza sin llamar a la IA',
    async (trabajo) => {
      const preparada = conT1Practicada(1, 1, 1);
      const fallo = rechazo(await preparada.tareas.entregarTrabajoDeTarea({ dominio: DOMINIO, tarea: 'T1', trabajo }));
      expect(fallo.causa).toBe(CAUSA_TRABAJO_EN_BLANCO);
      expect(preparada.ia.correcciones).toHaveLength(0);
      expect(preparada.estado.tareas.correccionDe('T1')).toBeUndefined();
    },
  );

  it('@TARE-1.2 un rechazo no borra la corrección que ya había', async () => {
    const preparada = conT1Practicada(2, 2, 2);
    const anterior = await entregarT1(preparada);
    await preparada.tareas.entregarTrabajoDeTarea({ dominio: DOMINIO, tarea: 'T1', trabajo: ' ' });
    expect(preparada.estado.tareas.correccionDe('T1')).toStrictEqual(anterior);
  });

  it('@TARE-1.2 un dominio que no existe se rechaza', async () => {
    const preparada = conT1Practicada(1, 1, 1);
    const resultado = await preparada.tareas.entregarTrabajoDeTarea({ dominio: 'otro', tarea: 'T1', trabajo: 'x' });
    expect(resultado.ok).toBe(false);
  });
});

describe('entregarTrabajoDeTarea: la IA no rechaza nunca', () => {
  it('@TARE-1.9 sin IA configurada la corrección se acepta sin criterios', async () => {
    const preparada = conT1Practicada(2, 2, 2);
    preparada.quitarLaIa();
    const correccion = await entregarT1(preparada);
    expect(correccion).toStrictEqual({
      tarea: 'T1',
      criterios: [],
      respuestaDeReferencia: REFERENCIA,
      avisos: [AVISO],
    });
    expect(preparada.estado.tareas.correccionDe('T1')).toStrictEqual(correccion);
  });

  it('@TARE-1.9 con todas las pasadas ilegibles la corrección se acepta sin criterios', async () => {
    const preparada = conT1Practicada();
    preparada.ia.pasadaDe = () => Promise.resolve({ criterios: 'no es una lista' });
    const correccion = await entregarT1(preparada);
    expect(correccion.criterios).toStrictEqual([]);
    expect(correccion.avisos).toStrictEqual([AVISO]);
  });

  it('@TARE-1.9 una pasada que la IA rechaza no cuenta: se juntan las demás', async () => {
    // La IA solo da dos pasadas (niveles 2 y 2) y rechaza la tercera.
    const correccion = await entregarT1(conT1Practicada(2, 2));
    expect(correccion.criterios[0]).toMatchObject({ nivel: 2, notas: [2, 2] });
  });

  it('@TARE-1.9 una tarea sin referencia devuelve la respuesta de referencia vacía', async () => {
    const preparada = preparar();
    preparada.tareas.pedirTarea({ dominio: DOMINIO });
    preparada.tareas.pedirTarea({ dominio: DOMINIO });
    preparada.quitarLaIa();
    const resultado = await preparada.tareas.entregarTrabajoDeTarea({ dominio: DOMINIO, tarea: 'T2', trabajo: 'Algo' });
    expect(corregida(resultado).respuestaDeReferencia).toBe('');
  });
});
