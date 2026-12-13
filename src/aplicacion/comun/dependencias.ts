import type {
  ClaudeCode,
  Ficheros,
  IaDeExamenes,
  LibreOffice,
  OptimizadorFsrs,
  ParametrosJson,
  PlanificadorFsrs,
  RedactorIa,
  Reloj,
  SorteoDeValores,
  Temporizador,
  Web,
} from './puertos.ts';
import type { Nube } from '../movil/nube.ts';
import type { Notificaciones } from '../movil/movil.ts';

/**
 * Todo lo que la aplicación necesita del exterior. Lo aporta quien la arranca: el servidor, con el
 * reloj real y los ficheros de la carpeta de datos (`contenido/` entre ellos); los escenarios de
 * aceptación, con un reloj y un FSRS de prueba. Los casos de uso no leen ficheros ni llaman a `new Date()` por su cuenta.
 */
export interface Dependencias {
  readonly reloj: Reloj;
  /** Se llama en cada evaluación: un cambio en `config/parametros/` se nota enseguida. */
  readonly leerParametros: () => ParametrosJson;
  /**
   * La dirección del servidor tal como la ve el móvil, sin barra final, por ejemplo `http://192.168.1.20:3000`.
   * El texto del QR es `<direccion>/entrar?clave=<clave>` (PANT-1.1).
   */
  readonly direccion: string;
  readonly planificadorFsrs: PlanificadorFsrs;
  /** El que asigna al azar a cada objetivo nuevo sus variaciones de los parámetros (PLAN-6). */
  readonly sorteo: SorteoDeValores;
  /** El que calcula los pesos de FSRS de la persona con sus repasos (PLAN-8). */
  readonly optimizadorFsrs: OptimizadorFsrs;
  readonly ficheros: Ficheros;
  /** La IA configurada en Ajustes, o `undefined` si no hay ninguna (MATE-2.4). Se lee en cada uso. */
  readonly leerIa: () => RedactorIa | undefined;
  /** La IA que escribe y corrige el «Examen final» (TARE-2 y TARE-4), o `undefined` si no hay ninguna. Se lee en cada uso. */
  readonly leerIaDeExamenes: () => IaDeExamenes | undefined;
  readonly libreOffice: LibreOffice;
  readonly web: Web;
  readonly claudeCode: ClaudeCode;
  readonly temporizador: Temporizador;
  /** La nube con la cuenta del dueño ya dentro. Solo la tienen la app del móvil y el servicio del PC (MOVI). */
  readonly nube?: Nube;
  /** Los avisos del sistema del móvil (MOVI-6 a MOVI-8). Solo la app del móvil. */
  readonly notificaciones?: Notificaciones;
}
