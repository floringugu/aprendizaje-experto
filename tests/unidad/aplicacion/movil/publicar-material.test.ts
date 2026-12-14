import { describe, expect, it } from 'vitest';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import type { CambioEnLaNube, DocumentoDeLaNube, Nube } from '../../../../src/aplicacion/movil/nube.ts';
import { publicarElMaterial } from '../../../../src/aplicacion/movil/publicar-material.ts';
import { huellaDelMaterial, rutaDelMaterial, UID_DEL_DUENO } from '../../../../src/aplicacion/movil/rutas.ts';
import type { ContenidoDominio } from '../../../../src/aplicacion/comun/contenido.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { codificar, escribirMesa, objetivo, problema } from '../comun/revision-fabricas.ts';
import { ABIERTA, RESPUESTA_DE_LA_ABIERTA } from '../recu/preguntas-abiertas-ayudantes.ts';
import { mesaDe } from '../comun/revision-fabricas.ts';

// Publicar el material aprobado en la nube solo si cambió (MOVI-5.10).

/** Una nube en memoria con lo justo: lo que hay publicado y cada lote que se escribió. */
function nubeDePrueba(inicial: Record<string, Record<string, unknown>> = {}) {
  const documentos = new Map(Object.entries(inicial));
  const lotes: (readonly CambioEnLaNube[])[] = [];
  const nube: Nube = {
    conectada: () => true,
    leer: (ruta): Promise<DocumentoDeLaNube | undefined> => {
      const campos = documentos.get(ruta);
      return Promise.resolve(campos === undefined ? undefined : { ruta, campos });
    },
    listar: () => Promise.resolve([]),
    escribir: (cambios) => {
      lotes.push(cambios);
      cambios.forEach(({ ruta, campos }) => {
        if (campos !== undefined) {
          documentos.set(ruta, { ...campos });
        }
      });
      return Promise.resolve('confirmado');
    },
    reclamar: () => Promise.resolve(false),
    oir: () => () => undefined,
  };
  return { nube, documentos, lotes };
}

function entorno() {
  const { ficheros } = ficherosEnMemoria();
  const { nube, documentos, lotes } = nubeDePrueba();
  const contexto = { dependencias: dependenciasDePrueba(ficheros, () => ({})), nube };
  return { ficheros, contexto, documentos, lotes };
}

type Entorno = ReturnType<typeof entorno>;

/** Deja el dominio aprobado en los ficheros, apuntado en el índice, como lo dejaría la aplicación. */
function aprobar(ficheros: Entorno['ficheros'], dominio: string, ids: readonly string[]): ContenidoDominio {
  const aprobado = { objetivos: ids.map((id) => objetivo(id)) };
  escribirMesa(ficheros, mesaDe({}, aprobado), dominio);
  apuntarDominio(ficheros, dominio);
  return { ...mesaDe({}, aprobado).aprobado, dominio };
}

describe('publicarElMaterial @MOVI-5.10', () => {
  it('publica un dominio aprobado que no está en la nube, con su huella y su contenido', async () => {
    const { ficheros, contexto, documentos } = entorno();
    const aprobado = aprobar(ficheros, 'algebra', ['O1']);
    await publicarElMaterial(contexto);
    const publicado = documentos.get(rutaDelMaterial(UID_DEL_DUENO, 'algebra'));
    expect(publicado).toStrictEqual({ huella: huellaDelMaterial(aprobado), contenido: aprobado });
  });

  it('si la huella publicada es la misma, no escribe nada', async () => {
    const { ficheros, contexto, lotes } = entorno();
    aprobar(ficheros, 'algebra', ['O1']);
    await publicarElMaterial(contexto);
    await publicarElMaterial(contexto);
    expect(lotes).toHaveLength(1);
  });

  it('si el aprobado cambió, vuelve a publicarlo', async () => {
    const { ficheros, contexto, documentos, lotes } = entorno();
    aprobar(ficheros, 'algebra', ['O1']);
    await publicarElMaterial(contexto);
    const nuevo = aprobar(ficheros, 'algebra', ['O1', 'O2']);
    await publicarElMaterial(contexto);
    expect(lotes).toHaveLength(2);
    expect(documentos.get(rutaDelMaterial(UID_DEL_DUENO, 'algebra'))).toStrictEqual({
      huella: huellaDelMaterial(nuevo),
      contenido: nuevo,
    });
  });

  it('escribe un solo lote con los dominios que cambiaron y deja los que no', async () => {
    const { ficheros, contexto, lotes } = entorno();
    aprobar(ficheros, 'algebra', ['O1']);
    await publicarElMaterial(contexto);
    aprobar(ficheros, 'algebra', ['O1', 'O2']);
    aprobar(ficheros, 'historia', ['H1']);
    await publicarElMaterial(contexto);
    expect(lotes[1]?.map(({ ruta }) => ruta)).toStrictEqual([
      rutaDelMaterial(UID_DEL_DUENO, 'algebra'),
      rutaDelMaterial(UID_DEL_DUENO, 'historia'),
    ]);
  });

  it('publica el aprobado y nunca el borrador', async () => {
    const { ficheros, contexto, documentos } = entorno();
    escribirMesa(ficheros, mesaDe({ objetivos: [objetivo('BORRADOR')] }, { objetivos: [objetivo('O1')] }), 'algebra');
    apuntarDominio(ficheros, 'algebra');
    await publicarElMaterial(contexto);
    const texto = JSON.stringify(documentos.get(rutaDelMaterial(UID_DEL_DUENO, 'algebra')));
    expect(texto).toContain('O1');
    expect(texto).not.toContain('BORRADOR');
  });

  it('un dominio del índice sin fichero aprobado no se publica', async () => {
    const { ficheros, contexto, lotes } = entorno();
    apuntarDominio(ficheros, 'algebra');
    ficheros.escribir('contenido/borradores/algebra.json', codificar({ dominio: 'algebra' }));
    await publicarElMaterial(contexto);
    expect(lotes).toStrictEqual([]);
  });

  it('un aprobado que no se puede leer no se publica, y no impide publicar los demás', async () => {
    const { ficheros, contexto, documentos } = entorno();
    apuntarDominio(ficheros, 'roto');
    ficheros.escribir('contenido/roto.json', new TextEncoder().encode('esto no es JSON'));
    aprobar(ficheros, 'algebra', ['O1']);
    await publicarElMaterial(contexto);
    expect([...documentos.keys()]).toStrictEqual([rutaDelMaterial(UID_DEL_DUENO, 'algebra')]);
  });

  it('sin dominios en el índice no escribe nada', async () => {
    const { contexto, lotes } = entorno();
    await publicarElMaterial(contexto);
    expect(lotes).toStrictEqual([]);
  });

  it('publica un objeto plano: sin `undefined`, que Firestore no admite', async () => {
    const { ficheros, contexto, documentos } = entorno();
    aprobar(ficheros, 'algebra', ['O1']);
    await publicarElMaterial(contexto);
    const publicado = documentos.get(rutaDelMaterial(UID_DEL_DUENO, 'algebra'));
    expect(JSON.parse(JSON.stringify(publicado))).toStrictEqual(publicado);
  });

  it('una pregunta abierta se publica con su rúbrica y su referencia, sin los ejemplos, y lo demás igual', async () => {
    const { ficheros, contexto, documentos } = entorno();
    apuntarDominio(ficheros, 'algebra');
    const cerrado = problema('X1');
    const contenido = {
      dominio: 'algebra',
      objetivos: [objetivo('O1')],
      categorias: [],
      items: [{ ...problema(ABIERTA), respuesta: RESPUESTA_DE_LA_ABIERTA }, cerrado],
      tareas: [],
    };
    ficheros.escribir('contenido/algebra.json', codificar(contenido));
    await publicarElMaterial(contexto);
    const publicado = documentos.get(rutaDelMaterial(UID_DEL_DUENO, 'algebra'));
    const { rubrica, referencia } = RESPUESTA_DE_LA_ABIERTA;
    const esperado = { ...contenido, items: [{ ...problema(ABIERTA), respuesta: { rubrica, referencia } }, cerrado] };
    expect(publicado).toStrictEqual({
      huella: huellaDelMaterial(esperado as unknown as ContenidoDominio),
      contenido: esperado,
    });
    expect(JSON.stringify(publicado)).not.toContain('Ejemplo de nivel');
    // El nivel que basta de cada criterio y la referencia llegan al móvil (RECU-7).
    expect(JSON.stringify(publicado)).toContain('nivel_que_basta');
    expect(JSON.stringify(publicado)).toContain(RESPUESTA_DE_LA_ABIERTA.referencia);
  });
});
