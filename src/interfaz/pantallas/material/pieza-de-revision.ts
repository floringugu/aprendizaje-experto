import type { FiltroRevision, Marca } from '../../../aplicacion/mate/revision.ts';
import type { FichaDePieza } from '../../../aplicacion/pant/fichas-del-borrador.ts';
import { ICONO_GENERAL, iconoDeObjetivo } from '../../iconos/icono.ts';
import { escapar } from '../../render/documento.ts';
import { hojaDeFuente, idDeLaHoja } from './hoja-de-fuente.ts';
import { enlaceDeCorregir } from './vista-corregir.ts';
import { RUTA_DE_APROBAR, RUTA_DE_DESCARTAR, RUTA_DEL_DIAGRAMA } from './vista-revision.ts';
import type { PiezaDeRevision } from './vista-revision.ts';

// Una pieza pendiente de la Revisión como `<article class="bloque">` (`maquetas/revision.html`). Sin CSS nuevo: son las
// clases de la hoja servida. Todo texto de fuera va escapado con `escapar` (`../../render/documento.ts`).

/** El nombre de cada tipo de pieza, para el título: «Ítem I7», «Objetivo O2», «Ejemplo E1», «Categoría C1», «Tarea T3». */
export const NOMBRE_DEL_TIPO = {
  objetivo: 'Objetivo',
  ejemplo: 'Ejemplo',
  item: 'Ítem',
  categoria: 'Categoría',
  tarea: 'Tarea',
} as const;

/** Con artículo, para los botones y el aviso: «el ítem», «la categoría» (las dos femeninas: categoría y tarea). */
export const CON_ARTICULO = {
  objetivo: 'el objetivo',
  ejemplo: 'el ejemplo',
  item: 'el ítem',
  categoria: 'la categoría',
  tarea: 'la tarea',
} as const;

/** Lo que dice la hoja de una pieza con fuente cuando la pantalla no ha podido traerla. */
const FUENTE_NO_ABIERTA = { ok: false, motivo: 'No se ha podido abrir la fuente.' } as const;

/** El texto de cada marca y si es un aviso (`marca--aviso`) o solo una nota. */
const MARCAS = {
  sin_fuente: { texto: 'No está en tu material', clase: 'marca marca--aviso' },
  cita_no_encontrada: { texto: 'Cita no encontrada', clase: 'marca marca--aviso' },
  un_solo_paso: { texto: 'Un solo paso', clase: 'marca' },
} as const satisfies Record<Marca, { texto: string; clase: string }>;

function marca(clase: string, texto: string): string {
  return `<span class="${clase}">${escapar(texto)}</span>`;
}

/** El nombre y el icono del objetivo (MATE-10.4), si la pieza los trae: sin ninguno de los dos, nada. */
function nombreEIcono({ nombre, icono }: PiezaDeRevision): string {
  if (nombre === undefined && icono === undefined) {
    return '';
  }
  const texto = nombre === undefined ? '' : `<span class="objetivo__nombre">${escapar(nombre)}</span>`;
  return `<div class="objetivo">${iconoDeObjetivo(icono ?? ICONO_GENERAL)}${texto}</div>`;
}

/** Las marcas, por este orden: las de la aplicación, «Reservado» y, en una tarea, a qué otra va antes. */
function marcasDeLaPieza({ ficha, marcas, reservado }: PiezaDeRevision): string {
  const marcados = marcas.map((nombre) => marca(MARCAS[nombre].clase, MARCAS[nombre].texto));
  if (reservado) {
    marcados.push(marca('marca', 'Reservado'));
  }
  if (ficha.tipo === 'tarea' && ficha.antesDe !== undefined) {
    marcados.push(marca('marca', `Va antes de ${ficha.antesDe}`));
  }
  return marcados.length === 0 ? '' : `<div class="marcas">${marcados.join('')}</div>`;
}

/** El contenido que se lee de la pieza, según su tipo. */
function contenidoDeLaFicha(ficha: FichaDePieza): string {
  if (ficha.tipo === 'ejemplo') {
    return `<ol>${ficha.pasos.map((paso) => `<li>${escapar(paso)}</li>`).join('')}</ol>`;
  }
  const texto = `<p>${escapar(ficha.texto)}</p>`;
  if (ficha.tipo !== 'item') {
    return texto;
  }
  return (
    `${texto}<p><span class="etiqueta">Respuesta:</span> «${escapar(ficha.respuesta)}»</p>` +
    `<p><span class="etiqueta">Feedback:</span> ${escapar(ficha.feedback)}</p>`
  );
}

/** El diagrama de la pieza como imagen: el servidor lo sirve aparte, y el navegador no ejecuta nada de un SVG en `<img>`. */
function diagramaDeLaFicha(ficha: FichaDePieza, dominio: string): string {
  if (!ficha.tieneDiagrama) {
    return '';
  }
  const consulta = `dominio=${encodeURIComponent(dominio)}&pieza=${encodeURIComponent(ficha.id)}`;
  const descripcion = 'texto' in ficha ? `Diagrama de ${ficha.id}: ${ficha.texto}` : `Diagrama de ${ficha.id}`;
  return `<div class="diagrama"><img src="${escapar(`${RUTA_DEL_DIAGRAMA}?${consulta}`)}" alt="${escapar(descripcion)}"></div>`;
}

/** Los botones de la pieza, todos hijos directos del `div`: la hoja servida los coloca con `.botones--pieza > .boton`. */
function botonesDeLaPieza(ficha: FichaDePieza, dominio: string, filtro: FiltroRevision): string {
  const id = escapar(ficha.id);
  const articulo = CON_ARTICULO[ficha.tipo];
  const verFuente = ficha.tieneFuente
    ? '<button class="boton boton--secundario" type="button" command="show-modal" ' +
      `commandfor="${idDeLaHoja(ficha.id)}" aria-label="Ver fuente de ${id}">Ver fuente</button>`
    : '';
  const corregir = `<a class="boton boton--secundario" href="${escapar(enlaceDeCorregir(dominio, ficha.id, filtro))}" aria-label="Corregir ${articulo} ${id}">Corregir ${articulo}…</a>`;
  return (
    `<div class="botones botones--pieza">${verFuente}${corregir}` +
    `<button class="boton boton--secundario" type="submit" form="descartar-${id}" aria-label="Descartar ${articulo} ${id}">Descartar ${articulo}</button>` +
    `<button class="boton" type="submit" form="aprobar-${id}" aria-label="Aprobar ${articulo} ${id}">Aprobar ${articulo}</button></div>`
  );
}

const RUTAS_DE_LAS_ACCIONES = { aprobar: RUTA_DE_APROBAR, descartar: RUTA_DE_DESCARTAR } as const;

/** Un formulario `POST` sin botón propio: lo envía el botón de la pieza con su atributo `form`. */
function formularioDeLaPieza(
  accion: keyof typeof RUTAS_DE_LAS_ACCIONES,
  id: string,
  contexto: { readonly dominio: string; readonly filtro: string },
): string {
  const oculto = (nombre: string, valor: string): string =>
    `<input type="hidden" name="${nombre}" value="${escapar(valor)}">`;
  return (
    `<form id="${accion}-${escapar(id)}" method="post" action="${RUTAS_DE_LAS_ACCIONES[accion]}">` +
    `${oculto('dominio', contexto.dominio)}${oculto('pieza', id)}${oculto('filtro', contexto.filtro)}</form>`
  );
}

/**
 * `<article class="bloque" aria-labelledby="pieza-<id>">` con, por este orden:
 * 1. `<h3 id="pieza-<id>">` «<NOMBRE_DEL_TIPO> <id>»;
 * 2. si la pieza trae `nombre` o `icono` (un objetivo del borrador, MATE-10.4): `<div class="objetivo">` con
 *    `iconoDeObjetivo(icono)` (`ICONO_GENERAL` si solo trae el nombre) y, si hay nombre, `<span class="objetivo__nombre">` con
 *    el nombre escapado;
 * 3. si hay marcas: `<div class="marcas">` con un `<span class="marca …">` por cada una, en este orden: las de
 *    `marcas` (`sin_fuente` «No está en tu material» y `cita_no_encontrada` «Cita no encontrada», con `marca marca--aviso`;
 *    `un_solo_paso` «Un solo paso», con `marca`), `reservado` «Reservado» y, en una tarea con `antesDe`, «Va antes de <antesDe>»;
 * 4. el contenido de la ficha: objetivo, categoría y tarea, `<p>texto</p>`; ejemplo, un `<ol>` con un `<li>` por paso;
 *    ítem, `<p>texto</p>`, `<p><span class="etiqueta">Respuesta:</span> «<respuesta>»</p>` y
 *    `<p><span class="etiqueta">Feedback:</span> <feedback></p>`;
 * 5. si `tieneDiagrama`: `<div class="diagrama"><img src="<RUTA_DEL_DIAGRAMA>?dominio=…&pieza=…" alt="Diagrama de <id>"></div>`
 *    (URL con `encodeURIComponent`, `&` escapado como `&amp;` en el atributo; el `alt` lleva también el texto de la
 *    ficha si lo tiene: «Diagrama de O2: <texto>»);
 * 6. `<div class="botones botones--pieza">` con, solo botones HIJOS DIRECTOS (la hoja servida los coloca con `.botones--pieza > .boton`):
 *    - si `tieneFuente`: `<button class="boton boton--secundario" type="button" command="show-modal" commandfor="<idDeLaHoja>"
 *      aria-label="Ver fuente de <id>">Ver fuente</button>`;
 *    - `<a class="boton boton--secundario" href="<enlaceDeCorregir(dominio, id, filtro)>" aria-label="Corregir <CON_ARTICULO> <id>">Corregir <CON_ARTICULO>…</a>`
 *      (un enlace, no un botón: lleva a la pantalla de Corregir; el `&` del `href` va como `&amp;`);
 *    - `<button class="boton boton--secundario" type="submit" form="descartar-<id>" aria-label="Descartar <CON_ARTICULO> <id>">Descartar <CON_ARTICULO></button>`;
 *    - `<button class="boton" type="submit" form="aprobar-<id>" aria-label="Aprobar <CON_ARTICULO> <id>">Aprobar <CON_ARTICULO></button>`;
 * 7. detrás del `div`, los dos formularios `<form id="aprobar-<id>" method="post" action="<RUTA_DE_APROBAR>">` y
 *    `descartar-<id>` (`RUTA_DE_DESCARTAR`), cada uno con `dominio`, `pieza` (el id) y `filtro` ocultos;
 * 8. si `tieneFuente`: `hojaDeFuente(id, fuente)` (si la pieza no trae `fuente`, un rechazo con «No se ha podido abrir la
 *    fuente.»).
 */
export function articuloDePieza(pieza: PiezaDeRevision, dominio: string, filtro: FiltroRevision): string {
  const { ficha } = pieza;
  const id = escapar(ficha.id);
  const hoja = ficha.tieneFuente ? hojaDeFuente(ficha.id, pieza.fuente ?? FUENTE_NO_ABIERTA) : '';
  return (
    `<article class="bloque" aria-labelledby="pieza-${id}">` +
    `<h3 id="pieza-${id}">${NOMBRE_DEL_TIPO[ficha.tipo]} ${id}</h3>` +
    nombreEIcono(pieza) +
    marcasDeLaPieza(pieza) +
    contenidoDeLaFicha(ficha) +
    diagramaDeLaFicha(ficha, dominio) +
    botonesDeLaPieza(ficha, dominio, filtro) +
    formularioDeLaPieza('aprobar', ficha.id, { dominio, filtro }) +
    formularioDeLaPieza('descartar', ficha.id, { dominio, filtro }) +
    `${hoja}</article>`
  );
}
