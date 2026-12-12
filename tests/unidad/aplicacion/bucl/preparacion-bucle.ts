// Lo que comparten los tests de los casos del bucle semanal (BUCL): un entorno con contenido, un reloj que se
// mueve y los parámetros que se cambian entre llamadas. No es un fichero de tests: vitest solo recoge los *.test.ts.
import type { CasosDeBucle, ResultadoBucle } from '../../../../src/aplicacion/bucl/bucle.ts';
import { crearCasosDeBucle } from '../../../../src/aplicacion/bucl/casos-de-bucle.ts';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { Entorno, EstadoDominio, Situacion } from '../../../../src/aplicacion/comun/estado.ts';
import { EstadoPersona, enDominio } from '../../../../src/aplicacion/comun/estado.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Ficheros, ParametrosJson, PlanificadorFsrs } from '../../../../src/aplicacion/comun/puertos.ts';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import { MS_POR_DIA } from '../../../../src/dominio/comun/unidades.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import {
  REGLAS_DE_PRUEBA,
  ejemploDePasos,
  escribirMesa,
  item,
  mesaDe,
  objetivo,
  problema,
} from '../comun/revision-fabricas.ts';

export const DOMINIO = 'ficticio';
export const UN_MILISEGUNDO = 1;
/** El inicio de un bucle ya ejecutado y la hora del reloj al empezar: de aquí cuentan los plazos. */
export const INICIO = new Date('2026-03-02T09:00:00Z');

/** Una fecha a tantos días (y milisegundos) de `desde`. */
export function despues(desde: Date, dias: number, milisegundos = 0): Date {
  return new Date(desde.getTime() + dias * MS_POR_DIA + milisegundos);
}

/**
 * Los parámetros del bucle, todos distintos de los de `config/parametros/` para ver que se leen: una periodicidad
 * de 7 días, el umbral de retirada en 0,75, dos pasos por ajuste, la retención de FSRS en 0,85, pruebas de retención a las 2 y 5
 * semanas, confianza alta desde 70 y tres ítems como mínimo para una silueta o unas tarjetas.
 */
export const PARAMETROS_DEL_BUCLE: ParametrosJson = {
  periodicidad_bucle_dias: { valor: 7 },
  umbral_retirada_ayuda: { valor: 0.75 },
  pasos_retirados_por_ajuste: { valor: 2 },
  retencion_objetivo_fsrs: { valor: 0.85 },
  retencion_diferida_semanas: { valor: [2, 5] },
  corte_bronce_ii: { valor: 0.5 },
  corte_bronce_iii: { valor: 0.7 },
  confianza_alta_minima: { valor: 70 },
  minimo_items_calibracion_visual: { valor: 3 },
  escala_confianza: { valor: { minimo: 0, maximo: 100, unidad: '%' } },
  planificador_algoritmo: { valor: { principal: 'sm2', alternativa: 'fsrs' } },
  // Las reglas del nombre y del icono, que lee la respuesta única a «con qué nombre se enseña un objetivo» (MATE-10).
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_PRUEBA.maximo },
  catalogo_iconos_objetivo: { valor: REGLAS_DE_PRUEBA.catalogo },
};

/** La misma configuración sin ese parámetro. */
export function sin(parametros: ParametrosJson, nombre: string): ParametrosJson {
  return Object.fromEntries(Object.entries(parametros).filter(([clave]) => clave !== nombre));
}

/** El objetivo con el nombre y el icono que le da MATE-10 al aprobarse. */
function conNombre(pieza: ObjetivoContenido, nombre: string, icono: string): ObjetivoContenido {
  return { ...pieza, nombre, icono };
}

/**
 * El contenido: O1 con dos ejemplos de 5 y 3 pasos, O2 con uno de 4 y O3 sin ejemplos. H1 a H4 son hechos de
 * O1; P1 a P4, problemas de O1; Q1 y Q2, problemas de O2; R1, un problema de O3.
 */
function contenidoDelBucle(ficheros: Ficheros): void {
  const objetivos = [
    conNombre(objetivo('O1', [ejemploDePasos('E1', 5), ejemploDePasos('E2', 3)]), 'Límites', 'i1'),
    conNombre(objetivo('O2', [ejemploDePasos('E3', 4)]), 'Derivadas', 'i2'),
    conNombre(objetivo('O3'), 'Integrales', 'i1'),
  ];
  const items = [
    ...['H1', 'H2', 'H3', 'H4'].map((id) => item(id)),
    ...['P1', 'P2', 'P3', 'P4'].map((id) => problema(id)),
    ...['Q1', 'Q2'].map((id) => problema(id, undefined, 'O2')),
    problema('R1', undefined, 'O3'),
  ];
  escribirMesa(ficheros, mesaDe({}, { objetivos, items }), DOMINIO);
}

/** Un FSRS que no se espera usar: con SM-2 o sin tarjetas, llamarlo es un error. */
const FSRS_SIN_USO: PlanificadorFsrs = {
  programar: () => {
    throw new Error('Este test no programa con FSRS');
  },
  recalcular: () => {
    throw new Error('Este test no recalcula con FSRS');
  },
};

export interface Preparado {
  readonly entorno: Entorno;
  readonly casos: CasosDeBucle;
  readonly estado: EstadoDominio;
  readonly ficheros: Ficheros;
  /** Mueve el reloj. */
  readonly fijarAhora: (ahora: Date) => void;
  /** Sustituye los parámetros del bucle por estos, desde la siguiente lectura. */
  readonly fijarParametros: (parametros: ParametrosJson) => void;
}

/** Un entorno con el contenido de arriba, el reloj en `ahora` y esos parámetros; el diagnóstico sin terminar. */
export function prepararBucle(
  ahora: Date = INICIO,
  parametros: ParametrosJson = PARAMETROS_DEL_BUCLE,
  fsrs: PlanificadorFsrs = FSRS_SIN_USO,
): Preparado {
  const { ficheros } = ficherosEnMemoria();
  contenidoDelBucle(ficheros);
  let reloj = ahora;
  let actuales = parametros;
  const base = dependenciasDePrueba(ficheros, () => actuales);
  // `leerParametros` de la base mezcla los del planificador de fondo; aquí mandan los de `actuales`.
  const dependencias = {
    ...base,
    reloj: { ahora: () => reloj },
    leerParametros: () => actuales,
    planificadorFsrs: fsrs,
  };
  const persona = new EstadoPersona();
  const entorno: Entorno = { dependencias, persona };
  return {
    entorno,
    casos: crearCasosDeBucle(entorno),
    estado: persona.estadoDe(DOMINIO),
    ficheros,
    fijarAhora: (nuevo) => {
      reloj = nuevo;
    },
    fijarParametros: (nuevos) => {
      actuales = nuevos;
    },
  };
}

/** Un intento registrado: sin `contexto` es de práctica, sin `correcta`, acertado y sin `fecha`, del `INICIO`. */
export interface DatosDeIntento {
  readonly fecha?: Date;
  readonly item: string;
  readonly objetivo: string;
  readonly correcta?: boolean;
  readonly contexto?: ContextoRespuesta;
  readonly confianza?: number;
}

export function registrar(estado: EstadoDominio, datos: DatosDeIntento): void {
  const { confianza } = datos;
  estado.respuestas.registrarIntento({
    fecha: datos.fecha ?? INICIO,
    contexto: datos.contexto ?? 'practica',
    item: datos.item,
    objetivo: datos.objetivo,
    correcta: datos.correcta ?? true,
    pasosRetirados: 0,
    ...(confianza === undefined ? {} : { confianza }),
  });
}

/** Registra `total` intentos en práctica del mismo ítem, `aciertos` de ellos acertados (los primeros). */
export function registrarVarios(
  estado: EstadoDominio,
  datos: Pick<DatosDeIntento, 'item' | 'objetivo'>,
  { total, aciertos }: { readonly total: number; readonly aciertos: number },
): void {
  for (let indice = 0; indice < total; indice += 1) {
    registrar(estado, { ...datos, correcta: indice < aciertos });
  }
}

export const PETICION = { dominio: DOMINIO };

/** Los parámetros del bucle con FSRS como algoritmo principal. */
export const CON_FSRS: ParametrosJson = {
  ...PARAMETROS_DEL_BUCLE,
  planificador_algoritmo: { valor: { principal: 'fsrs', alternativa: 'sm2' } },
};

/** El contenido y el estado del dominio, como los ve un caso de uso. */
export function situacionDe({ entorno }: Preparado): Situacion {
  const situacion = enDominio(entorno, DOMINIO, (dentro) => aceptar(dentro));
  if (!situacion.ok) throw new Error(situacion.motivo);
  return situacion.valor;
}

/** Ejecuta el bucle y espera que lo presente. */
export function ejecutar({ casos }: Preparado): ResultadoBucle {
  const resultado = casos.ejecutarBucle(PETICION);
  if (!resultado.ok) throw new Error(resultado.motivo);
  return resultado.valor;
}
