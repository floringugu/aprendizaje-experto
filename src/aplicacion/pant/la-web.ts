import type { Resultado } from '../comun/resultado.ts';

// Lo que llega al servidor del PC y no es una pantalla (PANT-1.3, PANT-1.5, PANT-2.1): la web no deja practicar y el servidor
// solo guarda la copia del progreso que sube la app del móvil (MOVI-5). Lo que se practica entre dos sincronizaciones se
// perdería, porque la copia del móvil sustituye a la del PC (MOVI-5.1).

/** Lo que la web del PC no ofrece (PANT-1.3), con la lista de la spec. */
export type PracticaPedida =
  | 'sesion_de_practica'
  | 'repasos_del_dia'
  | 'prueba_de_retencion'
  | 'diagnostico'
  | 'bucle_semanal'
  | 'exploracion'
  | 'tarea_o_examen_final'
  | 'experimento_de_releer';

/** Lo que dice `subirCopiaDelProgreso` cuando guarda la copia. */
interface CopiaGuardada {
  readonly guardada: true;
}

export interface CasosDeLaWeb {
  /**
   * La web del PC no ofrece ninguna forma de practicar (PANT-1.3): rechaza siempre, con la causa `practica_en_la_app`, y no
   * escribe nada, así que el progreso no cambia. Es lo que contesta el servidor a la petición de una sesión de práctica, de los
   * repasos del día, de una prueba de retención, del diagnóstico, del bucle semanal, de un intento de exploración, de una tarea o
   * del examen final, o de empezar, cancelar o hacer el experimento de releer. El motivo manda a la persona a la app del móvil.
   */
  pedirPracticaEnLaWeb(peticion: { readonly practica: PracticaPedida; readonly dominio: string }): Resultado<never>;
  /**
   * La respuesta de un ítem, con su confianza, que llega al servidor sin venir de una sincronización del móvil (PANT-1.5):
   * rechaza con la causa `practica_en_la_app` y no la guarda, ni la respuesta ni nada del intento. La confianza va aparte de la
   * respuesta porque un intento está completo al declararla (CALI-1.1).
   */
  recibirRespuestaEnLaWeb(peticion: {
    readonly dominio: string;
    readonly item: string;
    readonly respuesta: string;
    readonly confianza: number;
  }): Resultado<never>;
  /**
   * La copia del progreso que sube el móvil (MOVI-5): el progreso entero, el contenido de `progreso.json` con su `version`
   * (docs/areas/MOVI.md, «Sincronizar»). Sustituye a la que hubiera, y una copia que no cumple el formato de `progreso.json` se
   * rechaza sin tocar la anterior (como `abrirAplicacion`). Tras ella, y tras un reinicio del servidor, el progreso es el de la
   * copia (PANT-2.1).
   */
  subirCopiaDelProgreso(peticion: { readonly copia: string }): Resultado<CopiaGuardada>;
}
