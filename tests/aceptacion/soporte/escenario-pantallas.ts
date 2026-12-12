import type { ModoDeColor, TemaVisible } from '../../../src/aplicacion/pant/temas.ts';
import type { ModeloDePantalla } from '../../../src/aplicacion/pant/pantallas.ts';
import type { Aplicacion } from '../../../src/aplicacion/comun/aplicacion.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';

/** La dirección con la que el servidor de prueba dice que lo ven los demás dispositivos de la red. */
export const DIRECCION_DE_PRUEBA = 'http://192.168.1.20:3000';

/** Lo que recuerdan los pasos de PANT entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioPantallas {
  /** Los escenarios de PANT abren a la persona 0 con `abrirAplicacion` (los demás, en memoria). */
  persistente = false;
  /** La app del móvil que se abrió en el escenario (PANT-2.2, PANT-2.3); cerrarla y abrirla otra vez la sustituye. */
  app: Aplicacion | undefined;
  /** Lo que tenía el progreso del PC justo antes de pedir en la web algo que no debe cambiarlo (PANT-1.3, PANT-1.5). */
  progresoAntes: string | undefined;
  /** Lo último que respondió el servidor a una petición que debía rechazar (PANT-1.3, PANT-1.5). */
  rechazo: Resultado<never> | undefined;
  /** Lo último que respondió el servidor al pedir una pantalla. */
  pantalla: Resultado<ModeloDePantalla> | undefined;
  /** El texto de la tarjeta de los rangos que enseñó la aplicación la última vez (PANT-12). */
  tarjeta: string | undefined;
  /** El tema y el modo con que la aplicación pintó lo último que se comprobó (PANT-13). */
  temaPintado: TemaVisible | undefined;
  modoPintado: ModoDeColor | undefined;
}
