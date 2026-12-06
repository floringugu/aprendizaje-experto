import type { FiltroRevision } from '../../../aplicacion/mate/revision.ts';
import { escapar } from '../../render/documento.ts';
import { revisionDe } from './avisos-de-revision.ts';
import { formaDeLaRespuesta, valoresDeLaPieza } from './formulario-de-correccion.ts';
import type { FormaDeLaRespuesta } from './formulario-de-correccion.ts';
import { NOMBRE_DEL_TIPO } from './pieza-de-revision.ts';
import { RUTA_DE_CORREGIR } from './vista-corregir.ts';
import type { VistaDeCorregir } from './vista-corregir.ts';

// El cuerpo de Corregir una pieza, sin la aplicación: lo pinta `../mate-corregir.ts`. Sin CSS nuevo salvo los `textarea`
// (`hoja-dialogo.css`): son las clases de la hoja servida (`.campo`, `.campo__error`, `.interruptor`, `.fila`, `.boton`).

/** Un campo del formulario: su `name` (que es también su `id`), su etiqueta y el control que lo escribe. */
interface CampoDelFormulario {
  readonly nombre: string;
  readonly etiqueta: string;
  /** `textarea` para los textos largos y las listas; `input` (de texto) para los cortos. */
  readonly control: 'textarea' | 'input';
  /** Las listas llevan la ayuda «Una por línea.» tras la etiqueta. */
  readonly esLista?: boolean;
}

const enunciado: CampoDelFormulario = { nombre: 'texto', etiqueta: 'Enunciado', control: 'textarea' };
const feedback: CampoDelFormulario = {
  nombre: 'feedback',
  etiqueta: 'Explicación (feedback)',
  control: 'textarea',
};

/** Los campos de la respuesta de un ítem, según su forma. */
const CAMPOS_DE_LA_RESPUESTA: Readonly<Record<FormaDeLaRespuesta, readonly CampoDelFormulario[]>> = {
  opciones: [
    { nombre: 'opciones', etiqueta: 'Opciones', control: 'textarea', esLista: true },
    { nombre: 'correcta', etiqueta: 'Respuesta correcta', control: 'input' },
  ],
  aceptadas: [{ nombre: 'aceptadas', etiqueta: 'Respuestas aceptadas', control: 'textarea', esLista: true }],
  numerica: [
    { nombre: 'valor', etiqueta: 'Valor', control: 'input' },
    { nombre: 'unidades', etiqueta: 'Unidades', control: 'textarea', esLista: true },
  ],
};

/** Los campos de la cita, solo para una pieza que la trae. */
const CAMPOS_DE_LA_CITA: readonly CampoDelFormulario[] = [
  { nombre: 'documento', etiqueta: 'Documento', control: 'input' },
  { nombre: 'lugar', etiqueta: 'Lugar', control: 'input' },
  { nombre: 'fragmento', etiqueta: 'Fragmento citado', control: 'textarea' },
];

/** Los campos propios de la pieza (sin la cita ni la casilla de reservado), en su orden. */
function camposPropios(vista: VistaDeCorregir): readonly CampoDelFormulario[] {
  const { pendiente } = vista;
  switch (pendiente.tipo) {
    case 'objetivo':
      return [{ nombre: 'texto', etiqueta: 'Instrucción', control: 'textarea' }];
    case 'ejemplo':
      return [{ nombre: 'pasos', etiqueta: 'Pasos', control: 'textarea', esLista: true }];
    case 'categoria':
      return [{ nombre: 'texto', etiqueta: 'Descripción', control: 'textarea' }];
    case 'tarea':
      return [enunciado, { nombre: 'antes_de', etiqueta: 'Va antes de', control: 'input' }];
    case 'item': {
      const forma = formaDeLaRespuesta(pendiente);
      return [enunciado, ...(forma === undefined ? [] : CAMPOS_DE_LA_RESPUESTA[forma]), feedback];
    }
  }
}

/** El campo oculto de un formulario: lo que no se ve pero tiene que llegar al servidor. */
function campoOculto(nombre: string, valor: string): string {
  return `<input type="hidden" name="${nombre}" value="${escapar(valor)}">`;
}

/** Los atributos que avisan de un error al lector de pantalla; vacíos si el campo no tiene error. */
function atributosDelError(campo: CampoDelFormulario, hayError: boolean): string {
  if (!hayError) {
    return '';
  }
  // El error se lee primero y, si el campo es una lista, también su ayuda.
  const ayuda = campo.esLista === true ? ` ayuda-${campo.nombre}` : '';
  return ` aria-invalid="true" aria-describedby="error-${campo.nombre}${ayuda}"`;
}

/** El control del campo, con su valor escapado (en el `textarea` va como contenido; en el `input`, como `value`). */
function controlDe(campo: CampoDelFormulario, valor: string, hayError: boolean): string {
  const { nombre } = campo;
  const atributos = atributosDelError(campo, hayError);
  if (campo.control === 'textarea') {
    return `<textarea id="${nombre}" name="${nombre}" rows="3"${atributos}>${escapar(valor)}</textarea>`;
  }
  return `<input type="text" id="${nombre}" name="${nombre}" value="${escapar(valor)}"${atributos}>`;
}

/** Un campo: etiqueta, ayuda de las listas, control y, si el rechazo es de él, el motivo tras el control. */
function campoDelFormulario(campo: CampoDelFormulario, vista: VistaDeCorregir): string {
  const { nombre } = campo;
  const motivo = vista.rechazo?.control === nombre ? vista.rechazo.motivo : undefined;
  const clase = motivo === undefined ? 'campo' : 'campo campo--error';
  const ayuda = campo.esLista === true ? `<p class="texto-suave" id="ayuda-${nombre}">Una por línea.</p>` : '';
  const error =
    motivo === undefined
      ? ''
      : `<p class="campo__error" id="error-${nombre}" role="alert" tabindex="-1">${escapar(motivo)}</p>`;
  const control = controlDe(campo, vista.valores[nombre] ?? '', motivo !== undefined);
  return `<div class="${clase}"><label for="${nombre}">${campo.etiqueta}</label>${ayuda}${control}${error}</div>`;
}

/** La casilla de reservado de un ítem, fuera de `.campo`: marcada si el valor es `'on'`. */
function casillaDeReservado(vista: VistaDeCorregir): string {
  const marcada = vista.valores['reservado'] === 'on' ? ' checked' : '';
  return (
    '<div class="fila"><label for="reservado">Reservado</label>' +
    `<input class="interruptor" id="reservado" type="checkbox" role="switch" name="reservado"${marcada}></div>`
  );
}

/** El apartado de la cita, solo si la pieza la trae (hay `documento` en los valores de la pieza). */
function apartadoDeLaCita(vista: VistaDeCorregir): string {
  if (!('documento' in valoresDeLaPieza(vista.pendiente))) {
    return '';
  }
  const campos = CAMPOS_DE_LA_CITA.map((campo) => campoDelFormulario(campo, vista)).join('');
  return `<fieldset><legend>Cita</legend>${campos}</fieldset>`;
}

/** Los campos de la pieza por orden: los suyos, la casilla de reservado (solo ítems) y la cita. */
function camposDelFormulario(vista: VistaDeCorregir): string {
  const propios = camposPropios(vista)
    .map((campo) => campoDelFormulario(campo, vista))
    .join('');
  const reservado = vista.pendiente.tipo === 'item' ? casillaDeReservado(vista) : '';
  return propios + reservado + apartadoDeLaCita(vista);
}

/** El motivo de un rechazo que no es de ningún campo: arriba del formulario. */
function errorGeneral(vista: VistaDeCorregir): string {
  const { rechazo } = vista;
  if (rechazo === undefined || rechazo.control !== undefined) {
    return '';
  }
  return `<p class="campo__error" id="error-general" role="alert" tabindex="-1">${escapar(rechazo.motivo)}</p>`;
}

/**
 * Lo que va en el `<body>` del formulario de corregir la pieza `vista.pendiente` (todo texto escapado con `escapar`, de
 * `../../render/documento.ts`):
 * 1. `<main class="pantalla">` con `<h1>Corregir <Tipo> <id></h1>` (`NOMBRE_DEL_TIPO` de `pieza-de-revision.ts`: «Corregir Ítem I7»);
 * 2. si hay `vista.rechazo` sin `control`: `<p class="campo__error" id="error-general" role="alert" tabindex="-1">` con el motivo;
 * 3. `<form method="post" action="<RUTA_DE_CORREGIR>">` con `dominio`, `pieza` (el id) y `filtro` ocultos
 *    (`<input type="hidden" name="…" value="…">`) y, por este orden, los campos que la pieza tiene (`valoresDeLaPieza`
 *    de `formulario-de-correccion.ts` dice cuáles; el valor de cada uno es el de `vista.valores`, y uno que falte vale `''`):
 *    - objetivo: `texto`, «Instrucción»; ejemplo: `pasos`, «Pasos» (una por línea); categoría: `texto`, «Descripción»;
 *      tarea: `texto`, «Enunciado» y `antes_de` «Va antes de» (input de texto);
 *    - ítem: `texto` «Enunciado»; luego, según `formaDeLaRespuesta`: de opciones, `opciones` «Opciones» (una por línea) y
 *      `correcta` «Respuesta correcta» (input); escrita, `aceptadas` «Respuestas aceptadas» (una por línea); numérica,
 *      `valor` «Valor» (input) y `unidades` «Unidades» (una por línea); después `feedback` «Explicación (feedback)»
 *      (textarea) y, fuera de `.campo`, `<div class="fila"><label for="reservado">Reservado</label><input class="interruptor"
 *      id="reservado" type="checkbox" role="switch" name="reservado"[ checked]></div>` (`checked` si el valor es `'on'`);
 *    - si la pieza trae cita (hay `documento` en los valores): `<fieldset><legend>Cita</legend>` con `documento`
 *      «Documento» (input), `lugar` «Lugar» (input) y `fragmento` «Fragmento citado» (textarea);
 *    - cada campo es `<div class="campo[ campo--error]">` con `<label for="<name>">` y el control (`id` y `name` = el
 *      nombre; `<textarea rows="3">` para los textos largos y las listas, `<input type="text" value="…">` para `correcta`,
 *      `valor`, `antes_de`, `documento` y `lugar`). Las listas llevan `<p class="texto-suave" id="ayuda-<name>">Una por
 *      línea.</p>` tras el label. Si `vista.rechazo.control` es ese campo: `campo--error`, `aria-invalid="true"`,
 *      `aria-describedby` con `error-<name>` (y la ayuda, si la tiene) y, tras el control, `<p class="campo__error"
 *      id="error-<name>" role="alert" tabindex="-1">` con el motivo;
 *    - al final, `<div class="botones"><button class="boton" type="submit">Guardar la corrección</button><a class="boton
 *      boton--secundario" href="<revisionDe(dominio, filtro)>">Cancelar</a></div>`.
 */
export function cuerpoDeCorregir(vista: VistaDeCorregir): string {
  const { dominio, filtro, pendiente } = vista;
  const { id } = pendiente.pieza;
  return (
    '<main class="pantalla">' +
    `<h1>Corregir ${NOMBRE_DEL_TIPO[pendiente.tipo]} ${escapar(id)}</h1>` +
    errorGeneral(vista) +
    `<form method="post" action="${RUTA_DE_CORREGIR}">` +
    `${campoOculto('dominio', dominio)}${campoOculto('pieza', id)}${campoOculto('filtro', filtro)}` +
    camposDelFormulario(vista) +
    '<div class="botones"><button class="boton" type="submit">Guardar la corrección</button>' +
    `<a class="boton boton--secundario" href="${escapar(revisionDe(dominio, filtro))}">Cancelar</a></div>` +
    '</form></main>'
  );
}

/**
 * La página de una pieza que ya no está pendiente (se aprobó o se descartó en otra pestaña): `<main class="pantalla">`
 * con `<h1>Esa pieza ya no está pendiente</h1>`, `<p>` «<id> ya no está en el borrador de <dominio>: la aprobaste, la
 * descartaste o la corregiste desde otra pantalla.» y `<a class="boton" href="<revisionDe(dominio, filtro)>">Volver a la Revisión</a>`.
 */
export function cuerpoDePiezaAusente(dominio: string, pieza: string, filtro: FiltroRevision): string {
  return (
    '<main class="pantalla"><h1>Esa pieza ya no está pendiente</h1>' +
    `<p>${escapar(pieza)} ya no está en el borrador de ${escapar(dominio)}: la aprobaste, la descartaste o la corregiste desde otra pantalla.</p>` +
    `<a class="boton" href="${escapar(revisionDe(dominio, filtro))}">Volver a la Revisión</a></main>`
  );
}
