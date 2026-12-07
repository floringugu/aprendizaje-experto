import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ESQUEMA_DE_LA_CORRECCION } from '../../../../src/infraestructura/tare/esquema-del-examen.ts';
import { argumentosRegistrados, despuesDe, leer, usarCarpetaDePrueba } from '../mate/claude-code-de-prueba.ts';
import {
  bloqueDeLaEntrada,
  crearIa,
  pegaDeExamenes,
  PETICION_DE_CORRECCION,
  responder,
} from './ia-de-examenes-de-prueba.ts';

// `corregirRespuesta` de la IA del «Examen final» con Claude Code (TARE-4.2): una pasada de corrección de una pregunta
// abierta, una llamada. Lo que se lanza, lo que se le pide y lo que entrega, con una pega de `claude` como en
// `ia-de-examenes-en-pc.test.ts`, donde también están los rechazos que comparten las tres tareas. Que la entrega se
// lea bien (`leerPasada`) es del dominio, no de este adaptador.

usarCarpetaDePrueba();

/** Una pasada como la que da la IA: una nota por criterio de la rúbrica. */
const PASADA = {
  criterios: [
    { criterio: 'Argumento', nivel: 1, justificacion: 'Da un argumento, pero no cita la teoría.' },
    { criterio: 'Ejemplo', nivel: 0, justificacion: 'No hay ejemplo.' },
  ],
};

describe('corregirRespuesta: lo que se lanza', () => {
  it('@TARE-4.2 lanza el programa con solo `Read`, el modelo y el esfuerzo de por defecto y el esquema de la corrección', async () => {
    responder(PASADA);
    await crearIa(pegaDeExamenes()).corregirRespuesta(PETICION_DE_CORRECCION);
    expect(argumentosRegistrados()).toStrictEqual([
      '-p',
      '--tools',
      'Read',
      '--allowedTools',
      'Read',
      '--no-session-persistence',
      '--model',
      'opus',
      '--effort',
      'low',
      '--output-format',
      'json',
      '--json-schema',
      JSON.stringify(ESQUEMA_DE_LA_CORRECCION),
    ]);
  });

  it('@TARE-4.2 con modelo y esfuerzo pedidos los lanza en `--model` y `--effort`', async () => {
    responder(PASADA);
    await crearIa(pegaDeExamenes(), { modelo: 'sonnet', esfuerzo: 'high' }).corregirRespuesta(PETICION_DE_CORRECCION);
    expect(['--model', '--effort'].map(despuesDe)).toStrictEqual(['sonnet', 'high']);
  });

  it('@TARE-4.2 la entrada es la petición, una línea en blanco y el bloque de `corregir_respuesta`', async () => {
    responder(PASADA);
    await crearIa(pegaDeExamenes()).corregirRespuesta(PETICION_DE_CORRECCION);
    expect(bloqueDeLaEntrada()).toStrictEqual({
      tarea: 'corregir_respuesta',
      pregunta: 'Argumenta B.',
      rubrica: PETICION_DE_CORRECCION.rubrica,
      respuesta_de_referencia: 'Porque C, como dice la teoría.',
      ejemplos_por_nivel: PETICION_DE_CORRECCION.ejemplosPorNivel,
      respuesta: 'Porque D.',
    });
  });

  it('@TARE-4.2 la rúbrica va como la recibe, sin `nivel_que_basta`, y sin ejemplos si no los hay', async () => {
    responder(PASADA);
    await crearIa(pegaDeExamenes()).corregirRespuesta({ ...PETICION_DE_CORRECCION, ejemplosPorNivel: [] });
    const bloque = bloqueDeLaEntrada() as { rubrica: object[]; ejemplos_por_nivel: object[] };
    expect(bloque.ejemplos_por_nivel).toStrictEqual([]);
    expect(bloque.rubrica.map((criterio) => Object.keys(criterio))).toStrictEqual([
      ['criterio', 'niveles'],
      ['criterio', 'niveles'],
    ]);
  });

  it('@TARE-4.2 no escribe ningún documento: la carpeta de trabajo está vacía, y se borra al acabar', async () => {
    responder(PASADA);
    await crearIa(pegaDeExamenes()).corregirRespuesta(PETICION_DE_CORRECCION);
    expect(leer('listado.txt')).toBe('');
    const cwd = leer('cwd.txt').trim();
    expect(cwd).toContain('claude-code-examen-');
    expect(existsSync(cwd)).toBe(false);
  });
});

describe('corregirRespuesta: lo que entrega', () => {
  it('@TARE-4.2 da la entrega tal cual, sin validarla: la lee la aplicación con `leerPasada`', async () => {
    expect(await entregaDe(PASADA)).toStrictEqual(PASADA);
    const rara = { criterios: 'no es una lista', sobra: true };
    expect(await entregaDe(rara)).toStrictEqual(rara);
  });

  it.each([
    ['una lista', ['criterios']],
    ['un texto', 'criterios'],
    ['un número', 5],
  ])('@TARE-4.2 una entrega que es %s también se da tal cual', async (_caso, entrega) => {
    expect(await entregaDe(entrega)).toStrictEqual(entrega);
  });
});

/** Entrega `entrega` y da lo que devuelve `corregirRespuesta` con la petición de prueba. */
async function entregaDe(entrega: unknown): Promise<unknown> {
  responder(entrega);
  return crearIa(pegaDeExamenes()).corregirRespuesta(PETICION_DE_CORRECCION);
}
