import { describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { ItemContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { rechazar, rechazarPorCausa } from '../../../../src/aplicacion/comun/resultado.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-corregir.ts';
import { pantalla as pantallaDeRevision } from '../../../../src/interfaz/pantallas/mate-revision.ts';
import { RUTA_DE_CORREGIR } from '../../../../src/interfaz/pantallas/material/vista-corregir.ts';
import { RUTA_DE_DESHACER } from '../../../../src/interfaz/pantallas/material/vista-revision.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { item, problema, reservado, tarea } from '../../aplicacion/comun/revision-fabricas.ts';
import {
  conCasos,
  conFormulario,
  cuerpoDelDominio,
  enviarAccion,
  paginasDe,
  peticionConBorrador,
} from './peticion-de-prueba.ts';

// Corregir una pieza (decisión 10 de `pant-pantallas-material`): `GET` y `POST /material/corregir`, con la aplicación
// real y ficheros en memoria. Los avisos y los rechazos que recuerda la pantalla son del módulo y van por dominio: cada
// prueba usa el suyo.

const { pedir, cuerpoDe } = paginasDe(pantalla);

/** La página de la pantalla si es una aceptada, con su título y su pestaña ya comprobados. */
function paginaDeCorregir(peticion: PeticionDePantalla, consulta: string): string {
  const pagina = pedir(peticion, consulta);
  if (!pagina.ok) {
    throw new Error(pagina.motivo);
  }
  expect(pagina.valor.titulo).toBe('Corregir una pieza');
  expect(pagina.valor.pestana).toBe('material');
  return pagina.valor.cuerpo;
}

/** El `POST` del formulario de Corregir con esos campos; devuelve adónde redirige. */
const enviar = (peticion: PeticionDePantalla, campos: Record<string, string>): Promise<string> =>
  enviarAccion(pantalla, RUTA_DE_CORREGIR, conFormulario(peticion, campos));

/** Los campos que manda el formulario de un ítem de opciones sin tocar, con los cambios que se pidan. */
const camposDeItem = (dominio: string, id: string, cambios: Record<string, string> = {}): Record<string, string> => ({
  dominio,
  pieza: id,
  texto: `Enunciado de ${id}`,
  opciones: 'a\nb',
  correcta: 'a',
  feedback: 'Feedback',
  ...cambios,
});

/** La pieza `id` tal como está ahora en el borrador del dominio; falla si ya no está. */
function piezaDelBorrador(peticion: PeticionDePantalla, dominio: string, id: string): Record<string, unknown> {
  const lectura = peticion.aplicacion.piezaDelBorrador({ dominio, pieza: id });
  if (!lectura.ok) {
    throw new Error(lectura.motivo);
  }
  return { ...lectura.valor.pieza };
}

/** El cuerpo de la Revisión del dominio. */
const cuerpoDeLaRevision = (peticion: PeticionDePantalla, dominio: string): string =>
  cuerpoDelDominio(pantallaDeRevision, peticion, dominio);

/** La misma petición con `corregirPieza` espiada, que sigue haciendo lo de siempre. */
function conCorregirEspiado(peticion: PeticionDePantalla): { peticion: PeticionDePantalla; espia: Mock } {
  const espia = vi.fn<Aplicacion['corregirPieza']>((entrada) => peticion.aplicacion.corregirPieza(entrada));
  return { peticion: conCasos(peticion, { corregirPieza: espia }), espia };
}

const BORRADOR = { items: [item('I7'), item('I8')] };

describe('GET /material/corregir', () => {
  it('es la página «Corregir una pieza» con la pestaña Material y los campos de la pieza', () => {
    const peticion = peticionConBorrador('cor-get-a', BORRADOR);
    const cuerpo = paginaDeCorregir(peticion, 'dominio=cor-get-a&pieza=I7');
    expect(cuerpo).toContain('<h1>Corregir el ítem I7</h1>');
    expect(cuerpo).toContain('>Enunciado de I7</textarea>');
    expect(cuerpo).toContain('>Feedback</textarea>');
    expect(cuerpo).toContain('<input type="hidden" name="pieza" value="I7">');
    expect(cuerpo).not.toContain('class="campo__error"');
  });

  it('lleva el filtro de la consulta en el formulario y en «Cancelar»', () => {
    const peticion = peticionConBorrador('cor-get-b', BORRADOR);
    const cuerpo = cuerpoDe(peticion, 'dominio=cor-get-b&pieza=I7&filtro=sin_fuente');
    expect(cuerpo).toContain('<input type="hidden" name="filtro" value="sin_fuente">');
    expect(cuerpo).toContain('href="/material/revision?dominio=cor-get-b&amp;filtro=sin_fuente">Cancelar</a>');
  });

  it('un dominio que no vale es el rechazo de la aplicación, tal cual', () => {
    const peticion = peticionConBorrador('cor-get-c', BORRADOR);
    const pagina = pedir(peticion, 'dominio=../x&pieza=I7');
    expect(pagina).toStrictEqual(peticion.aplicacion.piezaDelBorrador({ dominio: '../x', pieza: 'I7' }));
    expect(pagina.ok).toBe(false);
  });

  it('un rechazo que no es pieza_no_encontrada pasa tal cual, sin página amable', () => {
    const rechazo = rechazarPorCausa('otra_causa', 'No se puede leer el borrador.');
    const peticion = conCasos(peticionConBorrador('cor-get-d', BORRADOR), { piezaDelBorrador: () => rechazo });
    expect(pedir(peticion, 'dominio=cor-get-d&pieza=I7')).toStrictEqual(rechazo);
    const sinCausa = conCasos(peticion, { piezaDelBorrador: () => rechazar('Fallo.') });
    expect(pedir(sinCausa, 'dominio=cor-get-d&pieza=I7')).toStrictEqual(rechazar('Fallo.'));
  });

  it('una pieza que ya no está da la página amable, con el enlace a la Revisión con el filtro', () => {
    const peticion = peticionConBorrador('cor-get-e', BORRADOR);
    const cuerpo = paginaDeCorregir(peticion, 'dominio=cor-get-e&pieza=I99&filtro=un_solo_paso');
    expect(cuerpo).toContain('<h1>Esa pieza ya no está pendiente</h1>');
    expect(cuerpo).toContain('I99 ya no está en el borrador de cor-get-e');
    expect(cuerpo).toContain(
      'href="/material/revision?dominio=cor-get-e&amp;filtro=un_solo_paso">Volver a la Revisión</a>',
    );
  });
});

describe('GET /material/corregir tras un POST rechazado', () => {
  // El feedback vacío no pasa el formato: la aplicación lo rechaza junto al campo `feedback`.
  it('enseña lo escrito y el motivo junto a su campo, y la lectura siguiente ya no', async () => {
    const dominio = 'cor-rech-a';
    const peticion = peticionConBorrador(dominio, BORRADOR);
    await enviar(peticion, camposDeItem(dominio, 'I7', { texto: 'Lo que escribí', feedback: '' }));

    const primera = cuerpoDe(peticion, `dominio=${dominio}&pieza=I7`);
    expect(primera).toContain('>Lo que escribí</textarea>');
    expect(primera).toContain('<p class="campo__error" id="error-feedback" role="alert" tabindex="-1">');
    expect(primera).toContain('No se guarda la corrección');
    expect(primera).toContain('aria-invalid="true"');

    const segunda = cuerpoDe(peticion, `dominio=${dominio}&pieza=I7`);
    expect(segunda).toContain('>Enunciado de I7</textarea>');
    expect(segunda).not.toContain('Lo que escribí');
    expect(segunda).not.toContain('class="campo__error"');
  });
});

describe('POST /material/corregir: un dominio que no vale', () => {
  it.each(['', '../x', 'Mayús', 'a b'])('«%s» redirige a /material sin llamar a la aplicación', async (dominio) => {
    const { peticion, espia } = conCorregirEspiado(peticionConBorrador('cor-dom', BORRADOR));
    expect(await enviar(peticion, { dominio, pieza: 'I7' })).toBe('/material');
    expect(espia).not.toHaveBeenCalled();
  });
});

describe('POST /material/corregir: la corrección aceptada', () => {
  it('cambia la pieza en el borrador y vuelve a la Revisión del dominio', async () => {
    const dominio = 'cor-ok-a';
    const peticion = peticionConBorrador(dominio, BORRADOR);
    const destino = await enviar(peticion, camposDeItem(dominio, 'I7', { texto: '  Enunciado nuevo  ' }));
    expect(destino).toBe('/material/revision?dominio=cor-ok-a');
    expect(piezaDelBorrador(peticion, dominio, 'I7')['enunciado']).toBe('Enunciado nuevo');
    expect(piezaDelBorrador(peticion, dominio, 'I8')['enunciado']).toBe('Enunciado de I8');
  });

  it('la Revisión enseña «Ítem I7 corregido; sigue pendiente de aprobar.» con «Deshacer», y deshacer devuelve el original', async () => {
    const dominio = 'cor-ok-c';
    const peticion = peticionConBorrador(dominio, BORRADOR);
    await enviar(peticion, camposDeItem(dominio, 'I7', { texto: 'Enunciado nuevo' }));

    const tras = cuerpoDeLaRevision(peticion, dominio);
    expect(tras).toContain(
      '<span>Ítem I7 corregido; sigue pendiente de aprobar.</span><form method="post" action="/material/revision/deshacer">',
    );
    expect(tras).toContain('<button class="boton" type="submit">Deshacer</button>');
    expect(tras).toContain('Enunciado nuevo');

    await enviarAccion(pantallaDeRevision, RUTA_DE_DESHACER, conFormulario(peticion, { dominio }));
    expect(piezaDelBorrador(peticion, dominio, 'I7')['enunciado']).toBe('Enunciado de I7');
    expect(cuerpoDeLaRevision(peticion, dominio)).not.toContain('role="status"');
  });

  it('un valor numérico escrito con coma decimal se guarda como número', async () => {
    const dominio = 'cor-ok-d';
    const numerico: ItemContenido = { ...item('I3'), respuesta: { valor: 2.5, unidades: ['m'] } };
    const peticion = peticionConBorrador(dominio, { items: [numerico] });
    await enviar(peticion, {
      dominio,
      pieza: 'I3',
      texto: 'Enunciado de I3',
      valor: '3,75',
      unidades: 'm',
      feedback: 'Feedback',
    });
    expect(piezaDelBorrador(peticion, dominio, 'I3')['respuesta']).toStrictEqual({ valor: 3.75, unidades: ['m'] });
  });

  it('una tarea corregida dice «Tarea T1 corregida; sigue pendiente de aprobar.», en femenino', async () => {
    const dominio = 'cor-ok-e';
    const peticion = peticionConBorrador(dominio, { tareas: [tarea('T1')] });
    await enviar(peticion, { dominio, pieza: 'T1', texto: 'Otro enunciado', antes_de: '' });
    expect(cuerpoDeLaRevision(peticion, dominio)).toContain('Tarea T1 corregida; sigue pendiente de aprobar.');
  });
});

describe('POST /material/corregir: la casilla «Reservado»', () => {
  const BORRADOR_DE_PROBLEMAS = { items: [problema('P1'), reservado(problema('P2'))] };

  it('marcada guarda el ítem como reservado', async () => {
    const dominio = 'cor-res-a';
    const peticion = peticionConBorrador(dominio, BORRADOR_DE_PROBLEMAS);
    const destino = await enviar(peticion, camposDeItem(dominio, 'P1', { reservado: 'on' }));
    expect(destino).toBe('/material/revision?dominio=cor-res-a');
    expect(piezaDelBorrador(peticion, dominio, 'P1')['reservado']).toBe(true);
  });

  it('sin marcar quita la propiedad de un ítem que lo estaba', async () => {
    const dominio = 'cor-res-b';
    const peticion = peticionConBorrador(dominio, BORRADOR_DE_PROBLEMAS);
    await enviar(peticion, camposDeItem(dominio, 'P2'));
    expect(piezaDelBorrador(peticion, dominio, 'P2')).not.toHaveProperty('reservado');
  });
});

describe('POST /material/corregir: la corrección rechazada', () => {
  it('con un campo vuelve al formulario con el ancla de ese campo y no cambia la pieza', async () => {
    const dominio = 'cor-no-a';
    const peticion = peticionConBorrador(dominio, BORRADOR);
    const destino = await enviar(peticion, camposDeItem(dominio, 'I7', { texto: 'Cambiado', feedback: '' }));
    expect(destino).toBe('/material/corregir?dominio=cor-no-a&pieza=I7#error-feedback');
    expect(piezaDelBorrador(peticion, dominio, 'I7')['enunciado']).toBe('Enunciado de I7');
  });

  it('lleva el filtro en la dirección del formulario', async () => {
    const dominio = 'cor-no-b';
    const peticion = peticionConBorrador(dominio, BORRADOR);
    const destino = await enviar(peticion, camposDeItem(dominio, 'I7', { feedback: '', filtro: 'cita_no_encontrada' }));
    expect(destino).toBe('/material/corregir?dominio=cor-no-b&pieza=I7&filtro=cita_no_encontrada#error-feedback');
  });

  it.each(['0x10', '1e3', ''])('un valor «%s» en un ítem numérico se rechaza junto al campo valor', async (valor) => {
    const dominio = 'cor-no-c';
    const numerico: ItemContenido = { ...item('I3'), respuesta: { valor: 2.5 } };
    const peticion = peticionConBorrador(dominio, { items: [numerico] });
    const campos = { dominio, pieza: 'I3', texto: 'Enunciado de I3', valor, unidades: '', feedback: 'Feedback' };
    expect(await enviar(peticion, campos)).toBe('/material/corregir?dominio=cor-no-c&pieza=I3#error-valor');
    expect(piezaDelBorrador(peticion, dominio, 'I3')['respuesta']).toStrictEqual({ valor: 2.5 });
  });

  it('un antes_de que no es de ninguna tarea se rechaza junto a su campo', async () => {
    const dominio = 'cor-no-d';
    const peticion = peticionConBorrador(dominio, { tareas: [tarea('T1')] });
    const destino = await enviar(peticion, { dominio, pieza: 'T1', texto: 'Enunciado de T1', antes_de: 'T99' });
    expect(destino).toBe('/material/corregir?dominio=cor-no-d&pieza=T1#error-antes_de');
  });

  it('el motivo del rechazo sale con la etiqueta del campo, no con la propiedad del formato', async () => {
    const dominio = 'cor-no-h';
    const peticion = peticionConBorrador(dominio, BORRADOR);
    await enviar(peticion, camposDeItem(dominio, 'I7', { feedback: '' }));
    const cuerpo = cuerpoDe(peticion, `dominio=${dominio}&pieza=I7`);
    expect(cuerpo).toContain('falta o no es válido «Explicación (feedback)» en el ítem I7.');
    expect(cuerpo).not.toContain('«feedback»');
  });

  it('un rechazo sin campo vuelve con #error-general y el motivo sale arriba, escapado', async () => {
    const dominio = 'cor-no-e';
    const real = peticionConBorrador(dominio, BORRADOR);
    const peticion = conCasos(real, { corregirPieza: () => rechazar('Algo <falló>.') });
    expect(await enviar(peticion, camposDeItem(dominio, 'I7'))).toBe(
      '/material/corregir?dominio=cor-no-e&pieza=I7#error-general',
    );
    const cuerpo = cuerpoDe(peticion, `dominio=${dominio}&pieza=I7`);
    expect(cuerpo).toContain(
      '<p class="campo__error" id="error-general" role="alert" tabindex="-1">Algo &lt;falló&gt;.',
    );
  });

  it('un rechazo de un campo que la pieza no tiene también va arriba', async () => {
    const dominio = 'cor-no-f';
    const real = peticionConBorrador(dominio, { tareas: [tarea('T1')] });
    const peticion = conCasos(real, {
      corregirPieza: () => ({ ok: false, motivo: 'Falta el feedback.', campo: 'feedback' }),
    });
    const campos = { dominio, pieza: 'T1', texto: 'Enunciado de T1', antes_de: '' };
    expect(await enviar(peticion, campos)).toBe('/material/corregir?dominio=cor-no-f&pieza=T1#error-general');
  });

  it('manda a la aplicación la pieza que arman los campos, con el dominio y la pieza', async () => {
    const dominio = 'cor-no-g';
    const { peticion, espia } = conCorregirEspiado(peticionConBorrador(dominio, BORRADOR));
    await enviar(peticion, camposDeItem(dominio, 'I7', { texto: 'Nuevo' }));
    expect(espia).toHaveBeenCalledExactlyOnceWith({
      dominio,
      pieza: 'I7',
      corregida: expect.objectContaining({ id: 'I7', enunciado: 'Nuevo', feedback: 'Feedback' }) as unknown,
    });
  });
});

describe('POST /material/corregir: una pieza que ya no está', () => {
  it('redirige al formulario, que lo explica, sin corregir nada', async () => {
    const dominio = 'cor-aus-a';
    const { peticion, espia } = conCorregirEspiado(peticionConBorrador(dominio, BORRADOR));
    const destino = await enviar(peticion, camposDeItem(dominio, 'I99', { filtro: 'sin_fuente' }));
    expect(destino).toBe('/material/corregir?dominio=cor-aus-a&pieza=I99&filtro=sin_fuente');
    expect(espia).not.toHaveBeenCalled();
    expect(cuerpoDe(peticion, `dominio=${dominio}&pieza=I99`)).toContain('Esa pieza ya no está pendiente');
  });
});
