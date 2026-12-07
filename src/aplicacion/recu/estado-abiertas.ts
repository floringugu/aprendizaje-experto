import type { AbiertaCorregida } from '../../dominio/tare/correccion-abierta.ts';

/** La última corrección de una pregunta abierta: lo que juntó la IA, o `undefined` si no pudo corregirla (RECU-7.8). */
export interface UltimaCorreccion {
  readonly corregida: AbiertaCorregida | undefined;
}

/**
 * La última corrección de cada pregunta abierta del dominio (RECU-7.9). Una respuesta nueva a la pregunta la
 * olvida: así no se enseña una corrección vieja antes de declarar la confianza (@RECU-7.4). Guarda lo que calculó
 * el dominio y no la corrección de la pantalla, que se arma al consultarla con el ítem del contenido. No se guarda
 * en disco: un reinicio la pierde, como la sesión en curso.
 */
export class AbiertasDelDominio {
  private readonly correcciones = new Map<string, UltimaCorreccion>();

  correccionDe(item: string): UltimaCorreccion | undefined {
    return this.correcciones.get(item);
  }

  guardarCorreccion(item: string, correccion: UltimaCorreccion): void {
    this.correcciones.set(item, correccion);
  }

  olvidarCorreccion(item: string): void {
    this.correcciones.delete(item);
  }
}
