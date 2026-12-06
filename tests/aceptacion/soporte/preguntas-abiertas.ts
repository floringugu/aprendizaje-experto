import assert from 'node:assert/strict';
import type { ItemContenido } from '../../../src/aplicacion/comun/contenido.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';
import type { ContextoRespuesta } from '../../../src/aplicacion/comun/sesiones.ts';
import type {
  CorreccionDeAbierta,
  ResultadoDeAbierta,
  ResultadoDeCorregir,
  RespuestaDeAbiertaRecogida,
} from '../../../src/aplicacion/recu/preguntas-abiertas.ts';
import type { CorreccionDePregunta } from '../../../src/aplicacion/tare/examen-final.ts';
import { presente } from './comprobar.ts';
import { filasDelDominio } from './csv.ts';
import type { AbiertaDePractica } from './escenario-recuperacion.ts';
import type { FilaCsv } from './csv.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { iniciarSesionDePractica } from './sesion.ts';

// Las preguntas abiertas de la práctica (RECU-7). La pregunta se declara en el contenido de prueba con su rúbrica,
// su referencia y sus ejemplos en `respuesta`; la persona la responde, declara su confianza y la IA de los
// exámenes (la misma de TARE-4) la corrige. Los pasos compartidos con TARE-4 y RECU-6 miran aquí si el ítem es una
// abierta de práctica y, si lo es, se apoyan en estas funciones.

const RESPUESTA_DE_LA_PERSONA = 'Respuesta de la persona';
/** Las pasadas de corrección que da el parámetro `correcciones_por_pregunta_abierta` por defecto. */
export const PASADAS_POR_DEFECTO = 3;
const JUSTIFICACION_POR_DEFECTO = 'Justificación de la IA';

/** Lo que el ítem lleva en `respuesta` en el contenido: la rúbrica, la referencia y un ejemplo por nivel. */
function respuestaDeContenido(abierta: AbiertaDePractica): ItemContenido['respuesta'] {
  const respuesta = {
    rubrica: [
      {
        criterio: abierta.criterio,
        niveles: abierta.niveles,
        nivel_que_basta: abierta.nivelQueBasta,
      },
    ],
    referencia: abierta.referencia,
    ejemplos: abierta.niveles.map(({ nivel }) => ({
      criterio: abierta.criterio,
      nivel,
      ejemplo: `Ejemplo de nivel ${String(nivel)}`,
    })),
  };
  // `ItemContenido` aún no admite la pregunta abierta (lo añade recu-preguntas-abiertas): es el único punto
  // donde el soporte la declara, como `agregarItemNumerico` con las respuestas numéricas.
  return respuesta as unknown as ItemContenido['respuesta'];
}

function escribirEnElContenido(actual: Mundo, abierta: AbiertaDePractica): void {
  const contenido = actual.contenido();
  const respuesta = respuestaDeContenido(abierta);
  if (contenido.items.some((item) => item.id === abierta.id)) {
    contenido.items = contenido.items.map((item) => (item.id === abierta.id ? { ...item, respuesta } : item));
  } else {
    contenido.agregarItem({ id: abierta.id, objetivo: abierta.objetivo, respuesta });
  }
}

/** Declara la pregunta abierta en el contenido; basta, por defecto, el nivel más alto de su criterio. */
export function declararAbierta(
  actual: Mundo,
  datos: Pick<AbiertaDePractica, 'id' | 'objetivo' | 'criterio' | 'niveles'>,
): void {
  const abierta: AbiertaDePractica = {
    ...datos,
    nivelQueBasta: Math.max(...datos.niveles.map(({ nivel }) => nivel)),
    referencia: `Respuesta de referencia de ${datos.id}`,
  };
  actual.recuperacion.abiertas.set(abierta.id, abierta);
  escribirEnElContenido(actual, abierta);
}

export function esAbiertaDePractica(actual: Mundo, id: string): boolean {
  return actual.recuperacion.abiertas.has(id);
}

function abiertaDe(actual: Mundo, id: string): AbiertaDePractica {
  return presente(actual.recuperacion.abiertas.get(id), `la pregunta abierta ${id}`);
}

/** Cambia el nivel que basta para acertar la pregunta en uno de sus criterios. */
export function fijarNivelQueBasta(
  actual: Mundo,
  cambio: { readonly id: string; readonly criterio: string; readonly nivel: number },
): void {
  const { id, criterio, nivel } = cambio;
  const abierta = abiertaDe(actual, id);
  assert.equal(abierta.criterio, criterio, `${id} no tiene el criterio «${criterio}»`);
  const cambiada = { ...abierta, nivelQueBasta: nivel };
  actual.recuperacion.abiertas.set(id, cambiada);
  escribirEnElContenido(actual, cambiada);
}

export function fijarReferencia(actual: Mundo, id: string, referencia: string): void {
  const cambiada = { ...abiertaDe(actual, id), referencia };
  actual.recuperacion.abiertas.set(id, cambiada);
  escribirEnElContenido(actual, cambiada);
}

export function enunciadoDeAbierta(actual: Mundo, id: string): string {
  return actual.contenido().item(id).enunciado;
}

/** Hacen falta ítems de otros para que la sesión tenga con qué ocupar los que separan el fallo del reintento. */
export function asegurarOtrosItems(actual: Mundo, objetivo: string, cantidad: number): void {
  const contenido = actual.contenido();
  const otros = contenido.itemsDe(objetivo).filter((item) => !esAbiertaDePractica(actual, item.id));
  for (let n = otros.length; n < cantidad; n += 1) {
    contenido.agregarItem({ id: `X${String(n + 1)}`, objetivo });
  }
}

/** La IA de prueba da, en cada pasada, el nivel y la justificación de esa pasada para el criterio. */
export function corregirCriterio(
  actual: Mundo,
  criterio: string,
  pasada: (vez: number) => { readonly nivel: number; readonly justificacion: string },
): void {
  actual.externos.iaDeExamenes.correccion = (_peticion, vez) => ({ criterios: [{ criterio, ...pasada(vez) }] });
}

/** La IA da en cada pasada el nivel que dice `niveles`, con su justificación por defecto. */
export function corregirConNiveles(actual: Mundo, criterio: string, niveles: readonly number[]): void {
  corregirCriterio(actual, criterio, (vez) => ({
    nivel: niveles[vez - 1] ?? -1,
    justificacion: JUSTIFICACION_POR_DEFECTO,
  }));
}

/** La IA no responde a la corrección: la de prueba, sin corrección preparada, rechaza la petición. */
export function sinRespuestaDeLaIa(actual: Mundo): void {
  actual.externos.iaDeExamenes.correccion = undefined;
}

/** Cuántas veces pidió la aplicación a la IA que corrigiera la pregunta. */
export function vecesCorregida(actual: Mundo, id: string): number {
  const enunciado = enunciadoDeAbierta(actual, id);
  return actual.externos.iaDeExamenes.peticionesDeCorreccion.filter((peticion) => peticion.pregunta === enunciado)
    .length;
}

// --- Lo que hace la persona ------------------------------------------------------------------------------------

/**
 * La persona ve la pregunta y envía su respuesta (puede ser en blanco). Devuelve lo que la aplicación contesta,
 * sin darlo por bueno, y lo recuerda.
 */
export async function enviarRespuesta(
  actual: Mundo,
  peticion: { readonly item: string; readonly contexto: ContextoRespuesta; readonly respuesta: string },
): Promise<Resultado<RespuestaDeAbiertaRecogida>> {
  await actual.listoAsincrono();
  if (actual.diagnosticoPrevio) {
    actual.terminarDiagnosticoSinItems();
  }
  const app = actual.aplicacion();
  const { dominio } = actual;
  const { item, contexto } = peticion;
  actual.presentado = aceptado(app.presentarItem({ dominio, item, contexto }));
  const recogida = await app.responderPreguntaAbierta({ dominio, item, contexto, respuesta: peticion.respuesta });
  actual.recuperacion.ultimaAbierta = item;
  actual.recuperacion.recogida = recogida;
  return recogida;
}

/** La persona declara su confianza y la IA corrige; la aplicación contesta con el resultado. */
async function declararConfianza(actual: Mundo, item: string): Promise<ResultadoDeCorregir> {
  const resultado = aceptado(
    await actual
      .aplicacion()
      .declararConfianzaEnPreguntaAbierta({ dominio: actual.dominio, item, confianza: actual.confianza }),
  );
  actual.recuperacion.corregidas.set(item, resultado);
  return resultado;
}

/**
 * El recorrido completo de un intento: la persona responde, y si la aplicación le pide la confianza, la declara.
 * En un reintento la corrección llega con la respuesta. Una pregunta corregida como acertada o fallada es el
 * intento que cuenta para el dominio.
 */
export async function responderYDeclarar(
  actual: Mundo,
  peticion: { readonly item: string; readonly contexto?: ContextoRespuesta; readonly respuesta?: string },
): Promise<ResultadoDeCorregir> {
  const { item } = peticion;
  const contexto = peticion.contexto ?? 'practica';
  const respuesta = peticion.respuesta ?? RESPUESTA_DE_LA_PERSONA;
  if (contexto === 'practica' && actual.sesion === undefined) {
    iniciarSesionDePractica(actual, { objetivo: actual.contenido().item(item).objetivo });
  }
  const recogida = aceptado(await enviarRespuesta(actual, { item, contexto, respuesta }));
  const resultado = recogida.esperandoConfianza ? await declararConfianza(actual, item) : recogida.correccion;
  actual.recuperacion.corregidas.set(item, resultado);
  if (resultado.corregida && resultado.correccion.resultado !== 'dudosa' && contexto === 'practica') {
    actual.intentos.set(item, resultado.correccion.resultado === 'acertada');
  }
  return resultado;
}

/** La persona falla la pregunta en su primer intento de la sesión: la IA da el nivel 0 en las tres pasadas. */
export async function fallarAbiertaEnElPrimerIntento(actual: Mundo, item: string): Promise<void> {
  const abierta = abiertaDe(actual, item);
  asegurarOtrosItems(actual, abierta.objetivo, 3);
  corregirConNiveles(
    actual,
    abierta.criterio,
    Array.from({ length: PASADAS_POR_DEFECTO }, () => 0),
  );
  const resultado = await responderYDeclarar(actual, { item });
  assert.ok(
    resultado.corregida && resultado.correccion.resultado === 'fallada',
    `${item} no quedó fallada en el primer intento`,
  );
  actual.recuperacion.itemFallado = item;
  actual.recuperacion.repasosTrasElFallo = aceptado(actual.aplicacion().consultarRepasos({ dominio: actual.dominio }));
}

// --- Lo que ve la persona ---------------------------------------------------------------------------------------

export function resultadoDeCorregirDe(actual: Mundo, item: string): ResultadoDeCorregir {
  return presente(actual.recuperacion.corregidas.get(item), `lo que contestó la aplicación al corregir ${item}`);
}

/** Cómo quedó la pregunta; falla si la IA no pudo corregirla. */
export function resultadoDeAbierta(actual: Mundo, item: string): ResultadoDeAbierta {
  const resultado = resultadoDeCorregirDe(actual, item);
  assert.ok(resultado.corregida, `La IA no pudo corregir ${item}`);
  return resultado.correccion.resultado;
}

/** Si la pregunta cuenta, como acierto o como fallo: la nota dudosa y la que no se pudo corregir, no. */
export function cuentaComoIntento(actual: Mundo, item: string): boolean {
  const resultado = resultadoDeCorregirDe(actual, item);
  return resultado.corregida && resultado.correccion.resultado !== 'dudosa';
}

/** Consulta la corrección a la aplicación y la deja, con la forma de la del examen, donde la leen los pasos de TARE. */
export function correccionDeAbierta(actual: Mundo, item: string): CorreccionDePregunta {
  const correccion: CorreccionDeAbierta = aceptado(
    actual.aplicacion().consultarCorreccionDePreguntaAbierta({ dominio: actual.dominio, item }),
  );
  actual.recuperacion.ultimaCorreccion = correccion;
  const { item: pregunta, ...resto } = correccion;
  const comoLaDelExamen: CorreccionDePregunta = { ...resto, pregunta };
  actual.tareas.correccion = comoLaDelExamen;
  return comoLaDelExamen;
}

/** Las filas de `respuestas.csv` del ítem, en el dominio del escenario. */
export function filasDeRespuestas(actual: Mundo, item: string): readonly FilaCsv[] {
  return filasDelDominio(actual, 'respuestas.csv').filter((fila) => fila['item'] === item);
}
