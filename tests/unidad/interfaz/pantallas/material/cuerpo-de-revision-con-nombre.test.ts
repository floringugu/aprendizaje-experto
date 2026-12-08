import { describe, expect, it } from 'vitest';
import { cuerpoDeRevision } from '../../../../../src/interfaz/pantallas/material/cuerpo-de-revision.ts';
import type {
  GrupoDeRevision,
  VistaDeRevision,
} from '../../../../../src/interfaz/pantallas/material/vista-revision.ts';
import { itemDe } from './piezas-de-revision.ts';

// El título del grupo de un objetivo en la Revisión del material: su nombre con su icono, nunca su id (@PANT-14.1).
// El id sigue en los atributos (`id`, `aria-labelledby`, formularios), pero no sale como texto del título.

const ID = 'OBJ-7';

/** Un grupo con el `nombre` y el `icono` que da la aplicación; sin ellos, el grupo de las tareas. */
const grupoConNombre = { objetivo: ID, nombre: 'Sumar <fracciones> & "más"', icono: 'limites', piezas: [itemDe('I1')] };
const tareas: GrupoDeRevision = { piezas: [itemDe('T1')] };

const vistaDe = (grupos: readonly GrupoDeRevision[]): VistaDeRevision => ({
  dominio: 'dom',
  filtro: 'pendientes',
  grupos,
  avisos: [],
});

/** Lo que hay en la sección del objetivo `ID` antes de su primera pieza: el título del grupo. */
function tituloDelGrupo(cuerpo: string): string {
  const titulo = new RegExp(`<section[^>]*objetivo-${ID}[^>]*>([\\s\\S]*?)(?:<article|</section>)`).exec(cuerpo)?.[1];
  if (titulo === undefined) throw new Error('No sale la sección del objetivo');
  return titulo;
}

/** El texto visible de un trozo de HTML: sin los `<svg>` ni las etiquetas con sus atributos. */
const textoVisible = (html: string): string =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .replace(/<[^>]*>/g, '')
    .trim();

describe('cuerpoDeRevision: el título del grupo de un objetivo', () => {
  it('@PANT-14.1 lleva el nombre del objetivo, escapado', () => {
    const titulo = tituloDelGrupo(cuerpoDeRevision(vistaDe([grupoConNombre])));
    expect(titulo).toContain('Sumar &lt;fracciones&gt; &amp; &quot;más&quot;');
    expect(titulo).not.toContain('<fracciones>');
  });

  it('@PANT-14.1 lleva el icono del objetivo como un <svg> con su data-icono', () => {
    const titulo = tituloDelGrupo(cuerpoDeRevision(vistaDe([grupoConNombre])));
    expect(titulo).toContain('<svg');
    expect(titulo).toContain('data-icono="limites"');
  });

  it('@PANT-14.1 el id del objetivo no sale como texto del título', () => {
    const titulo = tituloDelGrupo(cuerpoDeRevision(vistaDe([grupoConNombre])));
    expect(textoVisible(titulo)).toContain('Sumar &lt;fracciones&gt;');
    expect(textoVisible(titulo)).not.toContain(ID);
  });

  it('@PANT-14.1 el icono que lleva el grupo es el suyo, no uno fijo', () => {
    const otro = { ...grupoConNombre, icono: 'derivadas' };
    const titulo = tituloDelGrupo(cuerpoDeRevision(vistaDe([otro])));
    expect(titulo).toContain('data-icono="derivadas"');
    expect(titulo).not.toContain('data-icono="limites"');
  });

  it('@PANT-14.1 el grupo sin objetivo sigue titulándose «Tareas», sin icono', () => {
    const cuerpo = cuerpoDeRevision(vistaDe([grupoConNombre, tareas]));
    expect(cuerpo).toContain('<h2 id="tareas">Tareas</h2>');
    const desdeTareas = cuerpo.slice(cuerpo.indexOf('aria-labelledby="tareas"'));
    expect(desdeTareas.slice(0, desdeTareas.indexOf('<article'))).not.toContain('<svg');
  });

  it('@PANT-14.1 un objetivo con aviso y sin piezas se titula con su nombre y su icono de `nombresDeAvisos`', () => {
    const vista = {
      ...vistaDe([]),
      avisos: [{ tipo: 'categoria_sin_reservado', objetivo: ID, categoria: 'C1' }] as const,
      nombresDeAvisos: { [ID]: { nombre: 'Fracciones', icono: 'limites' } },
    };
    const titulo = tituloDelGrupo(cuerpoDeRevision(vista));
    expect(textoVisible(titulo)).toContain('Fracciones');
    expect(textoVisible(titulo)).not.toContain(ID);
    expect(titulo).toContain('data-icono="limites"');
  });
});
