import type {
  AvisoDeTema,
  NombreDeTemaBase,
  PropuestaDeColor,
  RevisionDeTema,
} from '../../../../../src/aplicacion/pant/temas.ts';
import { CAMPOS_DE_COLOR } from '../../../../../src/interfaz/pantallas/temas/borrador-del-editor.ts';
import type { VistaDelEditor } from '../../../../../src/interfaz/pantallas/temas/editor.ts';
import { temaPersonal } from '../../render/tema-de-prueba.ts';

// Las vistas del editor que usan `editor.test.ts` y `editor-avisos.test.ts`. No es un fichero de tests: vitest solo recoge los *.test.ts.

/** Lo que se pinta cuando la persona escribe `<"&'` en un campo. */
export const HOSTIL = '<"&\'';
/** Lo mismo, escapado: la `&` primero, y comillas y apóstrofo. */
export const HOSTIL_ESCAPADO = '&lt;&quot;&amp;&#39;';

export const BORRADOR = {
  base: 'Mar',
  fondo: '#111111',
  acento: '#222222',
  bloques: { melocoton: '#333333', menta: '#444444', cielo: '#555555', limon: '#666666' },
} as const;

/** La revisión de un borrador que se lee bien: sin avisos ni propuestas. */
const REVISION_SIN_AVISOS: RevisionDeTema = {
  vistaPrevia: temaPersonal('Vista', 'Mar'),
  avisos: [],
  propuestas: [],
  puedeGuardarse: true,
};

/** La vista de un editor nuevo de «Mar», sin nombre, sin avisos y sin rechazo; `cambios` pisa lo que haga falta. */
export function vista(cambios: Partial<VistaDelEditor> = {}): VistaDelEditor {
  return {
    editor: {
      borrador: BORRADOR,
      camposEditables: CAMPOS_DE_COLOR,
      modosDeLaVistaPrevia: ['claro', 'oscuro'],
      pideConfirmarAlSalir: false,
    },
    revision: REVISION_SIN_AVISOS,
    base: 'Mar',
    modo: 'claro',
    nombre: '',
    ...cambios,
  };
}

/** Una vista con estos avisos y estas propuestas. */
export function conAvisos(
  avisos: readonly AvisoDeTema[],
  propuestas: readonly PropuestaDeColor[] = [],
): VistaDelEditor {
  return vista({ revision: { ...REVISION_SIN_AVISOS, avisos, propuestas, puedeGuardarse: false } });
}

/** Una base que no es de fábrica: el tipo no la deja, pero el editor escapa lo que le llegue. */
export const BASE_HOSTIL = HOSTIL as NombreDeTemaBase;

export const AVISOS_SIN_NADA =
  '<section class="bloque" id="avisos" role="status"><h2>Comprobación</h2>' +
  '<p>El tema pasa la comprobación en claro y en oscuro: contraste de textos y bordes, y colores distinguibles con deuteranopia y protanopia.</p></section>';
