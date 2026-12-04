import type { Resultado } from '../comun/resultado.ts';

export interface CasosDeAutoexplicaciones {
  /**
   * La persona escribe la autoexplicación de un objetivo. Se registra en autoexplicaciones.csv con la
   * fecha del reloj, el dominio, el objetivo y el texto tal cual (AYUD-6, INST-1.5).
   */
  escribirAutoexplicacion(peticion: {
    readonly dominio: string;
    readonly objetivo: string;
    readonly texto: string;
  }): Resultado<null>;
}
