// Los rangos de MAST aplicados a la persona (MAST-9 a MAST-12): reúne lo que ya se registra y se lo da a las
// funciones de `src/dominio/mast/rangos.ts`. No guarda nada y no escribe ningún fichero (MAST-9.7); el rango sale
// con la configuración de cada llamada, así que un cambio de `retencion_diferida_semanas` o de los cortes cuenta
// enseguida (MAST-9.6, MAST-10.2).
import { medirAcierto } from '../../dominio/mast/acierto.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { esFaseAvanzada } from '../../dominio/mast/fases.ts';
import type { RangoCalculado } from '../../dominio/mast/rangos.ts';
import { rangoDeDominio, rangoDeObjetivo } from '../../dominio/mast/rangos.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import { parametroListaNumerica, parametroNumerico } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';
import { evaluarNivelExperto } from '../tare/nivel-experto.ts';
import { intentosQueCuentanDesde, itemsEIntentosDelObjetivo } from './criterio-dominio.ts';
import type { CasosDeDominio, RangoDeDominio, RangoDeObjetivo } from './dominio.ts';

type PeticionObjetivo = Parameters<CasosDeDominio['consultarRangoDeObjetivo']>[0];

/**
 * Rechaza un objetivo que no existe, como `evaluarObjetivo`. Con la fecha del reloj, lee de la situación del dominio:
 * `dominadoDesde` del avance; si hay intentos y el acierto sin ayuda, con los mismos ítems e intentos que
 * `reevaluarObjetivo` (sin reservados, sin reintentos, y solo los posteriores a `intentosCuentanDesde`); la fecha de
 * cada intento de contexto `retencion` del objetivo; y `retencion_diferida_semanas`, `corte_bronce_ii` y
 * `corte_bronce_iii` de la configuración. No reevalúa el dominio ni cambia el estado.
 */
export function consultarRangoDeObjetivo(entorno: Entorno, peticion: PeticionObjetivo): Resultado<RangoDeObjetivo> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    if (!situacion.contenido.objetivos.some((candidato) => candidato.id === peticion.objetivo)) {
      return rechazar(`No existe el objetivo ${peticion.objetivo}.`);
    }
    return aceptar({
      objetivo: peticion.objetivo,
      ...rangoDelObjetivo(entorno, situacion, { objetivo: peticion.objetivo }),
    });
  });
}

/**
 * El rango de un objetivo que existe, con la configuración de ahora y sin escribir nada en el estado. Con `hasta`,
 * el que tenía ese día: solo cuentan los intentos, los cambios de dominio, los exámenes finales entregados y las
 * pruebas de retención de esa fecha o anteriores (la misma sí cuenta); sin él, el de ahora. `bucl-rangos` lo usa para
 * decir qué cambió desde el bucle anterior (BUCL-4).
 */
export function rangoDelObjetivo(
  entorno: Entorno,
  situacion: Situacion,
  { objetivo, hasta }: { readonly objetivo: string; readonly hasta?: Date | undefined },
): RangoCalculado {
  const parametros = entorno.dependencias.leerParametros();
  const { estado } = situacion;
  // La misma selección de ítems e intentos que usa `reevaluarObjetivo`: el rango y el dominio no pueden discrepar.
  const { items, ultimoIntento } = itemsEIntentosDelObjetivo(situacion, objetivo, {
    cuentanDesde: intentosQueCuentanDesde(parametros, situacion, hasta),
    hasta,
  });
  const medida = medirAcierto(items, ultimoIntento);
  return rangoDeObjetivo({
    dominadoDesde: estado.avance.dominadoDesde(objetivo, hasta),
    hayIntentos: medida.itemsSinIntento < items.length,
    aciertoSinAyuda: medida.aciertoSinAyuda,
    cortes: {
      bronceII: parametroNumerico(parametros, 'corte_bronce_ii'),
      bronceIII: parametroNumerico(parametros, 'corte_bronce_iii'),
    },
    semanasDeRetencion: parametroListaNumerica(parametros, 'retencion_diferida_semanas'),
    pruebasDeRetencion: estado.respuestas.intentos
      .filter(
        (intento) =>
          intento.objetivo === objetivo &&
          intento.contexto === 'retencion' &&
          (hasta === undefined || intento.fecha.getTime() <= hasta.getTime()),
      )
      .map((intento) => intento.fecha),
  });
}

/**
 * La fase de la persona en el dominio y, si está en `avanzado_experto`, su nivel experto con `evaluarNivelExperto`
 * (que ya sabe contar los exámenes finales y entrega el examen cuyo tiempo se acabó). Rechaza un dominio que no existe.
 */
export function consultarRangoDeDominio(entorno: Entorno, peticion: PeticionDominio): Resultado<RangoDeDominio> {
  return enDominio(entorno, peticion.dominio, ({ estado }) => {
    const { fase } = estado.avance;
    // El nivel experto solo cuenta en `avanzado_experto`: en las demás fases no se mira ni se entrega ningún examen.
    if (!esFaseAvanzada(fase)) {
      return aceptar(sinIndefinidos({ rango: rangoDeDominio(fase, false) }));
    }
    const nivel = evaluarNivelExperto(entorno, peticion);
    if (!nivel.ok) {
      return nivel;
    }
    return aceptar(sinIndefinidos({ rango: rangoDeDominio(fase, nivel.valor.cumpleDefinicionOperativa) }));
  });
}
