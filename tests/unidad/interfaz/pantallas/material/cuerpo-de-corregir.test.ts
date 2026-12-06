import { describe, expect, it } from 'vitest';
import type { Pendiente } from '../../../../../src/aplicacion/mate/mesa.ts';
import {
  cuerpoDeCorregir,
  cuerpoDePiezaAusente,
} from '../../../../../src/interfaz/pantallas/material/cuerpo-de-corregir.ts';
import { valoresDeLaPieza } from '../../../../../src/interfaz/pantallas/material/formulario-de-correccion.ts';
import type { VistaDeCorregir } from '../../../../../src/interfaz/pantallas/material/vista-corregir.ts';
import {
  cambiando,
  CATEGORIA,
  conFuente,
  dentro,
  deItem,
  ITEM_ESCRITO,
  ITEM_NUMERICO,
  ITEM_OPCIONES,
  OBJETIVO,
  TAREA,
  TAREA_ANTES_DE,
} from './piezas-del-formulario.ts';
import { item } from '../../../aplicacion/comun/revision-fabricas.ts';

// El cuerpo de Corregir una pieza (decisión 10 de `pant-pantallas-material`, PANT-5.x): un formulario con un campo por
// parte de la pieza, sus errores junto al campo y la página de una pieza que ya no está pendiente.

/** La vista de la pieza con los valores con que se abre el formulario y los campos que el test quiera cambiar. */
function vistaDe(pendiente: Pendiente, cambios: Partial<VistaDeCorregir> = {}): VistaDeCorregir {
  return { dominio: 'dom', filtro: 'pendientes', pendiente, valores: valoresDeLaPieza(pendiente), ...cambios };
}

/** Los `name` de los controles del cuerpo, por el orden en que salen (sin los campos ocultos). */
function nombresDeLosControles(html: string): string[] {
  return [...html.matchAll(/<(?:textarea|input type="text") id="([^"]+)"/g)].map(
    (coincidencia) => coincidencia[1] ?? '',
  );
}

describe('cuerpoDeCorregir: la cabecera y el formulario', () => {
  it('el título dice el tipo y el id, y el formulario envía a la ruta de corregir', () => {
    const html = cuerpoDeCorregir(vistaDe(ITEM_OPCIONES));
    expect(html).toContain('<main class="pantalla"><h1>Corregir el ítem I1</h1>');
    expect(html).toContain('<form method="post" action="/material/corregir">');
  });

  it('lleva el dominio, la pieza y el filtro ocultos, por este orden', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA, { filtro: 'sin_fuente' }));
    expect(html).toContain(
      '<input type="hidden" name="dominio" value="dom"><input type="hidden" name="pieza" value="T1">' +
        '<input type="hidden" name="filtro" value="sin_fuente">',
    );
  });

  it('acaba con Guardar y un Cancelar que vuelve a la Revisión con el filtro', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA, { filtro: 'cita_no_encontrada' }));
    expect(html).toContain(
      '<div class="botones"><button class="boton" type="submit">Guardar la corrección</button>' +
        '<a class="boton boton--secundario" href="/material/revision?dominio=dom&amp;filtro=cita_no_encontrada">Cancelar</a></div></form>',
    );
  });

  it('Cancelar no añade el filtro si es el de por defecto', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA));
    expect(html).toContain('href="/material/revision?dominio=dom">Cancelar</a>');
  });
});

describe('cuerpoDeCorregir: los campos de cada tipo de pieza', () => {
  it('un objetivo tiene la Instrucción', () => {
    const html = cuerpoDeCorregir(vistaDe(OBJETIVO));
    expect(nombresDeLosControles(html)).toEqual(['texto']);
    expect(html).toContain('<label for="texto">Instrucción</label>');
    expect(html).toContain('<textarea id="texto" name="texto" rows="3">');
    expect(html).not.toContain('reservado');
  });

  it('un ejemplo tiene los Pasos, una lista con su ayuda', () => {
    const html = cuerpoDeCorregir(vistaDe(dentro()));
    expect(nombresDeLosControles(html)).toEqual(['pasos']);
    expect(html).toContain(
      '<label for="pasos">Pasos</label><p class="texto-suave" id="ayuda-pasos">Uno por línea.</p><textarea id="pasos" name="pasos" rows="3" aria-describedby="ayuda-pasos">',
    );
  });

  it('una categoría tiene la Descripción', () => {
    const html = cuerpoDeCorregir(vistaDe(CATEGORIA));
    expect(nombresDeLosControles(html)).toEqual(['texto']);
    expect(html).toContain('<label for="texto">Descripción</label>');
  });

  it('una tarea sin antes_de tiene el Enunciado y «Va antes de» vacío, en un input de texto', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA));
    expect(nombresDeLosControles(html)).toEqual(['texto', 'antes_de']);
    expect(html).toContain('<label for="texto">Enunciado</label>');
    expect(html).toContain(
      '<label for="antes_de">Va antes de</label><p class="texto-suave" id="ayuda-antes_de">El id de otra tarea; vacío, al final.</p>' +
        '<input type="text" id="antes_de" name="antes_de" value="" autocomplete="off" spellcheck="false" aria-describedby="ayuda-antes_de">',
    );
  });

  it('una tarea con antes_de lo lleva como valor del input', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA_ANTES_DE));
    expect(html).toContain(
      '<input type="text" id="antes_de" name="antes_de" value="T1" autocomplete="off" spellcheck="false" aria-describedby="ayuda-antes_de">',
    );
  });

  it('un ítem de opciones tiene el enunciado, las opciones, la correcta y el feedback, por ese orden', () => {
    const html = cuerpoDeCorregir(vistaDe(ITEM_OPCIONES));
    expect(nombresDeLosControles(html)).toEqual(['texto', 'opciones', 'correcta', 'feedback']);
    expect(html).toContain(
      '<label for="opciones">Opciones</label><p class="texto-suave" id="ayuda-opciones">Una por línea.</p>',
    );
    expect(html).toContain(
      '<label for="correcta">Respuesta correcta</label><input type="text" id="correcta" name="correcta"',
    );
    expect(html).toContain(
      '<label for="feedback">Explicación (feedback)</label><p class="texto-suave" id="ayuda-feedback">Por qué la respuesta es correcta y qué regla o paso lleva a ella; sin elogios ni notas.</p>' +
        '<textarea id="feedback" name="feedback" rows="3" aria-describedby="ayuda-feedback">',
    );
  });

  it('un ítem de respuesta escrita tiene las Respuestas aceptadas, una por línea', () => {
    const html = cuerpoDeCorregir(vistaDe(ITEM_ESCRITO));
    expect(nombresDeLosControles(html)).toEqual(['texto', 'aceptadas', 'feedback']);
    expect(html).toContain(
      '<label for="aceptadas">Respuestas aceptadas</label><p class="texto-suave" id="ayuda-aceptadas">',
    );
    expect(html).toContain('>uno\none</textarea>');
  });

  it('un ítem numérico tiene el Valor en un input y las Unidades en una lista', () => {
    const html = cuerpoDeCorregir(vistaDe(ITEM_NUMERICO));
    expect(nombresDeLosControles(html)).toEqual(['texto', 'valor', 'unidades', 'feedback']);
    expect(html).toContain(
      '<input type="text" id="valor" name="valor" value="2.5" autocomplete="off" spellcheck="false" inputmode="decimal">',
    );
    expect(html).toContain(
      '<label for="unidades">Unidades</label><p class="texto-suave" id="ayuda-unidades">Una por línea.</p>',
    );
    expect(html).toContain('>m\nmetros</textarea>');
  });

  it('las listas, «Va antes de» y el feedback llevan ayuda enlazada al control, y los demás campos no', () => {
    const html = cuerpoDeCorregir(vistaDe(ITEM_NUMERICO));
    expect(html).toContain('<textarea id="unidades" name="unidades" rows="3" aria-describedby="ayuda-unidades">');
    expect(html).toContain('<textarea id="feedback" name="feedback" rows="3" aria-describedby="ayuda-feedback">');
    expect(html).not.toContain('id="ayuda-valor"');
    expect(html).not.toContain('id="ayuda-texto"');
    expect(html).not.toContain('aria-describedby="ayuda-texto"');
  });

  it('el valor de cada campo es el de vista.valores, y uno que falte vale vacío', () => {
    const valores = { texto: 'Otro enunciado' };
    const html = cuerpoDeCorregir(vistaDe(TAREA, { valores }));
    expect(html).toContain('rows="3">Otro enunciado</textarea>');
    expect(html).toContain(
      'id="antes_de" name="antes_de" value="" autocomplete="off" spellcheck="false" aria-describedby="ayuda-antes_de">',
    );
  });
});

describe('cuerpoDeCorregir: el reservado de un ítem', () => {
  it('con valor «on», la casilla va marcada, como interruptor y fuera de .campo', () => {
    const html = cuerpoDeCorregir(vistaDe(ITEM_OPCIONES, { valores: cambiando(ITEM_OPCIONES, { reservado: 'on' }) }));
    expect(html).toContain(
      '<div class="fila"><label for="reservado">Reservado</label><input class="interruptor" id="reservado" type="checkbox" role="switch" name="reservado" aria-describedby="ayuda-reservado" checked></div>' +
        '<p class="texto-suave" id="ayuda-reservado">No se practica; sirve para medir si lo aprendido vale en casos nuevos.</p>',
    );
  });

  it('sin el valor «on», la casilla no va marcada', () => {
    const html = cuerpoDeCorregir(vistaDe(ITEM_OPCIONES));
    expect(html).toContain('type="checkbox" role="switch" name="reservado" aria-describedby="ayuda-reservado"></div>');
    expect(html).not.toContain('checked');
  });

  it('va tras el feedback y antes de la cita', () => {
    const pendiente = conFuente(ITEM_ESCRITO);
    const html = cuerpoDeCorregir(vistaDe(pendiente));
    const feedback = html.indexOf('id="feedback"');
    const reservado = html.indexOf('id="reservado"');
    expect(feedback).toBeGreaterThan(-1);
    expect(reservado).toBeGreaterThan(feedback);
    expect(html.indexOf('<fieldset>')).toBeGreaterThan(reservado);
  });

  it('una pieza que no es un ítem no tiene la casilla', () => {
    expect(cuerpoDeCorregir(vistaDe(TAREA))).not.toContain('reservado');
    expect(cuerpoDeCorregir(vistaDe(CATEGORIA))).not.toContain('reservado');
  });
});

describe('cuerpoDeCorregir: la cita', () => {
  it('una pieza con cita tiene el fieldset con Documento, Lugar y Fragmento citado', () => {
    const html = cuerpoDeCorregir(vistaDe(conFuente(TAREA)));
    expect(html).toContain('<fieldset><legend>Cita</legend>');
    expect(nombresDeLosControles(html)).toEqual(['texto', 'antes_de', 'documento', 'lugar', 'fragmento']);
    expect(html).toContain(
      '<label for="documento">Documento</label><input type="text" id="documento" name="documento" value="apuntes.pdf" autocomplete="off" spellcheck="false">',
    );
    expect(html).toContain(
      '<label for="lugar">Lugar</label><input type="text" id="lugar" name="lugar" value="página 12" autocomplete="off" spellcheck="false">',
    );
    expect(html).toContain(
      '<label for="fragmento">Fragmento citado</label><textarea id="fragmento" name="fragmento" rows="3">buena</textarea></div></fieldset>',
    );
  });

  it('una pieza sin cita no tiene el fieldset', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA));
    expect(html).not.toContain('<fieldset>');
    expect(html).not.toContain('documento');
  });
});

describe('cuerpoDeCorregir: el rechazo', () => {
  it('con control, marca el campo y enlaza el motivo; sin tocar los demás', () => {
    const rechazo = { control: 'texto', motivo: 'El enunciado no puede estar vacío.' };
    const html = cuerpoDeCorregir(vistaDe(TAREA, { rechazo }));
    expect(html).toContain('<div class="campo campo--error"><label for="texto">Enunciado</label>');
    expect(html).toContain(
      '<textarea id="texto" name="texto" rows="3" aria-invalid="true" aria-describedby="error-texto">',
    );
    expect(html).toContain(
      '</textarea><p class="campo__error" id="error-texto" role="alert" tabindex="-1">El enunciado no puede estar vacío.</p></div>',
    );
    expect(html).toContain('<div class="campo"><label for="antes_de">');
    expect(html).not.toContain('error-general');
  });

  it('en un input, el aria-invalid y el aria-describedby van tras el value', () => {
    const rechazo = { control: 'valor', motivo: 'Valor no válido.' };
    const html = cuerpoDeCorregir(vistaDe(ITEM_NUMERICO, { rechazo }));
    expect(html).toContain(
      '<input type="text" id="valor" name="valor" value="2.5" autocomplete="off" spellcheck="false" inputmode="decimal" aria-invalid="true" aria-describedby="error-valor">',
    );
  });

  it('en una lista, el aria-describedby enlaza también la ayuda', () => {
    const rechazo = { control: 'opciones', motivo: 'Faltan opciones.' };
    const html = cuerpoDeCorregir(vistaDe(ITEM_OPCIONES, { rechazo }));
    expect(html).toContain('aria-invalid="true" aria-describedby="error-opciones ayuda-opciones"');
    expect(html).toContain('id="error-opciones" role="alert" tabindex="-1">Faltan opciones.</p>');
  });

  it('con control, solo ese campo lleva error', () => {
    const rechazo = { control: 'feedback', motivo: 'Falta el feedback.' };
    const html = cuerpoDeCorregir(vistaDe(ITEM_OPCIONES, { rechazo }));
    expect(html.match(/campo--error/g)).toHaveLength(1);
    expect(html.match(/aria-invalid/g)).toHaveLength(1);
  });

  it('sin control, el motivo va arriba, tras el título y antes del formulario', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA, { rechazo: { motivo: 'No se pudo guardar.' } }));
    expect(html).toContain(
      '<h1>Corregir la tarea T1</h1><p class="campo__error" id="error-general" role="alert" tabindex="-1">No se pudo guardar.</p><form',
    );
    expect(html).not.toContain('campo--error');
    expect(html).not.toContain('aria-invalid');
  });

  it('sin rechazo no hay ningún aviso de error', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA));
    expect(html).not.toContain('campo__error');
    expect(html).not.toContain('role="alert"');
  });
});

describe('cuerpoDeCorregir: el texto de fuera va escapado', () => {
  it('un valor con HTML se escapa en un textarea y en un input', () => {
    const valores = cambiando(TAREA_ANTES_DE, { texto: '<b>"x"</b> & y', antes_de: '"><script>' });
    const html = cuerpoDeCorregir(vistaDe(TAREA_ANTES_DE, { valores }));
    expect(html).toContain('>&lt;b&gt;&quot;x&quot;&lt;/b&gt; &amp; y</textarea>');
    expect(html).toContain('value="&quot;&gt;&lt;script&gt;"');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
  });

  it('el motivo se escapa', () => {
    const rechazo = { control: 'texto', motivo: '<img src=x onerror=alert(1)>' };
    const html = cuerpoDeCorregir(vistaDe(TAREA, { rechazo }));
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;</p>');
    expect(html).not.toContain('<img');
  });

  it('el motivo sin control también se escapa', () => {
    const html = cuerpoDeCorregir(vistaDe(TAREA, { rechazo: { motivo: '<i>mal</i>' } }));
    expect(html).toContain('>&lt;i&gt;mal&lt;/i&gt;</p>');
  });

  it('el dominio y el id de la pieza se escapan en los campos ocultos, el título y el enlace', () => {
    const pendiente = deItem({ ...item('I"1'), id: 'I"<1>' });
    const html = cuerpoDeCorregir(vistaDe(pendiente, { dominio: 'd"&m' }));
    expect(html).toContain('<h1>Corregir el ítem I&quot;&lt;1&gt;</h1>');
    expect(html).toContain('name="pieza" value="I&quot;&lt;1&gt;"');
    expect(html).toContain('name="dominio" value="d&quot;&amp;m"');
    expect(html).toContain('href="/material/revision?dominio=d%22%26m">Cancelar');
  });
});

describe('cuerpoDePiezaAusente', () => {
  it('dice que la pieza ya no está pendiente y vuelve a la Revisión con el filtro', () => {
    const html = cuerpoDePiezaAusente('dom', 'I7', 'sin_fuente');
    expect(html).toBe(
      '<main class="pantalla"><h1>Esa pieza ya no está pendiente</h1>' +
        '<p>I7 ya no está en el borrador de dom: la aprobaste o la descartaste en otra pantalla.</p>' +
        '<a class="boton" href="/material/revision?dominio=dom&amp;filtro=sin_fuente">Volver a la Revisión</a></main>',
    );
  });

  it('con el filtro por defecto, el enlace no lo lleva', () => {
    expect(cuerpoDePiezaAusente('dom', 'I7', 'pendientes')).toContain('href="/material/revision?dominio=dom">');
  });

  it('escapa el dominio y el id', () => {
    const html = cuerpoDePiezaAusente('<d>', '<I7>', 'pendientes');
    expect(html).toContain('<p>&lt;I7&gt; ya no está en el borrador de &lt;d&gt;:');
    expect(html).not.toContain('<I7>');
  });
});
