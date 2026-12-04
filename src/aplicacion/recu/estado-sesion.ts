import type { ColaDeSesion } from '../../dominio/recu/reintentos.ts';
import type { Sesion } from '../comun/sesiones.ts';

/**
 * La sesión que la persona tiene en curso: tal como se inició, que es de donde salen su tipo, si es
 * intercalada, sus ejemplos y cómo se presenta cada ítem, y lo que queda por presentar de ella (RECU-6).
 */
export interface SesionEnCurso {
  readonly sesion: Sesion;
  readonly cola: ColaDeSesion;
}

/** La sesión en curso del dominio (RECU). No se guarda: un reinicio la pierde. */
export class SesionDelDominio {
  private sesion: SesionEnCurso | undefined = undefined;

  /** La última sesión que se inició, hasta que la persona la termina (@RECU-6.7). */
  get enCurso(): SesionEnCurso | undefined {
    return this.sesion;
  }

  /** Sustituye la sesión en curso: al iniciar otra, al responder y, con `undefined`, al terminarla. */
  cambiar(sesion: SesionEnCurso | undefined): void {
    this.sesion = sesion;
  }
}
