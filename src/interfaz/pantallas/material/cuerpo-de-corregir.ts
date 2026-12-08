import type { RejillaDeIconos } from '../../../aplicacion/mate/nombres-e-iconos-tipos.ts';
import type { FiltroRevision } from '../../../aplicacion/mate/revision.ts';
import { escapar } from '../../render/documento.ts';
import { rejillaDeIconos } from './rejilla-de-iconos.ts';
import { revisionDe } from './avisos-de-revision.ts';
import { formaDeLaRespuesta, valoresDeLaPieza } from './formulario-de-correccion.ts';
import type { FormaDeLaRespuesta } from './formulario-de-correccion.ts';
import { CON_ARTICULO } from './pieza-de-revision.ts';
import { RUTA_DE_CORREGIR } from './vista-corregir.ts';
import type { VistaDeCorregir } from './vista-corregir.ts';
import { enlaceDeVerTodos } from './vista-iconos.ts';

// El cuerpo de Corregir una pieza, sin la aplicación: lo pinta `../mate-corregir.ts`. Sin CSS nuevo salvo los `textarea`
// (`hoja-dialogo.css`): son las clases de la hoja servida (`.campo`, `.campo__error`, `.interruptor`, `.fila`, `.boton`).

/** Un campo del formulario: su `name` (que es también su `id`), su etiqueta y el control que lo escribe. */
interface CampoDelFormulario {
  readonly nombre: string;
  readonly etiqueta: string;
  /** `textarea` para los textos largos y las listas; `input` (de texto) para los cortos. */
  readonly control: 'textarea' | 'input';
  /** La ayuda tras la etiqueta (`id="ayuda-<nombre>"`): el control la enlaza con `aria-describedby`, haya o no error. */
  readonly ayuda?: string;
  /** El máximo de caracteres de un `input` (`maxlength`). */
  readonly maximo?: number;
}

const enunciado: CampoDelFormulario = { nombre: 'texto', etiqueta: 'Enunciado', control: 'textarea' };
const feedback: CampoDelFormulario = {
  nombre: 'feedback',
  etiqueta: 'Explicación (feedback)',
  control: 'textarea',
  ayuda: 'Por qué la respuesta es correcta y qué regla o paso lleva a ella; sin elogios ni notas.',
};
/**
 * El nombre corto de un objetivo (MATE-10.4): con el máximo de caracteres de la aplicación (`longitudMaximaDelNombre` de la
 * rejilla) como `maxlength` y como ayuda; sin rejilla, un campo sin tope.
 */
function campoDelNombre(rejilla: RejillaDeIconos | undefined): CampoDelFormulario {
  if (rejilla === undefined) {
    return { nombre: 'nombre', etiqueta: 'Nombre', control: 'input' };
  }
  const maximo = rejilla.longitudMaximaDelNombre;
  return {
    nombre: 'nombre',
    etiqueta: 'Nombre',
    control: 'input',
    ayuda: `Hasta ${String(maximo)} caracteres.`,
    maximo,
  };
}
const UNA_POR_LINEA = 'Una por línea.';
const AYUDA_DE_RESERVADO = 'No se practica; sirve para medir si lo aprendido vale en casos nuevos.';

/** Los campos de la respuesta de un ítem, según su forma. */
const CAMPOS_DE_LA_RESPUESTA: Readonly<Record<FormaDeLaRespuesta, readonly CampoDelFormulario[]>> = {
  opciones: [
    { nombre: 'opciones', etiqueta: 'Opciones', control: 'textarea', ayuda: UNA_POR_LINEA },
    { nombre: 'correcta', etiqueta: 'Respuesta correcta', control: 'input' },
  ],
  aceptadas: [{ nombre: 'aceptadas', etiqueta: 'Respuestas aceptadas', control: 'textarea', ayuda: UNA_POR_LINEA }],
  numerica: [
    { nombre: 'valor', etiqueta: 'Valor', control: 'input' },
    { nombre: 'unidades', etiqueta: 'Unidades', control: 'textarea', ayuda: UNA_POR_LINEA },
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
      return [{ nombre: 'pasos', etiqueta: 'Pasos', control: 'textarea', ayuda: 'Uno por línea.' }];
    case 'categoria':
      return [{ nombre: 'texto', etiqueta: 'Descripción', control: 'textarea' }];
    case 'tarea':
      return [
        enunciado,
        {
          nombre: 'antes_de',
          etiqueta: 'Va antes de',
          control: 'input',
          ayuda: 'El id de otra tarea; vacío, al final.',
        },
      ];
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

/**
 * Los atributos que enlazan el control con lo que lo explica para el lector de pantalla: su ayuda, si la tiene, y con error
 * `aria-invalid` y el error, que se lee primero.
 */
function atributosDelError(campo: CampoDelFormulario, hayError: boolean): string {
  const descripcion = [
    ...(hayError ? [`error-${campo.nombre}`] : []),
    ...(campo.ayuda === undefined ? [] : [`ayuda-${campo.nombre}`]),
  ].join(' ');
  return (hayError ? ' aria-invalid="true"' : '') + (descripcion === '' ? '' : ` aria-describedby="${descripcion}"`);
}

/** El control del campo, con su valor escapado (en el `textarea` va como contenido; en el `input`, como `value`). */
function controlDe(campo: CampoDelFormulario, valor: string, hayError: boolean): string {
  const { nombre } = campo;
  const atributos = atributosDelError(campo, hayError);
  if (campo.control === 'textarea') {
    return `<textarea id="${nombre}" name="${nombre}" rows="3"${atributos}>${escapar(valor)}</textarea>`;
  }
  // Ni el autocompletado ni el corrector tocan ids, valores o nombres de documento; el valor, con teclado decimal.
  const decimal = nombre === 'valor' ? ' inputmode="decimal"' : '';
  const maximo = campo.maximo === undefined ? '' : ` maxlength="${String(campo.maximo)}"`;
  return `<input type="text" id="${nombre}" name="${nombre}" value="${escapar(valor)}" autocomplete="off" spellcheck="false"${decimal}${maximo}${atributos}>`;
}

/** Un campo: etiqueta, ayuda de las listas, control y, si el rechazo es de él, el motivo tras el control. */
function campoDelFormulario(campo: CampoDelFormulario, vista: VistaDeCorregir): string {
  const { nombre } = campo;
  const motivo = vista.rechazo?.control === nombre ? vista.rechazo.motivo : undefined;
  const clase = motivo === undefined ? 'campo' : 'campo campo--error';
  const ayuda = campo.ayuda === undefined ? '' : `<p class="texto-suave" id="ayuda-${nombre}">${campo.ayuda}</p>`;
  const error =
    motivo === undefined
      ? ''
      : `<p class="campo__error" id="error-${nombre}" role="alert" tabindex="-1">${escapar(motivo)}</p>`;
  const control = controlDe(campo, vista.valores[nombre] ?? '', motivo !== undefined);
  return `<div class="${clase}"><label for="${nombre}">${campo.etiqueta}</label>${ayuda}${control}${error}</div>`;
}

/** Los iconos que ofrece el formulario: los de la rejilla o, sin ellos, solo el actual; el elegido siempre está. */
function iconosDelFormulario(vista: VistaDeCorregir, elegido: string): readonly string[] {
  const sugeridos = vista.rejilla?.iconos ?? [];
  const iconos = sugeridos.length === 0 ? [elegido] : sugeridos;
  return iconos.includes(elegido) ? iconos : [elegido, ...iconos];
}

/** El motivo de un rechazo del icono, tras el grupo de la rejilla. */
function errorDelIcono(vista: VistaDeCorregir): string {
  return vista.rechazo?.control === 'icono'
    ? `<p class="campo__error" id="error-icono" role="alert" tabindex="-1">${escapar(vista.rechazo.motivo)}</p>`
    : '';
}

/** El botón «Ver todos», solo si la rejilla lo pide. */
function botonVerTodos(vista: VistaDeCorregir): string {
  if (vista.rejilla?.verTodos !== true) {
    return '';
  }
  const direccion = enlaceDeVerTodos(vista.dominio, vista.pendiente.pieza.id, {
    desde: 'corregir',
    filtro: vista.filtro,
  });
  return `<a class="boton boton--secundario boton--ancho" href="${escapar(direccion)}">Ver todos</a>`;
}

/**
 * El icono de un objetivo con icono (MATE-10.4 y 10.17): `<fieldset><legend class="etiqueta">Icono</legend>` con la rejilla
 * (`rejillaDeIconos`, campo `icono`: los de `vista.rejilla.iconos`, o solo el actual si no hay; el valor del campo marcado y
 * añadido si no está) y, tras él, el motivo si el rechazo es del icono y el enlace «Ver todos» si la rejilla lo pide.
 */
function apartadoDelIcono(vista: VistaDeCorregir): string {
  const elegido = vista.valores['icono'] ?? '';
  const rejilla = rejillaDeIconos({
    campo: 'icono',
    iconos: iconosDelFormulario(vista, elegido),
    elegido,
    nombresDeLosIconos: vista.rejilla?.nombresDeLosIconos ?? {},
  });
  return `<fieldset><legend class="etiqueta">Icono</legend>${rejilla}</fieldset>${errorDelIcono(vista)}${botonVerTodos(vista)}`;
}

/** La casilla de reservado de un ítem, fuera de `.campo`: marcada si el valor es `'on'`. */
function casillaDeReservado(vista: VistaDeCorregir): string {
  const marcada = vista.valores['reservado'] === 'on' ? ' checked' : '';
  return (
    '<div class="fila"><label for="reservado">Reservado</label>' +
    `<input class="interruptor" id="reservado" type="checkbox" role="switch" name="reservado" aria-describedby="ayuda-reservado"${marcada}></div>` +
    `<p class="texto-suave" id="ayuda-reservado">${AYUDA_DE_RESERVADO}</p>`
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

/** Un objetivo con nombre e icono: el nombre, el icono y después la instrucción. */
function camposDelObjetivoNombrado(vista: VistaDeCorregir): string {
  const instruccion: CampoDelFormulario = { nombre: 'texto', etiqueta: 'Instrucción', control: 'textarea' };
  return (
    campoDelFormulario(campoDelNombre(vista.rejilla), vista) +
    apartadoDelIcono(vista) +
    campoDelFormulario(instruccion, vista)
  );
}

/** Los campos de la pieza por orden: los suyos, la casilla de reservado (solo ítems) y la cita. */
function camposDelFormulario(vista: VistaDeCorregir): string {
  if (vista.pendiente.tipo === 'objetivo' && 'nombre' in vista.valores) {
    return camposDelObjetivoNombrado(vista) + apartadoDeLaCita(vista);
  }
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
 * 1. `<main class="pantalla">` con `<h1>Corregir <el tipo> <id></h1>` (`CON_ARTICULO` de `pieza-de-revision.ts`: «Corregir el ítem I7»);
 * 2. si hay `vista.rechazo` sin `control`: `<p class="campo__error" id="error-general" role="alert" tabindex="-1">` con el motivo;
 * 3. `<form method="post" action="<RUTA_DE_CORREGIR>">` con `dominio`, `pieza` (el id) y `filtro` ocultos
 *    (`<input type="hidden" name="…" value="…">`) y, por este orden, los campos que la pieza tiene (`valoresDeLaPieza`
 *    de `formulario-de-correccion.ts` dice cuáles; el valor de cada uno es el de `vista.valores`, y uno que falte vale `''`):
 *    - objetivo con nombre e icono (hay `nombre` en los valores, MATE-10.4): `nombre` «Nombre» (input con `maxlength="30"` y su
 *      ayuda «Hasta 30 caracteres.»); luego `<fieldset><legend class="etiqueta">Icono</legend>` con la rejilla de radios
 *      `icono` (`rejillaDeIconos`: `vista.rejilla.iconos`, o solo el actual si no hay; el de `valores.icono` marcado, y
 *      añadido si no está) y, tras el `fieldset`, el motivo si el rechazo es del `icono` (`<p class="campo__error"
 *      id="error-icono" role="alert" tabindex="-1">`) y el enlace «Ver todos» (`enlaceDeVerTodos(dominio, id, 'corregir',
 *      filtro)`, `boton boton--secundario boton--ancho`) si `rejilla.verTodos`; y después `texto` «Instrucción». Un objetivo
 *      sin nombre (de un borrador viejo) solo tiene `texto`;
 *    - objetivo: `texto`, «Instrucción»; ejemplo: `pasos`, «Pasos» (una por línea); categoría: `texto`, «Descripción»;
 *      tarea: `texto`, «Enunciado» y `antes_de` «Va antes de» (input de texto);
 *    - ítem: `texto` «Enunciado»; luego, según `formaDeLaRespuesta`: de opciones, `opciones` «Opciones» (una por línea) y
 *      `correcta` «Respuesta correcta» (input); escrita, `aceptadas` «Respuestas aceptadas» (una por línea); numérica,
 *      `valor` «Valor» (input) y `unidades` «Unidades» (una por línea); después `feedback` «Explicación (feedback)»
 *      (textarea, con su ayuda) y, fuera de `.campo`, `<div class="fila"><label for="reservado">Reservado</label><input
 *      class="interruptor" id="reservado" type="checkbox" role="switch" name="reservado" aria-describedby="ayuda-reservado"[ checked]></div>`
 *      (`checked` si el valor es `'on'`) y su ayuda `<p class="texto-suave" id="ayuda-reservado">`;
 *    - si la pieza trae cita (hay `documento` en los valores): `<fieldset><legend>Cita</legend>` con `documento`
 *      «Documento» (input), `lugar` «Lugar» (input) y `fragmento` «Fragmento citado» (textarea);
 *    - cada campo es `<div class="campo[ campo--error]">` con `<label for="<name>">` y el control (`id` y `name` = el
 *      nombre; `<textarea rows="3">` para los textos largos y las listas, `<input type="text" value="…" autocomplete="off" spellcheck="false">` para
 *      `correcta`, `valor` (con `inputmode="decimal"`), `antes_de`, `documento` y `lugar`). Los campos con ayuda (las listas, `antes_de` y
 *      `feedback`) llevan `<p class="texto-suave" id="ayuda-<name>">` tras el label y `aria-describedby="ayuda-<name>"`
 *      siempre. Si `vista.rechazo.control` es ese campo: `campo--error`, `aria-invalid="true"`, `aria-describedby` con
 *      `error-<name>` (y la ayuda, si la tiene) y, tras el control, `<p class="campo__error" id="error-<name>"
 *      role="alert" tabindex="-1">` con el motivo;
 *    - al final, `<div class="botones"><button class="boton" type="submit">Guardar la corrección</button><a class="boton
 *      boton--secundario" href="<revisionDe(dominio, filtro)>">Cancelar</a></div>`.
 */
export function cuerpoDeCorregir(vista: VistaDeCorregir): string {
  const { dominio, filtro, pendiente } = vista;
  const { id } = pendiente.pieza;
  return (
    '<main class="pantalla">' +
    `<h1>Corregir ${CON_ARTICULO[pendiente.tipo]} ${escapar(id)}</h1>` +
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
 * con `<h1>Esa pieza ya no está pendiente</h1>`, `<p>` «<id> ya no está en el borrador de <dominio>: la aprobaste o la
 * descartaste en otra pantalla.» y `<a class="boton" href="<revisionDe(dominio, filtro)>">Volver a la Revisión</a>`.
 */
export function cuerpoDePiezaAusente(dominio: string, pieza: string, filtro: FiltroRevision): string {
  return (
    '<main class="pantalla"><h1>Esa pieza ya no está pendiente</h1>' +
    `<p>${escapar(pieza)} ya no está en el borrador de ${escapar(dominio)}: la aprobaste o la descartaste en otra pantalla.</p>` +
    `<a class="boton" href="${escapar(revisionDe(dominio, filtro))}">Volver a la Revisión</a></main>`
  );
}
