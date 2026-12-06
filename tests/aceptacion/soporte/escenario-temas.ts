import type { Tema } from '../../../src/aplicacion/pant/preferencias.ts';
import type {
  BorradorDeTema,
  ColoresDelTema,
  EditorDeTema,
  FicheroDeTema,
  LecturaDeFichero,
  PropuestaDeColor,
  RevisionDeTema,
} from '../../../src/aplicacion/pant/temas.ts';

/** Lo que respondió la aplicación a lo último que se le pidió de un tema: aceptó, o rechazó con una causa. */
export interface Respuesta {
  readonly ok: boolean;
  readonly causa?: string | undefined;
}

/** Un fichero de tema que tiene la persona, con el borrador del que sale (para medirlo por su cuenta). */
export interface FicheroDePersona {
  readonly bytes: Uint8Array;
  readonly borrador: BorradorDeTema;
}

/** Un tema que la persona guardó, tal como se guardó: su borrador y los colores que dio la aplicación. */
export interface TemaGuardado {
  readonly borrador: BorradorDeTema;
  readonly colores: ColoresDelTema;
}

/** Lo que recuerdan los pasos de los temas (PANT-4 a PANT-8) entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioTemas {
  /** El editor abierto, el borrador con los cambios de la persona y la última revisión de ese borrador. */
  editor: EditorDeTema | undefined;
  borrador: BorradorDeTema | undefined;
  revision: RevisionDeTema | undefined;
  /** El tema ya guardado que se edita; sin él, el editor es de un tema nuevo. */
  editando: string | undefined;
  /** Si el editor pidió confirmar al salir sin guardar. */
  pidioConfirmar: boolean | undefined;
  /** El color que propuso el editor para un campo. */
  propuesta: PropuestaDeColor | undefined;
  /** La respuesta a lo último que se pidió: guardar, renombrar, borrar o leer un fichero. */
  ultimo: Respuesta | undefined;
  /** Los temas personales que guardó la persona, por nombre. */
  readonly guardados = new Map<string, TemaGuardado>();
  /** El nombre del último tema personal con el que trabajó la persona. */
  ultimoNombre: string | undefined;
  /** El fichero que tiene la persona, lo que exportó y lo que leyó la aplicación. */
  fichero: FicheroDePersona | undefined;
  exportado: FicheroDeTema | undefined;
  lectura: LecturaDeFichero | undefined;
  /** Lo que había antes de la última operación, para ver que no cambió: temas personales, Ajustes y modo. */
  personalesAntes: number | undefined;
  ajustesAntes: string | undefined;
  modoAntes: Tema | undefined;
}
