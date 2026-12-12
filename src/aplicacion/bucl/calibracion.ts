import { diferenciaDeLaSemana } from '../../dominio/cali/diferencia.ts';
import type { DiferenciaDeLaSemana } from '../../dominio/cali/diferencia.ts';
import type { IntentoDeCalibracion } from '../../dominio/cali/intentos.ts';
import { pantallaDeCalibracion } from '../../dominio/cali/pantalla.ts';
import { siluetasDeCalibracion } from '../../dominio/cali/siluetas.ts';
import { tarjetasDeRetencion } from '../../dominio/cali/tarjetas.ts';
import type { IntentoDePrueba, TarjetasDeRetencion } from '../../dominio/cali/tarjetas.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { fechasDeRetencion, pruebaDeRetencionEnCurso } from '../../dominio/mast/criterio-dominio.ts';
import { esReservado } from '../../dominio/mast/transferencia.ts';
import { respuestaMostrada } from '../../dominio/recu/correccion.ts';
import { esAbierto } from '../comun/contenido.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import { parametroListaNumerica, parametroNumerico } from '../comun/parametros.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';
import { QUE_HACE_CADA_CONTEXTO } from '../comun/sesiones.ts';
import type { Intento } from '../diag/estado-respuestas.ts';
import type { Calibracion, CasosDeBucle, Tarjeta } from './bucle.ts';
import type { BucleEnCurso } from './estado-bucle.ts';

// El paso 2 del bucle: llama a las reglas de `src/dominio/cali/` (cali-reglas) y traduce a los tipos del bucle.
// Decisiones en «## Diseño» de docs/tickets/bucl-cierre.md. Este módulo no guarda nada propio: lo que ya se ha
// enseñado vive en `estado.bucle` (`tarjetas`, `tarjetasEnsenadas`).

/**
 * Los intentos de `estado.respuestas.intentos` como `IntentoDeCalibracion`, todos, en su orden:
 * - `origen`: `exploracion` y `prepregunta` por su contexto, `reintento` por el suyo, y los demás contextos
 *   (diagnóstico, práctica, repaso, intercalado, retención, transferencia) `intento`. Los dos contextos de
 *   experimento (`experimento_estudio`, `experimento_prueba`) no se pasan (CALI-12, CALI-13).
 * - Un intento que no es reintento y no tiene `confianza` no se pasa (no puede contar).
 * - `sinAyuda` es siempre `true`; `reservado` es el del ítem en el contenido (`esReservado`; `false` si el ítem ya
 *   no está en el contenido); `fecha`, `correcta`, `item`, `objetivo` los del intento.
 */
export function intentosDeCalibracion(situacion: Situacion): readonly IntentoDeCalibracion[] {
  return aIntentosDeCalibracion(situacion, situacion.estado.respuestas.intentos);
}

/** Lo mismo que `intentosDeCalibracion`, para los `intentos` que se pasen (un tramo de la semana, por ejemplo). */
function aIntentosDeCalibracion(
  { contenido }: Situacion,
  intentos: readonly Intento[],
): readonly IntentoDeCalibracion[] {
  // Un ítem que ya no está en el contenido no es reservado: no hay de dónde sacar que lo sea.
  const reservados = new Set(contenido.items.filter(esReservado).map((item) => item.id));
  return intentos.flatMap((intento): IntentoDeCalibracion[] => {
    const origen = QUE_HACE_CADA_CONTEXTO[intento.contexto].origenEnElBucle;
    if (origen === undefined) return [];
    const comunes = {
      item: intento.item,
      objetivo: intento.objetivo,
      correcta: intento.correcta,
      // En esta aplicación ningún intento se responde viendo la respuesta (plan §0, «Acierto sin ayuda»).
      sinAyuda: true,
      reservado: reservados.has(intento.item),
      fecha: intento.fecha,
    };
    if (origen === 'reintento') return [{ ...comunes, origen }];
    // Sin confianza no puede contar; solo el reintento puede no tenerla (@RECU-6.3).
    return intento.confianza === undefined ? [] : [{ ...comunes, origen, confianza: intento.confianza }];
  });
}

/** Lo que leen de `config/parametros/` las reglas de calibración. */
interface ReglasDeCalibracion {
  readonly semanasDeRetencion: readonly number[];
  readonly confianzaAltaMinima: number;
  readonly minimoItems: number;
}

function leerReglas(entorno: Entorno): ReglasDeCalibracion {
  const parametros = entorno.dependencias.leerParametros();
  return {
    semanasDeRetencion: parametroListaNumerica(parametros, 'retencion_diferida_semanas'),
    confianzaAltaMinima: parametroNumerico(parametros, 'confianza_alta_minima'),
    minimoItems: parametroNumerico(parametros, 'minimo_items_calibracion_visual'),
  };
}

/** Lo que necesita calcular las tarjetas de un objetivo: la situación, las reglas y todos los intentos ya traducidos. */
interface DatosDeCalibracion {
  readonly situacion: Situacion;
  readonly reglas: ReglasDeCalibracion;
  readonly intentos: readonly IntentoDeCalibracion[];
}

function datosDeCalibracion(entorno: Entorno, situacion: Situacion): DatosDeCalibracion {
  return { situacion, reglas: leerReglas(entorno), intentos: intentosDeCalibracion(situacion) };
}

/**
 * Desde cuándo estaba dominado el objetivo cuando se respondió el intento: la fecha del último cambio de
 * `cambiosDominado` anterior al intento, si fue a «dominado». Del mismo instante solo cuenta un cambio a
 * «dominado»: uno a «no dominado» es lo que causó este intento, porque una prueba con fallos quita el dominio en
 * el mismo instante y no por eso deja de ser la prueba. `undefined` si no estaba dominado entonces.
 */
function dominadoDesdeEntonces(objetivo: string, fecha: Date, { situacion }: DatosDeCalibracion): Date | undefined {
  const ultimo = situacion.estado.avance.cambiosDominado
    .filter(
      (cambio) =>
        cambio.objetivo === objetivo &&
        (cambio.fecha.getTime() < fecha.getTime() || (cambio.dominado && cambio.fecha.getTime() === fecha.getTime())),
    )
    .at(-1);
  return ultimo?.dominado === true ? ultimo.fecha : undefined;
}

/**
 * La prueba de retención de la última semana configurada: el primer intento de cada ítem entre los de contexto
 * `retencion` del objetivo cuya semana (la de `retencion_diferida_semanas` en la posición que da
 * `pruebaDeRetencionEnCurso`) es la mayor, contando las semanas desde que estaba dominado cuando se respondió
 * (`dominadoDesdeEntonces`): la prueba sigue ahí aunque fallarla haya quitado el dominio.
 */
function pruebaDeLaUltimaSemana(objetivo: string, lectura: DatosDeCalibracion): IntentoDePrueba[] {
  const { situacion, reglas } = lectura;
  const ultimaSemana = Math.max(...reglas.semanasDeRetencion);
  const primeros = new Map<string, IntentoDePrueba>();
  for (const intento of situacion.estado.respuestas.intentos) {
    if (intento.objetivo !== objetivo || intento.contexto !== 'retencion') continue;
    const dominadoDesde = dominadoDesdeEntonces(objetivo, intento.fecha, lectura);
    if (dominadoDesde === undefined) continue;
    const posicion = pruebaDeRetencionEnCurso(
      fechasDeRetencion(dominadoDesde, reglas.semanasDeRetencion),
      intento.fecha,
    );
    // Solo el primer intento de cada ítem es el de la prueba: un segundo no cambia lo que se dio por seguro.
    if (posicion === undefined || reglas.semanasDeRetencion[posicion] !== ultimaSemana || primeros.has(intento.item)) {
      continue;
    }
    const reservado = situacion.contenido.items.some((item) => item.id === intento.item && esReservado(item));
    primeros.set(intento.item, { item: intento.item, correcta: intento.correcta, reservado, fecha: intento.fecha });
  }
  return [...primeros.values()];
}

/** Las tarjetas de un objetivo con los datos de ahora, o `undefined` si no hay prueba o son menos que el mínimo. */
function tarjetasDelObjetivo(objetivo: string, lectura: DatosDeCalibracion): TarjetasDeRetencion | undefined {
  const prueba = pruebaDeLaUltimaSemana(objetivo, lectura);
  if (prueba.length === 0) return undefined;
  const { reglas } = lectura;
  return tarjetasDeRetencion({
    objetivo,
    semana: Math.max(...reglas.semanasDeRetencion),
    semanasDeRetencion: reglas.semanasDeRetencion,
    prueba,
    previos: lectura.intentos.filter((intento) => intento.objetivo === objetivo),
    confianzaAltaMinima: reglas.confianzaAltaMinima,
    minimoItems: reglas.minimoItems,
  });
}

/**
 * El objetivo del contenido, el primero en su orden, con tarjetas por enseñar que aún no están en
 * `estado.bucle.ultimo.tarjetasEnsenadas` (CALI-5.9); `undefined` si no hay ninguno.
 * Las tarjetas de un objetivo salen de su prueba de retención de la última semana configurada: se mira, en
 * todo el historial, el contexto `retencion` del objetivo; la semana de cada intento es la posición en
 * `retencion_diferida_semanas` que da `pruebaDeRetencionEnCurso(fechasDeRetencion(dominadoDesde, semanas), fecha)`, con el
 * `dominadoDesde` de cuando se respondió;
 * la prueba son los intentos de la semana mayor, el primero de cada ítem, y se pasa a `tarjetasDeRetencion`
 * con `confianza_alta_minima` y `minimo_items_calibracion_visual`. Un objetivo cuya prueba da `undefined`
 * (otra semana, o menos tarjetas que el mínimo) no tiene tarjetas.
 */
export function objetivoDeLasTarjetas(entorno: Entorno, situacion: Situacion): string | undefined {
  const lectura = datosDeCalibracion(entorno, situacion);
  const ensenadas = new Set(situacion.estado.bucle.ultimo?.tarjetasEnsenadas ?? []);
  // El orden del contenido decide cuál sale primero (CALI-5.9).
  return situacion.contenido.objetivos.find(
    (objetivo) => !ensenadas.has(objetivo.id) && tarjetasDelObjetivo(objetivo.id, lectura) !== undefined,
  )?.id;
}

/**
 * El paso 2 de `bucle`:
 * - `confianzaMedia`, `acierto` y `diferencia`: `diferenciaDeLaSemana` sobre los intentos de calibración de la
 *   semana del bucle (`estado.respuestas.intentos`, de `desde` a `hasta`), sin redondear; ausentes si no hay
 *   ninguno que cuente (CALI-2.2).
 * - `hayRespuestas`: `true` solo si `diferenciaDeLaSemana` devuelve algo, es decir, si algún intento de esa semana
 *   cuenta (origen `intento`, con confianza). Una semana con solo exploración, prepreguntas o reintentos da
 *   `false` (CALI-2.2, CALI-2.3): `hayRespuestas === (confianzaMedia !== undefined)`.
 * - Si `bucle.tarjetas` es un objetivo, la pantalla son sus tarjetas (recalculadas con `tarjetasDeRetencion`); si
 *   no, las siluetas de `siluetasDeCalibracion` sobre todos los intentos con `minimo_items_calibracion_visual`.
 *   La elección la hace `pantallaDeCalibracion`. El tercer argumento es el bucle y `nombreDe`; el título de cada silueta lleva `nombreDe(objetivo)`, el nombre con
 *   que se enseña el objetivo (D-PANT-47).
 * - `tarjetas` (con su objetivo), `recuento` (solo con tarjetas), `siluetas` y `textos` salen de esa pantalla.
 */
export function calibracionDelBucle(
  entorno: Entorno,
  situacion: Situacion,
  { bucle, nombreDe }: { readonly bucle: BucleEnCurso; readonly nombreDe: (objetivo: string) => string },
): Calibracion {
  const lectura = datosDeCalibracion(entorno, situacion);
  const diferencia = diferenciaDeLaSemanaDelBucle(situacion, bucle);
  const tarjetas = bucle.tarjetas === undefined ? undefined : tarjetasDelObjetivo(bucle.tarjetas, lectura);
  const pantalla = pantallaDeCalibracion({
    tarjetasPendientes: tarjetas === undefined ? [] : [tarjetas],
    // Las siluetas son de todos los intentos, no solo de la semana (CALI-4).
    siluetas: siluetasDeCalibracion(lectura.intentos, lectura.reglas.minimoItems, nombreDe),
  });
  return {
    hayRespuestas: diferencia !== undefined,
    ...sinIndefinidos({
      confianzaMedia: diferencia?.confianzaMedia,
      acierto: diferencia?.acierto,
      diferencia: diferencia?.diferencia,
      recuento: pantalla.tarjetas?.recuento,
    }),
    siluetas: pantalla.siluetas,
    tarjetas: tarjetasDelBucle(pantalla.tarjetas),
    textos: pantalla.textos,
  };
}

/** Las tarjetas del dominio como las del bucle: cada una lleva su objetivo, y la confianza solo la usa `abrirTarjeta`. */
function tarjetasDelBucle(delObjetivo: TarjetasDeRetencion | undefined): readonly Tarjeta[] {
  if (delObjetivo === undefined) return [];
  return delObjetivo.tarjetas.map(({ item, estado }) => ({ objetivo: delObjetivo.objetivo, item, estado }));
}

/**
 * CALI-2 sobre la semana del bucle. La semana del bucle es por índice (`desde`..`hasta`), no por fecha: se pasan
 * solo los intentos de ese tramo y una ventana que los incluye a todos (desde el primero, menos 1 ms, hasta el
 * más reciente), porque `diferenciaDeLaSemana` filtra por fecha.
 */
function diferenciaDeLaSemanaDelBucle(situacion: Situacion, bucle: BucleEnCurso): DiferenciaDeLaSemana | undefined {
  const tramo = situacion.estado.respuestas.intentos.slice(bucle.desde, bucle.hasta);
  const intentos = aIntentosDeCalibracion(situacion, tramo);
  if (intentos.length === 0) return undefined;
  const instantes = intentos.map((intento) => intento.fecha.getTime());
  return diferenciaDeLaSemana(intentos, {
    desde: new Date(Math.min(...instantes) - 1),
    hasta: new Date(Math.max(...instantes)),
  });
}

/**
 * `abrirTarjeta` (CALI-5.6): la tarjeta del ítem entre las de la última pantalla de calibración, la de
 * `estado.bucle.ultimo.tarjetas`. Devuelve `item`, `enunciado`, `respuestaCorrecta` (`respuestaMostrada`) y la
 * `confianza` de la tarjeta. No cambia el estado: abrirla no es un intento. Rechaza, con su motivo, si el
 * último bucle no enseñó tarjetas («No hay tarjetas de calibración que abrir.») o si el ítem no tiene
 * tarjeta en ellas («El ítem no tiene tarjeta en la última pantalla de calibración.»).
 */
export function abrirTarjeta(
  entorno: Entorno,
  peticion: Parameters<CasosDeBucle['abrirTarjeta']>[0],
): ReturnType<CasosDeBucle['abrirTarjeta']> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const objetivo = situacion.estado.bucle.ultimo?.tarjetas;
    if (objetivo === undefined) return rechazar('No hay tarjetas de calibración que abrir.');
    // Las tarjetas se recalculan como las enseñó el bucle: no se guardan, pero salen las mismas (CALI-5.6).
    const tarjeta = tarjetasDelObjetivo(objetivo, datosDeCalibracion(entorno, situacion))?.tarjetas.find(
      (candidata) => candidata.item === peticion.item,
    );
    const item = situacion.contenido.items.find((candidato) => candidato.id === peticion.item);
    if (tarjeta === undefined || item === undefined) {
      return rechazar('El ítem no tiene tarjeta en la última pantalla de calibración.');
    }
    return aceptar({
      item: item.id,
      enunciado: item.enunciado,
      respuestaCorrecta: esAbierto(item) ? item.respuesta.referencia : respuestaMostrada(item.respuesta),
      confianza: tarjeta.confianza,
    });
  });
}
