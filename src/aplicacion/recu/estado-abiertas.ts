import type { ResultadoDeCorregir } from './preguntas-abiertas.ts';

/**
 * La última corrección de cada pregunta abierta del dominio (RECU-7.9), o que la IA no pudo corregirla (RECU-7.8).
 * Una respuesta nueva a la pregunta la olvida: así no se enseña una corrección vieja antes de declarar la confianza
 * (@RECU-7.4). No se guarda: un reinicio la pierde, como la sesión en curso.
 */
export class AbiertasDelDominio {
  private readonly correcciones = new Map<string, ResultadoDeCorregir>();

  correccionDe(item: string): ResultadoDeCorregir | undefined {
    return this.correcciones.get(item);
  }

  guardarCorreccion(item: string, correccion: ResultadoDeCorregir): void {
    this.correcciones.set(item, correccion);
  }

  olvidarCorreccion(item: string): void {
    this.correcciones.delete(item);
  }
}
