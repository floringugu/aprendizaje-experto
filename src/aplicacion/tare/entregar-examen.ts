import { proporcionDeAcierto } from '../../dominio/comun/porcentaje.ts';
import type { AbiertaCorregida } from '../../dominio/tare/correccion-abierta.ts';
import { aciertoDelExamen, corregirEntrega, finDelExamen } from '../../dominio/tare/examen-final.ts';
import { enDominio, type Entorno, type Situacion } from '../comun/estado.ts';
import { aciertoParaAprobar } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import { aceptar, rechazar, type Resultado } from '../comun/resultado.ts';
import { cifrasDeLaCorreccion, corregirConLaIa, type CifrasDeCorreccion } from './corregir-examen.ts';
import type { ExamenEnCurso, ExamenEntregado, ExamenPorCorregir } from './estado-examen.ts';
import { resultadoDelUltimo, type ResultadoDelExamen } from './resultado-examen.ts';

// Entregar el examen final y corregirlo (TARE-2.10, TARE-4, TARE-5): la entrega de la persona, la que hace sola el
// tiempo y la corrección con la IA de lo que quedó por corregir. `examen-final.ts` expone `entregarSiSeAcabo` y
// `crearCasosDeExamenFinal`; el código vive aquí porque ese fichero ya tiene los tipos del contrato y el límite de
// líneas por fichero no deja que tenga también esto.

export const MOTIVO_SIN_EXAMEN_EN_CURSO = 'No hay ningún examen final en curso: empieza uno desde el dominio.';

/** Como `enDominio`, y antes de `caso` entrega el examen en curso si ya se acabó su tiempo (TARE-2.10). */
export function alDia<T>(
  entorno: Entorno,
  dominio: string,
  caso: (situacion: Situacion) => Resultado<T>,
): Resultado<T> {
  return enDominio(entorno, dominio, (situacion) => {
    entregarSiSeAcabo(entorno, situacion);
    return caso(situacion);
  });
}

/**
 * Si el examen en curso ya llegó a su fin (`finDelExamen`, incluido), lo entrega con lo respondido, con la fecha del
 * reloj. Este caso es síncrono y no puede esperar a la IA: si alguna abierta tiene respuesta, el examen queda por
 * corregir (`estado.examen.dejarPorCorregir`), y lo corrige `corregirExamenFinalPendiente` al volver a abrir la
 * aplicación (respuesta del dueño del 07-12-2026 en `docs/tickets/tare-examen-correccion.md`); si no, se entrega ya
 * (`entregar`, sin abiertas que corregir).
 */
export function entregarSiSeAcabo(entorno: Entorno, situacion: Situacion): void {
  const { enCurso } = situacion.estado.examen;
  if (enCurso === undefined) return;
  const ahora = entorno.dependencias.reloj.ahora();
  // En el mismo instante del fin ya no hay tiempo: `>=`, no `>`.
  if (ahora.getTime() >= finDelExamen(enCurso.examen, enCurso.empezadoEn).getTime()) {
    if (tieneAbiertasRespondidas(enCurso)) {
      situacion.estado.examen.dejarPorCorregir(ahora);
    } else {
      entregar(entorno, situacion, { enCurso, abiertas: new Map(), entregadoEn: ahora });
    }
  }
}

/** Si alguna pregunta abierta del examen tiene respuesta: solo esas necesitan a la IA (TARE-4.1). */
function tieneAbiertasRespondidas({ examen, respuestas }: ExamenEnCurso): boolean {
  return examen.preguntas.some((pregunta) => pregunta.tipo === 'abierta' && respuestas.has(pregunta.id));
}

/** Lo que `corregirPendiente` toma del estado antes de esperar a la IA. */
interface ParaCorregir {
  readonly porCorregir: ExamenPorCorregir;
  readonly cifras: CifrasDeCorreccion;
}

/**
 * Corrige el examen por corregir: los pasos que no esperan a la IA (tomar el examen y las cifras) y, solo si hay
 * examen, los que sí la esperan (`corregirLoPendiente`).
 */
export function corregirPendiente(entorno: Entorno, peticion: PeticionDominio): Promise<Resultado<null>> {
  const tomado = alDia(entorno, peticion.dominio, ({ estado }) => {
    const { porCorregir } = estado.examen;
    return aceptar(
      porCorregir === undefined ? undefined : { porCorregir, cifras: cifrasDeLaCorreccion(entorno.dependencias) },
    );
  });
  if (!tomado.ok) {
    return Promise.resolve(tomado);
  }
  return tomado.valor === undefined
    ? Promise.resolve(aceptar(null))
    : corregirLoPendiente(entorno, peticion.dominio, tomado.valor);
}

/**
 * Espera a la IA y vuelve al estado: si el mismo examen sigue por corregir (otra llamada pudo corregirlo mientras
 * tanto), lo pasa a los entregados con la fecha de su entrega y aplica TARE-5 (`devolverAPractica`).
 */
async function corregirLoPendiente(
  entorno: Entorno,
  dominio: string,
  { porCorregir, cifras }: ParaCorregir,
): Promise<Resultado<null>> {
  const abiertas = await corregirConLaIa(entorno, porCorregir, cifras);
  return alDia(entorno, dominio, (situacion) => {
    if (situacion.estado.examen.porCorregir === porCorregir) {
      const preguntas = corregirEntrega(porCorregir.examen, porCorregir.respuestas, abiertas);
      const entregado = { entregadoEn: porCorregir.entregadoEn, preguntas };
      situacion.estado.examen.corregir(entregado);
      devolverAPractica(entorno, situacion, entregado);
    }
    return aceptar(null);
  });
}

/** El examen en curso que se entrega, sus abiertas ya corregidas (id → corrección) y el instante de la entrega. */
interface Entrega {
  readonly enCurso: ExamenEnCurso;
  readonly abiertas: ReadonlyMap<string, AbiertaCorregida>;
  readonly entregadoEn: Date;
}

/**
 * Corrige el examen en curso con `corregirEntrega` y `abiertas`, lo pasa a los entregados con `entregadoEn` y aplica
 * TARE-5 (`devolverAPractica`).
 */
function entregar(entorno: Entorno, situacion: Situacion, entrega: Entrega): void {
  const preguntas = corregirEntrega(entrega.enCurso.examen, entrega.enCurso.respuestas, entrega.abiertas);
  const entregado = { entregadoEn: entrega.entregadoEn, preguntas };
  situacion.estado.examen.entregar(entregado);
  devolverAPractica(entorno, situacion, entregado);
}

/**
 * TARE-5 tras entregar o sembrar `entregado`: si está suspendido (`aciertoDelExamen` con `acierto_examen_final`), cada
 * objetivo de sus `objetivosFallados` deja de estar dominado (`estado.avance.cambiarDominado`, con la fecha de la
 * entrega y, como acierto, el del objetivo en el examen: acertadas entre las que cuentan). La fase no cambia
 * (MAST-6.3). Que sus intentos anteriores ya no cuenten lo decide el criterio de dominio (`intentosCuentanDesde`).
 */
export function devolverAPractica(entorno: Entorno, situacion: Situacion, entregado: ExamenEntregado): void {
  const minimo = aciertoParaAprobar(entorno.dependencias.leerParametros());
  const { aprobado, objetivosFallados } = aciertoDelExamen(entregado.preguntas, minimo);
  // Un examen aprobado no quita el dominio de nada, aunque un objetivo se haya quedado corto (`intentosCuentanDesde`).
  if (aprobado) return;
  for (const objetivo of objetivosFallados) {
    const delObjetivo = entregado.preguntas.filter((pregunta) => pregunta.objetivo === objetivo);
    const { acierto } = aciertoDelExamen(delObjetivo, minimo);
    situacion.estado.avance.cambiarDominado({
      fecha: entregado.entregadoEn,
      objetivo,
      dominado: false,
      // Un objetivo fallado tiene preguntas que cuentan, así que no hay 0 / 0.
      acierto: proporcionDeAcierto(acierto),
    });
  }
}

/** Lo que `entregarExamen` toma del estado antes de esperar a la IA. */
interface ParaEntregar {
  readonly enCurso: ExamenEnCurso;
  readonly entregadoEn: Date;
  readonly cifras: CifrasDeCorreccion;
}

/**
 * Entrega el examen en curso: los pasos que no esperan a la IA (tomar el examen, el instante y las cifras) y, solo
 * si hay examen, los que sí la esperan (`entregarCorregido`).
 */
export async function entregarExamen(
  entorno: Entorno,
  peticion: PeticionDominio,
): Promise<Resultado<ResultadoDelExamen>> {
  const tomado = alDia(entorno, peticion.dominio, ({ estado }): Resultado<ParaEntregar> => {
    const { enCurso } = estado.examen;
    if (enCurso === undefined) {
      return rechazar(MOTIVO_SIN_EXAMEN_EN_CURSO);
    }
    // El instante se toma ahora, antes de esperar a la IA: es cuando la persona entregó.
    return aceptar({
      enCurso,
      entregadoEn: entorno.dependencias.reloj.ahora(),
      cifras: cifrasDeLaCorreccion(entorno.dependencias),
    });
  });
  return tomado.ok ? entregarCorregido(entorno, peticion.dominio, tomado.valor) : tomado;
}

/**
 * Espera a la IA y vuelve al estado: si el mismo examen sigue en curso, lo entrega con las abiertas corregidas y la
 * fecha tomada al principio. Si no (otra entrega, o se acabó el tiempo y `entregarSiSeAcabo` lo recogió), no lo toca.
 * En los dos casos da el resultado de lo último que entregó la persona.
 */
async function entregarCorregido(
  entorno: Entorno,
  dominio: string,
  { enCurso, entregadoEn, cifras }: ParaEntregar,
): Promise<Resultado<ResultadoDelExamen>> {
  const abiertas = await corregirConLaIa(entorno, enCurso, cifras);
  return alDia(entorno, dominio, (situacion) => {
    if (situacion.estado.examen.enCurso === enCurso) {
      entregar(entorno, situacion, { enCurso, abiertas, entregadoEn });
    }
    return resultadoDelUltimo(entorno, situacion);
  });
}
