// Lo que comparten los tests del paso 2 del bucle (BUCL-2.6, CALI): intentos con fecha y confianza, y la prueba de
// retención de la última semana configurada con sus tarjetas. No es un fichero de tests: vitest solo recoge los *.test.ts.
import type { EstadoDominio } from '../../../../src/aplicacion/comun/estado.ts';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import { INICIO, despues } from './preparacion-bucle.ts';

/** Un día después del dominio: de aquí salen las confianzas previas a la prueba. */
export const PREVIO = despues(INICIO, 1);
/** Con `retencion_diferida_semanas` en [2, 5], la prueba de la semana 2 cae aquí y la de la última, en `PRUEBA`. */
export const PRUEBA_DE_LA_SEMANA_2 = despues(INICIO, 15);
export const PRUEBA = despues(INICIO, 36);

export interface DatosConFecha {
  readonly item: string;
  readonly objetivo?: string;
  readonly contexto?: ContextoRespuesta;
  readonly correcta?: boolean;
  readonly confianza?: number;
  readonly fecha?: Date;
}

/** Registra un intento en la fecha dada (por defecto, `INICIO`), de O1 y de práctica si no se dice otra cosa. */
export function registrarEn(estado: EstadoDominio, datos: DatosConFecha): void {
  estado.respuestas.registrarIntento({
    fecha: datos.fecha ?? INICIO,
    contexto: datos.contexto ?? 'practica',
    item: datos.item,
    objetivo: datos.objetivo ?? 'O1',
    correcta: datos.correcta ?? true,
    pasosRetirados: 0,
    ...(datos.confianza === undefined ? {} : { confianza: datos.confianza }),
  });
}

/** El objetivo queda dominado desde `INICIO`: de ahí cuentan las semanas de las pruebas de retención. */
export function dominar(estado: EstadoDominio, objetivo = 'O1'): void {
  estado.avance.cambiarDominado({ fecha: INICIO, objetivo, dominado: true, acierto: 1 });
}

/** Un ítem de la prueba: la confianza con que se dio por seguro antes y si la prueba lo acertó. */
export interface ItemDePrueba {
  readonly item: string;
  readonly confianzaPrevia: number;
  readonly correcta: boolean;
}

/** Un ítem dado por seguro (90, por encima del 70 de los tests) que la prueba acierta o falla. */
export const seguro = (item: string, correcta = true, confianzaPrevia = 90): ItemDePrueba => ({
  item,
  confianzaPrevia,
  correcta,
});

/**
 * Deja al objetivo dominado y con la prueba de retención de la última semana hecha: antes, un intento de práctica
 * de cada ítem con su confianza; después, su intento de retención. Registra los previos y luego las pruebas.
 */
export function registrarPrueba(estado: EstadoDominio, items: readonly ItemDePrueba[], objetivo = 'O1'): void {
  dominar(estado, objetivo);
  for (const { item, confianzaPrevia } of items) {
    registrarEn(estado, { item, objetivo, confianza: confianzaPrevia, fecha: PREVIO });
  }
  for (const { item, correcta } of items) {
    registrarEn(estado, { item, objetivo, contexto: 'retencion', correcta, confianza: 50, fecha: PRUEBA });
  }
}
