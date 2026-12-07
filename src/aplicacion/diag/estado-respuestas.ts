import { ultimoIntentoPorItem } from '../../dominio/mast/acierto.ts';
import type { ContextoRespuesta } from '../comun/sesiones.ts';
import { QUE_HACE_CADA_CONTEXTO } from '../comun/sesiones.ts';

/** Respuesta recogida que espera la confianza para corregirse. */
export interface RespuestaPendiente {
  /** Cuando respondió la persona, que es la fecha del intento. */
  readonly fecha: Date;
  readonly contexto: ContextoRespuesta;
  readonly respuesta: string;
}

/** Un intento recién corregido, con la fecha y el contexto de la respuesta pendiente de la que sale. */
export interface IntentoNuevo {
  readonly fecha: Date;
  readonly contexto: ContextoRespuesta;
  readonly item: string;
  readonly objetivo: string;
  readonly correcta: boolean;
  /** La que declara la persona. Un reintento no la pide (@RECU-6.3): queda sin confianza. */
  readonly confianza?: number;
}

/** Un intento tal como se registra y se exporta (INST, respuestas.csv). */
export interface Intento extends IntentoNuevo {
  /** Pasos retirados de los ejemplos resueltos del objetivo cuando respondió. */
  readonly pasosRetirados: number;
}

/** Si el intento es de `contexto`; sin `contexto`, si es de los que cuentan como intento del ítem. */
function esDelContexto(intento: Intento, contexto: ContextoRespuesta | undefined): boolean {
  return contexto === undefined
    ? QUE_HACE_CADA_CONTEXTO[intento.contexto].intentoDelItem
    : intento.contexto === contexto;
}

/** Si el intento es estrictamente posterior a `desde` (la misma fecha no cuenta); sin `desde`, todos lo son. */
function esPosterior(intento: Intento, desde: Date | undefined): boolean {
  return desde === undefined || intento.fecha.getTime() > desde.getTime();
}

/** Si el intento es de `hasta` o anterior (la misma fecha sí cuenta); sin `hasta`, todos lo son. */
function esAnterior(intento: Intento, hasta: Date | undefined): boolean {
  return hasta === undefined || intento.fecha.getTime() <= hasta.getTime();
}

/**
 * Lo que la persona responde en el dominio, de cada ítem: si lo tiene delante, la respuesta que espera la
 * confianza y los intentos registrados (DIAG; los ítems en curso, MATE-7). Un ítem pasa por las tres en
 * orden: `marcarEnCurso` al presentarlo, `guardarRespuesta` al responderlo y `registrarIntento` al
 * corregirlo, que lo saca de las dos primeras.
 */
export class RespuestasDelDominio {
  private readonly registrados: Intento[] = [];
  private readonly pendientes = new Map<string, RespuestaPendiente>();
  /** Los ítems en curso: presentados y sin intento registrado todavía. */
  private readonly itemsEnCurso = new Set<string>();

  /**
   * Los cambios que se guardan en `progreso.json` (PANT-2): uno por intento registrado. Presentar o responder
   * un ítem no cuenta, porque ni los ítems en curso ni las respuestas pendientes se guardan (@PANT-2.3).
   */
  get cambios(): number {
    return this.registrados.length;
  }

  /** Todos los intentos, en el orden en que se registraron: es lo que se exporta (INST). */
  get intentos(): readonly Intento[] {
    return this.registrados;
  }

  /**
   * Último intento de cada ítem (`true` si lo acertó); con `contexto`, solo entre los de ese contexto.
   * Sin `contexto` solo cuentan los contextos que son intentos del ítem (`QUE_HACE_CADA_CONTEXTO`): no la
   * exploración ni las prepreguntas (@MAST-1.4, @MAST-1.5, @MAST-1.6, @MAST-1.7), ni los reintentos. Así el último intento
   * es el primero de la última sesión en que se respondió el ítem (@MAST-1.2, @MAST-1.8, @MAST-4.2):
   * en una sesión, lo que sigue al primer intento de un ítem son sus reintentos (RECU-6).
   * Con `desde`, solo los intentos de fecha posterior (no la misma): tras suspender un examen final, los de antes no
   * cuentan para el dominio de un objetivo fallado (TARE-5). Con `hasta`, solo los de esa fecha o anteriores (la misma
   * sí cuenta): lo que había registrado ese día, para calcular el rango de entonces (BUCL-4).
   */
  ultimoIntentoDeCadaItem(contexto?: ContextoRespuesta, desde?: Date, hasta?: Date): Map<string, boolean> {
    const contados = this.registrados.filter(
      (intento) => esDelContexto(intento, contexto) && esPosterior(intento, desde) && esAnterior(intento, hasta),
    );
    return ultimoIntentoPorItem(contados);
  }

  /** La persona tiene el ítem delante: queda en curso hasta que se registre su intento. */
  marcarEnCurso(item: string): void {
    this.itemsEnCurso.add(item);
  }

  /**
   * Si el ítem está en curso: presentado y todavía sin feedback, también después de responder y antes de
   * declarar la confianza. Mientras lo está, no se abre su fuente (@MATE-7.1).
   */
  enCurso(item: string): boolean {
    return this.itemsEnCurso.has(item);
  }

  respuestaPendiente(item: string): RespuestaPendiente | undefined {
    return this.pendientes.get(item);
  }

  /** Guarda la respuesta hasta que la persona declare su confianza; otra respuesta al mismo ítem la sustituye. */
  guardarRespuesta(item: string, respuesta: RespuestaPendiente): void {
    this.pendientes.set(item, respuesta);
  }

  /** Registra el intento; su respuesta deja de estar pendiente, y el ítem, en curso. */
  registrarIntento(intento: Intento): void {
    this.pendientes.delete(intento.item);
    this.itemsEnCurso.delete(intento.item);
    this.registrados.push(intento);
  }

  /**
   * La respuesta no cuenta: una pregunta abierta con la nota dudosa, o que la IA no pudo corregir (@RECU-7.6,
   * @RECU-7.8). Deja de estar pendiente, y el ítem, en curso, sin registrar ningún intento: así su fuente se abre
   * como tras un feedback (@MATE-7.1).
   */
  soltarRespuesta(item: string): void {
    this.pendientes.delete(item);
    this.itemsEnCurso.delete(item);
  }

  /**
   * Olvida las respuestas pendientes y los ítems en curso, y conserva los intentos. Lo pide el cierre del
   * diagnóstico: una respuesta suya sin confianza ya no cuenta, y un ítem que presentó y la persona no
   * respondió tendría, si siguiera en curso, la fuente cerrada para siempre.
   */
  olvidarLoQueEstaEnCurso(): void {
    this.pendientes.clear();
    this.itemsEnCurso.clear();
  }
}
