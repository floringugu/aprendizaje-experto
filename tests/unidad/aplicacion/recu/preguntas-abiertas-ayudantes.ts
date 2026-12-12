import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ItemAbierto, RespuestaAbierta } from '../../../../src/aplicacion/comun/contenido.ts';
import type { IaDeExamenes, ParametrosJson, PeticionDeCorreccion } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import { exportarCsv } from '../../../../src/aplicacion/inst/csv.ts';
import { iniciarSesion } from '../../../../src/aplicacion/recu/practica.ts';
import {
  declararConfianzaEnPreguntaAbierta,
  responderPreguntaAbierta,
} from '../../../../src/aplicacion/recu/preguntas-abiertas.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { codificar, objetivo, problema } from '../comun/revision-fabricas.ts';
import { cola } from '../comun/sesion-de-dos-objetivos.ts';

// Lo que comparten los tests de las preguntas abiertas de la práctica (RECU-7): un dominio con la pregunta A1 (la
// del escenario, con el criterio «Argumento» de niveles 0 a 2 y el 2 como nivel que basta) y una IA de prueba que da,
// en cada pasada, la nota que se le diga. No es un fichero de tests: vitest solo recoge los *.test.ts.

const DOMINIO = 'ficticio';
export const ABIERTA = 'A1';
export const PETICION = { dominio: DOMINIO } as const;

/** Los valores de config/parametros/ que usan estos tests: 3 pasadas, 1 nivel de diferencia, la escala de la confianza y los de la sesión. */
const PARAMETROS: ParametrosJson = {
  umbral_dominio: { valor: 0.85 },
  items_entre_intento_y_reintento: { valor: 3 },
  aciertos_para_cerrar_item_en_sesion: { valor: 1 },
  correcciones_por_pregunta_abierta: { valor: 3 },
  diferencia_maxima_nota_dudosa: { valor: 1 },
  escala_confianza: { valor: { minimo: 0, maximo: 100, unidad: '%' } },
};

/** Los descriptores de «Argumento», del nivel 0 al 2. */
export const DESCRIPTORES = [
  'no da ningún argumento',
  'da un argumento, pero no lo apoya en la teoría',
  'da un argumento apoyado en la teoría',
];

export const RESPUESTA_DE_LA_ABIERTA: RespuestaAbierta = {
  rubrica: [
    {
      criterio: 'Argumento',
      niveles: DESCRIPTORES.map((descriptor, nivel) => ({ nivel, descriptor })),
      nivel_que_basta: 2,
    },
  ],
  referencia: 'El argumento correcto apoya la postura en la teoría T1.',
  ejemplos: [0, 1, 2].map((nivel) => ({ criterio: 'Argumento', nivel, ejemplo: `Ejemplo de nivel ${String(nivel)}` })),
};

/** A1, problema de O1 con la rúbrica de arriba; con `problema` por debajo, como los demás ítems de los tests. */
const ITEM_ABIERTO: ItemAbierto = { ...problema(ABIERTA), respuesta: RESPUESTA_DE_LA_ABIERTA };

/** Una IA de prueba, con las peticiones de corrección que ha recibido. */
export interface IaDePrueba extends IaDeExamenes {
  readonly peticiones: readonly PeticionDeCorreccion[];
}

const sinUso = (): never => {
  throw new Error('Este test no usa este método');
};

/**
 * Una IA que en la pasada `n` (contando desde 0) da `niveles[n]` en «Argumento»; las pasadas que sobran las
 * rechaza, y sin niveles las rechaza todas.
 */
export function iaQueDa(...niveles: number[]): IaDePrueba {
  const peticiones: PeticionDeCorreccion[] = [];
  return {
    peticiones,
    reconocerExamenes: sinUso,
    escribirExamen: sinUso,
    corregirRespuesta: (peticion) => {
      const nota = niveles[peticiones.length];
      peticiones.push(peticion);
      if (nota === undefined) {
        return Promise.reject(new Error('La IA no da más pasadas'));
      }
      const criterios = [
        { criterio: 'Argumento', nivel: nota, justificacion: `Justificación del nivel ${String(nota)}` },
      ];
      return Promise.resolve({ criterios });
    },
  };
}

/**
 * Un entorno con O1 (con A1 y cuatro problemas más, para que la sesión tenga con qué separar un fallo de su
 * reintento), el diagnóstico terminado y la IA dada (`undefined`: sin IA). `parametros` gana sobre los de arriba.
 */
export function entornoConIa(ia: IaDeExamenes | undefined, parametros: ParametrosJson = {}): Entorno {
  const { ficheros } = ficherosEnMemoria();
  const items = [ITEM_ABIERTO, ...['X1', 'X2', 'X3', 'X4'].map((id) => problema(id))];
  const contenido = {
    dominio: DOMINIO,
    objetivos: [objetivo('O1')],
    categorias: [],
    items,
    tareas: [],
  };
  ficheros.escribir(`contenido/${DOMINIO}.json`, codificar(contenido));
  const base = dependenciasDePrueba(ficheros, () => ({ ...PARAMETROS, ...parametros }));
  const entorno = { dependencias: { ...base, leerIaDeExamenes: () => ia }, persona: new EstadoPersona() };
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
  return entorno;
}

export function aceptado<T>(resultado: Resultado<T>): T {
  if (!resultado.ok) throw new Error(`Se esperaba éxito y fue un rechazo: ${resultado.motivo}`);
  return resultado.valor;
}

/** El motivo de un rechazo; vacío si el resultado se aceptó. */
export const motivoDe = (resultado: Resultado<unknown>): string => (resultado.ok ? '' : resultado.motivo);

export const estadoDe = (entorno: Entorno) => entorno.persona.estadoDe(DOMINIO);
export const intentos = (entorno: Entorno) => estadoDe(entorno).respuestas.intentos;
/** Los ítems que quedan por presentar, en orden (el que vuelve lleva ↺): sin la instrucción, que `enTexto` pone entre ángulos. */
export const colaDeLaSesion = (entorno: Entorno): string[] =>
  cola(estadoDe(entorno)).filter((entrada) => !entrada.startsWith('<'));

/** Inicia la sesión de práctica de O1. Su cola empieza por A1, y un fallo suyo vuelve tras tres ítems de otros. */
export const practicar = (entorno: Entorno) =>
  iniciarSesion(entorno, { ...PETICION, tipo: 'practica', objetivo: 'O1' });

export function responder(entorno: Entorno, respuesta: string, contexto: ContextoRespuesta = 'practica') {
  return responderPreguntaAbierta(entorno, { ...PETICION, item: ABIERTA, contexto, respuesta });
}

export function declarar(entorno: Entorno, item = ABIERTA) {
  return declararConfianzaEnPreguntaAbierta(entorno, { ...PETICION, item, confianza: 3 });
}

/** La persona responde A1 en la práctica y declara su confianza: lo que pasa después es la corrección. */
export async function responderYDeclarar(entorno: Entorno) {
  aceptado(await responder(entorno, 'Mi respuesta'));
  return aceptado(await declarar(entorno));
}

/** Las filas de respuestas.csv, cada una como columna → valor. */
export function filasDeRespuestas(entorno: Entorno): readonly Readonly<Record<string, string>>[] {
  const [cabecera = [], ...filas] = aceptado(exportarCsv(entorno, { fichero: 'respuestas.csv' }))
    .trim()
    .split('\n')
    .map((linea) => linea.split(','));
  return filas.map((fila) => Object.fromEntries(cabecera.map((columna, posicion) => [columna, fila[posicion] ?? ''])));
}
