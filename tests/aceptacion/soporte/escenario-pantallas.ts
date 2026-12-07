import type { ModoDeColor, TemaVisible } from '../../../src/aplicacion/pant/temas.ts';
import type { DispositivoEmparejado } from '../../../src/aplicacion/pant/emparejamiento.ts';
import type { ModeloDePantalla } from '../../../src/aplicacion/pant/pantallas.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';

/** La dirección con la que el servidor de prueba dice que lo ve el móvil (PANT-1.1). */
export const DIRECCION_DE_PRUEBA = 'http://192.168.1.20:3000';

/** Lo que recuerdan los pasos de PANT entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioPantallas {
  /** Los escenarios de PANT abren a la persona 0 con `abrirAplicacion` (los demás, en memoria). */
  persistente = false;
  /** El texto del QR que mostró el PC. */
  qr: string | undefined;
  /** El token del móvil emparejado: lo guarda el móvil, así que sobrevive al reinicio del servidor. */
  movil: string | undefined;
  /** Lo último que respondió el servidor a un intento de emparejar. */
  emparejamiento: Resultado<DispositivoEmparejado> | undefined;
  /** Lo último que respondió el servidor al pedir una pantalla. */
  pantalla: Resultado<ModeloDePantalla> | undefined;
  /** El texto de la tarjeta de los rangos que enseñó la aplicación la última vez (PANT-12). */
  tarjeta: string | undefined;
  /** El tema y el modo con que la aplicación pintó lo último que se comprobó (PANT-13). */
  temaPintado: TemaVisible | undefined;
  modoPintado: ModoDeColor | undefined;
}
