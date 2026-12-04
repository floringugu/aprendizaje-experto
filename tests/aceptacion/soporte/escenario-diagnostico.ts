import type { AperturaDominio, ResultadoDiagnostico } from '../../../src/aplicacion/mast/dominio.ts';

/** Lo que recuerdan los pasos de DIAG entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioDiagnostico {
  /** Lo que vio la persona al abrir el dominio. */
  apertura: AperturaDominio | undefined;
  /** Lo que devolvió el último diagnóstico terminado. */
  resultado: ResultadoDiagnostico | undefined;
  /** Lo que acierta cada ítem en el diagnóstico; los que no aparecen se fallan. Vacío: se alterna. */
  readonly respuestas = new Map<string, boolean>();
  /** Cada respuesta del diagnóstico: lo que debía corregirse y lo que corrigió la aplicación. */
  readonly correcciones: { readonly esperada: boolean; readonly recibida: boolean }[] = [];
}
