import { describe, expect, it } from 'vitest';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { Mesa, PropuestaDeNombreGuardada } from '../../../../src/aplicacion/mate/mesa.ts';
import { crearRevisionDelMaterial } from '../../../../src/aplicacion/mate/revision-del-material.ts';
import type { Revision } from '../../../../src/aplicacion/mate/revision.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, externosDe, item, mesaDe, objetivo, tarea } from '../comun/revision-fabricas.ts';

// Los grupos de la Revisión del material llevan el nombre y el icono de su objetivo, de la respuesta única de MATE, para que
// la pantalla no titule el grupo con el id (@PANT-14.1). Una propuesta sin aprobar manda sobre lo aprobado; sin nombre e
// icono, el respaldo: la instrucción recortada con el icono «tema-general». El máximo es el de los parámetros (30 en los tests).

const DOMINIO = 'ficticio';
const ICONO_DE_RESPALDO = 'tema-general';

/** Un objetivo con su nombre y su icono, como queda aprobado o en el borrador tras MATE-10. */
const nombrado = (id: string, nombre: string, icono: string): ObjetivoContenido => ({
  ...objetivo(id),
  nombre,
  icono,
});

const propuesta = (id: string, nombre: string, icono: string): PropuestaDeNombreGuardada => ({
  objetivo: id,
  nombre,
  icono,
});

/** Abre la revisión de `mesa` por el caso de uso, con los parámetros de prueba (máximo del nombre: 30). */
function abrir(mesa: Mesa): Revision {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesa, DOMINIO);
  const resultado = crearRevisionDelMaterial(externosDe(ficheros)).abrirRevision({ dominio: DOMINIO });
  if (!resultado.ok) throw new Error(`Se esperaba éxito y fue un rechazo: ${resultado.motivo}`);
  return resultado.valor;
}

/** El grupo del objetivo `id`; falla con un mensaje claro si no sale. */
function grupoDe(revision: Revision, id: string): Revision['grupos'][number] {
  const grupo = revision.grupos.find(({ objetivo: del }) => del === id);
  if (grupo === undefined) throw new Error(`No sale el grupo del objetivo ${id}`);
  return grupo;
}

describe('abrirRevision: nombre e icono del grupo de un objetivo aprobado', () => {
  it('@PANT-14.1 un objetivo aprobado con nombre e icono los lleva en su grupo', () => {
    const mesa = mesaDe({ items: [item('I1')] }, { objetivos: [nombrado('O1', 'Fracciones', 'i1')] });
    expect(grupoDe(abrir(mesa), 'O1')).toMatchObject({ nombre: 'Fracciones', icono: 'i1' });
  });

  it('@PANT-14.1 una propuesta sin aprobar del borrador manda sobre el nombre y el icono aprobados', () => {
    const mesa = mesaDe(
      { items: [item('I1')], propuestas_de_nombre: [propuesta('O1', 'Fracciones nuevas', 'i2')] },
      { objetivos: [nombrado('O1', 'Fracciones', 'i1')] },
    );
    expect(grupoDe(abrir(mesa), 'O1')).toMatchObject({ nombre: 'Fracciones nuevas', icono: 'i2' });
  });

  it('@PANT-14.1 la propuesta de otro objetivo no cambia el nombre de este', () => {
    const mesa = mesaDe(
      { items: [item('I1')], propuestas_de_nombre: [propuesta('O2', 'Decimales nuevos', 'i2')] },
      { objetivos: [nombrado('O1', 'Fracciones', 'i1'), nombrado('O2', 'Decimales', 'i1')] },
    );
    expect(grupoDe(abrir(mesa), 'O1')).toMatchObject({ nombre: 'Fracciones', icono: 'i1' });
  });

  it('@PANT-14.1 un objetivo aprobado sin nombre ni icono usa el respaldo: su instrucción con «tema-general»', () => {
    const mesa = mesaDe({ items: [item('I1')] }, { objetivos: [objetivo('O1')] });
    expect(grupoDe(abrir(mesa), 'O1')).toMatchObject({ nombre: 'Instrucción de O1', icono: ICONO_DE_RESPALDO });
  });

  it('@PANT-14.1 el respaldo recorta la instrucción al máximo del nombre, con «…» que cuenta como un carácter', () => {
    const larga: ObjetivoContenido = {
      ...objetivo('O1'),
      instruccion: 'Calcular el área de un rectángulo con base y altura',
    };
    const grupo = grupoDe(abrir(mesaDe({ items: [item('I1')] }, { objetivos: [larga] })), 'O1');
    expect(grupo).toMatchObject({ nombre: 'Calcular el área de un…', icono: ICONO_DE_RESPALDO });
  });
});

describe('abrirRevision: nombre e icono del grupo de un objetivo solo en el borrador', () => {
  it('@PANT-14.1 un objetivo pendiente con nombre e icono los lleva en su grupo', () => {
    const mesa = mesaDe({ objetivos: [nombrado('O1', 'Fracciones', 'i1')] });
    expect(grupoDe(abrir(mesa), 'O1')).toMatchObject({ nombre: 'Fracciones', icono: 'i1' });
  });

  it('@PANT-14.1 un objetivo pendiente sin nombre ni icono usa el respaldo', () => {
    const mesa = mesaDe({ objetivos: [objetivo('O1')] });
    expect(grupoDe(abrir(mesa), 'O1')).toMatchObject({ nombre: 'Instrucción de O1', icono: ICONO_DE_RESPALDO });
  });

  it('@PANT-14.1 los ítems de un objetivo pendiente salen en el grupo de ese objetivo, con su nombre', () => {
    const mesa = mesaDe({ objetivos: [nombrado('O1', 'Fracciones', 'i1')], items: [item('I1')] });
    const grupo = grupoDe(abrir(mesa), 'O1');
    expect(grupo.piezas.map(({ id }) => id)).toStrictEqual(['O1', 'I1']);
    expect(grupo).toMatchObject({ nombre: 'Fracciones', icono: 'i1' });
  });
});

describe('abrirRevision: grupos sin nombre propio', () => {
  it('@PANT-14.1 el grupo sin objetivo (las tareas) no lleva ni nombre ni icono', () => {
    const mesa = mesaDe({ tareas: [tarea('T1')] });
    const grupo = abrir(mesa).grupos.find(({ objetivo: del }) => del === undefined);
    expect(grupo?.piezas).toHaveLength(1);
    expect(grupo).not.toHaveProperty('nombre');
    expect(grupo).not.toHaveProperty('icono');
  });

  it('@PANT-14.1 un objetivo que no está ni en el aprobado ni en el borrador usa el respaldo de su propio id', () => {
    const mesa = mesaDe({ items: [item('I1', undefined, 'O9')] });
    expect(grupoDe(abrir(mesa), 'O9')).toMatchObject({ nombre: 'O9', icono: ICONO_DE_RESPALDO });
  });

  it('@PANT-14.1 cada grupo lleva lo suyo cuando hay objetivos con nombre, sin él y tareas', () => {
    const mesa = mesaDe(
      { items: [item('I1'), item('I2', undefined, 'O2')], tareas: [tarea('T1')] },
      { objetivos: [nombrado('O1', 'Fracciones', 'i1'), objetivo('O2')] },
    );
    const grupos = abrir(mesa).grupos.map(({ objetivo: del, ...resto }) => [
      del,
      'nombre' in resto ? resto.nombre : null,
    ]);
    expect(grupos).toStrictEqual([
      ['O1', 'Fracciones'],
      ['O2', 'Instrucción de O2'],
      [undefined, null],
    ]);
  });
});
