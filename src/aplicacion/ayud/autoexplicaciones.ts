import type { Resultado } from '../comun/resultado.ts';

export interface CasosDeAutoexplicaciones {
  /**
   * La persona escribe la autoexplicación de un objetivo. Se registra en autoexplicaciones.csv con la
   * fecha del reloj, el dominio, el objetivo y el texto tal cual (AYUD-6, INST-1.5). Rechaza el texto vacío o de solo
   * espacios con `campo` `texto` (AYUD-6.8), un objetivo que no existe con `campo` `objetivo` y un dominio que no se
   * abre. Si la sesión en curso la pedía, esa petición sale de ella. No se corrige ni cuenta para el dominio, la ayuda
   * ni la fase: no escribe ninguna respuesta y no devuelve ningún feedback (AYUD-6.4).
   */
  escribirAutoexplicacion(peticion: {
    readonly dominio: string;
    readonly objetivo: string;
    readonly texto: string;
  }): Resultado<null>;
}
