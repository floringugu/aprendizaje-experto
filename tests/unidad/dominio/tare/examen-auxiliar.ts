// Auxiliares de los tests de `examen-final.ts`: un examen válido como lo escribiría la IA, al que cada test le
// estropea una sola cosa, y exámenes ya comprobados escritos a mano.

import {
  comprobarExamen,
  leerExamen,
  type CodigoDeFalta,
  type ContextoDelExamen,
  type ExamenComprobado,
  type Falta,
  type ModeloDelExamen,
  type PreguntaDelExamen,
} from '../../../../src/dominio/tare/examen-final.ts';

export type Json = Record<string, unknown>;

// --- Un examen válido como lo escribiría la IA, al que cada test le estropea una sola cosa ---

export function cerrada(id: string, objetivo = 'O1', cambios: Json = {}): Json {
  return {
    tipo: 'cerrada',
    id,
    objetivo,
    enunciado: `Enunciado de ${id}`,
    opciones: ['a', 'b', 'c'],
    correcta: 'b',
    ...cambios,
  };
}

export function abierta(id: string, objetivo = 'O1', cambios: Json = {}): Json {
  return {
    tipo: 'abierta',
    id,
    objetivo,
    enunciado: `Enunciado de ${id}`,
    rubrica: [
      {
        criterio: 'Argumento',
        niveles: [
          { nivel: 1, descriptor: 'da un argumento' },
          { nivel: 2, descriptor: 'lo apoya en la teoría' },
        ],
        nivel_que_basta: 2,
      },
    ],
    respuesta_de_referencia: 'Una respuesta de referencia',
    ejemplos_por_nivel: [
      { nivel: 1, ejemplo: 'Ejemplo del nivel 1' },
      { nivel: 2, ejemplo: 'Ejemplo del nivel 2' },
    ],
    ...cambios,
  };
}

export const MODELO: Json = {
  documento: 'parcial-2024.pdf',
  preguntas_cerradas: 3,
  preguntas_abiertas: 1,
  minutos: 90,
};

export function examenValido(cambios: Json = {}): Json {
  return {
    modelos: [MODELO],
    duracion: { minutos: 90, propuesta_por_la_ia: false },
    preguntas: [cerrada('C1', 'O1'), cerrada('C2', 'O2'), cerrada('C3', 'O3'), abierta('A1', 'O1')],
    ...cambios,
  };
}

/** Con la duración propuesta por la IA: así un modelo mal escrito no deja además sin duración al examen. */
export function conDuracionDeLaIa(cambios: Json): Json {
  return examenValido({ duracion: { minutos: 60, propuesta_por_la_ia: true }, ...cambios });
}

/** El examen con sus preguntas en lugar de las de por defecto. */
export function conPreguntas(...preguntas: Json[]): Json {
  return examenValido({ preguntas });
}

/** El examen con una abierta cuyas propiedades se cambian. */
export function conAbierta(cambios: Json): Json {
  return conPreguntas(cerrada('C1'), abierta('A1', 'O1', cambios));
}

export const FORMATO: Falta = { codigo: 'formato_no_valido' };

export function deLaPregunta(codigo: CodigoDeFalta, pregunta: string): Falta {
  return { codigo, pregunta };
}

export function faltasDeLeer(json: unknown): readonly Falta[] | 'sin faltas' {
  const lectura = leerExamen(json);
  return lectura.ok ? 'sin faltas' : lectura.faltas;
}

export const O1_O2_O3: ContextoDelExamen = {
  objetivos: ['O1', 'O2', 'O3'],
  enunciadosDelContenido: [],
  enunciadosDeExamenes: [],
};

export function faltasDeComprobar(
  json: unknown,
  contexto: ContextoDelExamen = O1_O2_O3,
): readonly Falta[] | 'sin faltas' {
  const lectura = comprobarExamen(json, contexto);
  return lectura.ok ? 'sin faltas' : lectura.faltas;
}

// --- Examenes ya comprobados, escritos a mano ---

export function modelo(campos: Partial<ModeloDelExamen> = {}): ModeloDelExamen {
  return { preguntas_cerradas: 6, preguntas_abiertas: 4, ...campos };
}

export function cerradaComprobada(id: string, objetivo: string, correcta = 'b'): PreguntaDelExamen {
  return { tipo: 'cerrada', id, objetivo, enunciado: `Enunciado de ${id}`, opciones: ['a', 'b', 'c'], correcta };
}

export function abiertaComprobada(id: string, objetivo: string): PreguntaDelExamen {
  return {
    tipo: 'abierta',
    id,
    objetivo,
    enunciado: `Enunciado de ${id}`,
    rubrica: [{ criterio: 'Argumento', niveles: [{ nivel: 1, descriptor: 'da un argumento' }], nivel_que_basta: 1 }],
    respuesta_de_referencia: 'Una respuesta',
    ejemplos_por_nivel: [{ nivel: 1, ejemplo: 'Un ejemplo' }],
  };
}

export function examenComprobado(
  modelos: readonly ModeloDelExamen[],
  duracion: ExamenComprobado['duracion'],
  preguntas: readonly PreguntaDelExamen[] = [cerradaComprobada('C1', 'O1')],
): ExamenComprobado {
  return { modelos, duracion, preguntas };
}
