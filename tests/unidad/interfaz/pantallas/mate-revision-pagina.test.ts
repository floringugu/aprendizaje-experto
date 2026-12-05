import { describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar, rechazarElCampo } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { FuenteAbierta } from '../../../../src/aplicacion/mate/revision-del-material.ts';
import type { Revision } from '../../../../src/aplicacion/mate/revision.ts';
import type { FichaDePieza } from '../../../../src/aplicacion/pant/fichas-del-borrador.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-revision.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { BorradorDominio } from '../../../../src/aplicacion/mate/mesa.ts';
import { dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { escribirMesa, FUENTE_BUENA, item, mesaDe, objetivo } from '../../aplicacion/comun/revision-fabricas.ts';
import { conCasos, emparejarOtroMovil, PARAMETROS_DE_PRUEBA, peticionEmparejada } from './peticion-de-prueba.ts';

// `GET /material/revision` y el recurso del diagrama (@MATE-4.1, @MATE-4.2, @MATE-4.3, PANT `pant-pantallas-material`):
// cómo reúne la vista con los casos de uso de MATE y de PANT.

/** Una aplicación de verdad con este borrador en `dominio` (y O1 aprobado, del que cuelgan sus ítems) y un móvil emparejado. */
function peticionConBorrador(dominio: string, borrador: Partial<BorradorDominio>): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe(borrador, { objetivos: [objetivo('O1')] }), dominio);
  // `abrirRevision` lee el mínimo de problemas reservados, que `PARAMETROS_DE_PRUEBA` no trae.
  const parametros = { ...PARAMETROS_DE_PRUEBA, minimo_problemas_reservados: { valor: 1 } };
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => parametros));
  const dispositivo = emparejarOtroMovil(aplicacion);
  return { aplicacion, dispositivo, parametros: new URLSearchParams() };
}

/** `GET /material/revision?<consulta>`; devuelve el resultado entero para ver también los rechazos. */
const pedir = (peticion: PeticionDePantalla, consulta: string): ReturnType<typeof pantalla.pagina> =>
  pantalla.pagina({ ...peticion, parametros: new URLSearchParams(consulta) });

/** El cuerpo de la página; falla si la pantalla la rechaza. */
function cuerpoDe(peticion: PeticionDePantalla, consulta: string): string {
  const pagina = pedir(peticion, consulta);
  if (!pagina.ok) {
    throw new Error(pagina.motivo);
  }
  return pagina.valor.cuerpo;
}

/** Una ficha de ítem; con `tieneFuente` si se pide. */
function ficha(id: string, tieneFuente = false): FichaDePieza {
  return { id, tipo: 'item', texto: `Texto ${id}`, respuesta: 'a', feedback: 'f', tieneDiagrama: false, tieneFuente };
}

/** Una revisión de un grupo (con `objetivo` si se da) con estas piezas, sin marcas ni reservados. */
function revisionDe(ids: readonly string[], objetivo?: string): Resultado<Revision> {
  const piezas = ids.map((id) => ({ id, tipo: 'item' as const, marcas: [], reservado: false }));
  return aceptar({ grupos: [{ ...(objetivo === undefined ? {} : { objetivo }), piezas }], avisos: [] });
}

describe('GET /material/revision: con un borrador real', () => {
  const BORRADOR = { items: [item('I7', FUENTE_BUENA), item('I8')] };

  // @MATE-4.1
  it('es la página «Revisión del material» con la pestaña Material y las piezas bajo su objetivo', () => {
    const peticion = peticionConBorrador('pagina-real', BORRADOR);
    const pagina = pedir(peticion, 'dominio=pagina-real');
    expect(pagina).toMatchObject({ ok: true, valor: { titulo: 'Revisión del material', pestana: 'material' } });
    const cuerpo = pagina.ok ? pagina.valor.cuerpo : '';
    expect(cuerpo).toContain('<h2 id="objetivo-O1">Objetivo O1</h2>');
    expect(cuerpo).toContain('<h3 id="pieza-I7">Ítem I7</h3>');
    expect(cuerpo).toContain('<h3 id="pieza-I8">Ítem I8</h3>');
    expect(cuerpo).toContain('Hay 0 problemas reservados en categorías con grupo; hace falta 1.');
  });

  // @MATE-4.2
  it('con el filtro «sin_fuente» solo salen las piezas sin fuente y su casilla va marcada', () => {
    const cuerpo = cuerpoDe(peticionConBorrador('pagina-sin', BORRADOR), 'dominio=pagina-sin&filtro=sin_fuente');
    expect(cuerpo).toContain('id="pieza-I8"');
    expect(cuerpo).not.toContain('id="pieza-I7"');
    expect(cuerpo).toContain('value="sin_fuente" checked>');
  });

  // @MATE-4.2
  it('con el filtro «cita_no_encontrada» solo salen las piezas con la cita sin encontrar', () => {
    const cuerpo = cuerpoDe(
      peticionConBorrador('pagina-cita', BORRADOR),
      'dominio=pagina-cita&filtro=cita_no_encontrada',
    );
    expect(cuerpo).toContain('id="pieza-I7"');
    expect(cuerpo).not.toContain('id="pieza-I8"');
    expect(cuerpo).toContain('value="cita_no_encontrada" checked>');
  });

  it('sin piezas pendientes dice que no hay nada que mostrar', () => {
    expect(cuerpoDe(peticionConBorrador('pagina-vacia', {}), 'dominio=pagina-vacia')).toContain(
      'No hay piezas que mostrar.',
    );
  });
});

describe('GET /material/revision: el filtro', () => {
  /** Qué filtro recibió `abrirRevision` con esta consulta. */
  function filtroRecibido(consulta: string): unknown {
    const abrirRevision = vi.fn<Aplicacion['abrirRevision']>(() => revisionDe([]));
    pedir(conCasos(peticionEmparejada(), { abrirRevision, fichasDelBorrador: () => aceptar([]) }), consulta);
    return abrirRevision.mock.calls[0]?.[0];
  }

  // @MATE-4.2
  it.each(['pendientes', 'sin_fuente', 'cita_no_encontrada', 'un_solo_paso'])(
    'el filtro «%s» llega tal cual a abrirRevision',
    (filtro) => {
      expect(filtroRecibido(`dominio=dom&filtro=${filtro}`)).toStrictEqual({ dominio: 'dom', filtro });
    },
  );

  it.each(['', '&filtro=', '&filtro=otro', '&filtro=SIN_FUENTE', '&filtro=constructor'])(
    'sin filtro o con uno desconocido («%s») es pendientes',
    (resto) => {
      expect(filtroRecibido(`dominio=dom${resto}`)).toStrictEqual({ dominio: 'dom', filtro: 'pendientes' });
    },
  );
});

describe('GET /material/revision: los rechazos', () => {
  it('sin dominio la página es el rechazo de la aplicación, con el campo dominio', () => {
    const pagina = pedir(peticionEmparejada(), '');
    expect(pagina).toMatchObject({ ok: false, campo: 'dominio' });
  });

  it('con un dominio que no vale rechaza sin leer nada', () => {
    const pagina = pedir(peticionEmparejada(), 'dominio=../secreto');
    expect(pagina).toMatchObject({ ok: false, campo: 'dominio' });
  });

  it('si abrirRevision rechaza, devuelve ese rechazo tal cual y no pide las fichas', () => {
    const fichasDelBorrador = vi.fn(() => aceptar([]));
    const rechazo = rechazarElCampo('dominio', 'Dominio raro');
    const peticion = conCasos(peticionEmparejada(), { abrirRevision: () => rechazo, fichasDelBorrador });
    expect(pedir(peticion, 'dominio=dom')).toStrictEqual(rechazo);
    expect(fichasDelBorrador).not.toHaveBeenCalled();
  });

  it('si fichasDelBorrador rechaza, devuelve ese rechazo tal cual', () => {
    const rechazo = rechazar('Ids repetidos');
    const peticion = conCasos(peticionEmparejada(), {
      abrirRevision: () => revisionDe(['I1']),
      fichasDelBorrador: () => rechazo,
    });
    expect(pedir(peticion, 'dominio=dom')).toStrictEqual(rechazo);
  });
});

describe('GET /material/revision: unir la ficha con la pieza', () => {
  // @MATE-4.1
  it('una pieza sin ficha no se pinta y una ficha sin pieza tampoco', () => {
    const peticion = conCasos(peticionEmparejada(), {
      abrirRevision: () => revisionDe(['I1', 'I2'], 'O1'),
      fichasDelBorrador: () => aceptar([ficha('I1'), ficha('I3')]),
    });
    const cuerpo = cuerpoDe(peticion, 'dominio=dom');
    expect(cuerpo).toContain('id="pieza-I1"');
    expect(cuerpo).not.toContain('pieza-I2');
    expect(cuerpo).not.toContain('pieza-I3');
  });

  // @MATE-4.1
  it('un grupo sin objetivo es la sección «Tareas»', () => {
    const peticion = conCasos(peticionEmparejada(), {
      abrirRevision: () => revisionDe(['T1']),
      fichasDelBorrador: () => aceptar([ficha('T1')]),
    });
    expect(cuerpoDe(peticion, 'dominio=dom')).toContain('<h2 id="tareas">Tareas</h2>');
  });

  it('pide las fichas del dominio de la consulta', () => {
    const fichasDelBorrador = vi.fn(() => aceptar([]));
    pedir(conCasos(peticionEmparejada(), { abrirRevision: () => revisionDe([]), fichasDelBorrador }), 'dominio=otro');
    expect(fichasDelBorrador).toHaveBeenCalledExactlyOnceWith({ dominio: 'otro' });
  });
});

describe('GET /material/revision: la fuente', () => {
  const ABIERTA: FuenteAbierta = {
    documento: 'apuntes.pdf',
    lugar: 'página 12',
    fragmento: 'La R1',
    texto: 'Antes. La R1. Después.',
  };

  /** Una petición con las piezas I1 (con fuente) e I2 (sin ella) y este `verFuente`. */
  function conFuente(verFuente: Mock<Aplicacion['verFuente']>): PeticionDePantalla {
    return conCasos(peticionEmparejada(), {
      abrirRevision: () => revisionDe(['I1', 'I2'], 'O1'),
      fichasDelBorrador: () => aceptar([ficha('I1', true), ficha('I2')]),
      verFuente,
    });
  }

  // @MATE-4.3
  it('la hoja de una pieza con fuente lleva la cita abierta, y solo se pide la de las piezas con fuente', () => {
    const verFuente = vi.fn<Aplicacion['verFuente']>(() => aceptar(ABIERTA));
    const cuerpo = cuerpoDe(conFuente(verFuente), 'dominio=dom');
    expect(verFuente).toHaveBeenCalledExactlyOnceWith({ dominio: 'dom', pieza: 'I1' });
    expect(cuerpo).toContain('<dialog class="hoja" id="fuente-I1"');
    expect(cuerpo).toContain('«apuntes.pdf», página 12');
    expect(cuerpo).toContain('<mark>La R1</mark>');
    expect(cuerpo).not.toContain('fuente-I2');
  });

  // @MATE-4.3
  it('si verFuente rechaza, la hoja lleva el motivo', () => {
    const cuerpo = cuerpoDe(
      conFuente(vi.fn<Aplicacion['verFuente']>(() => rechazar('La cita no está.'))),
      'dominio=dom',
    );
    expect(cuerpo).toContain('<h2 id="titulo-fuente-I1">Fuente de I1</h2><p>La cita no está.</p>');
    expect(cuerpo).not.toContain('<blockquote');
  });

  // @MATE-4.3
  it('con un borrador real y sin el material, la hoja dice por qué no hay fuente que enseñar', () => {
    const peticion = peticionConBorrador('pagina-fuente', { items: [item('I7', FUENTE_BUENA)] });
    expect(cuerpoDe(peticion, 'dominio=pagina-fuente')).toContain('<p>La cita de «I7» no se encuentra en el material');
  });
});

describe('GET /material/diagrama', () => {
  const recurso = pantalla.recursos?.['/material/diagrama'];

  /** El recurso con este `diagramaDeLaPieza`, pedido con esta consulta. */
  function pedirDiagrama(diagramaDeLaPieza: Mock<Aplicacion['diagramaDeLaPieza']>, consulta: string) {
    if (recurso === undefined) {
      throw new Error('La pantalla no tiene el recurso del diagrama');
    }
    const parametros = new URLSearchParams(consulta);
    return recurso({ ...conCasos(peticionEmparejada(), { diagramaDeLaPieza }), parametros });
  }

  it('da el SVG de la pieza como image/svg+xml, pedido con el dominio y la pieza de la consulta', () => {
    const diagramaDeLaPieza = vi.fn<Aplicacion['diagramaDeLaPieza']>(() => aceptar('<svg></svg>'));
    expect(pedirDiagrama(diagramaDeLaPieza, 'dominio=dom&pieza=O1')).toStrictEqual(
      aceptar({ tipo: 'image/svg+xml', cuerpo: '<svg></svg>' }),
    );
    expect(diagramaDeLaPieza).toHaveBeenCalledExactlyOnceWith({ dominio: 'dom', pieza: 'O1' });
  });

  it('si la aplicación rechaza, rechaza con lo mismo', () => {
    const rechazo = rechazar('Esa pieza no tiene diagrama.');
    expect(
      pedirDiagrama(
        vi.fn<Aplicacion['diagramaDeLaPieza']>(() => rechazo),
        'dominio=dom&pieza=I1',
      ),
    ).toStrictEqual(rechazo);
  });

  it('sin dominio ni pieza los pide vacíos, para que la aplicación los rechace', () => {
    const diagramaDeLaPieza = vi.fn<Aplicacion['diagramaDeLaPieza']>(() => rechazar('no'));
    pedirDiagrama(diagramaDeLaPieza, '');
    expect(diagramaDeLaPieza).toHaveBeenCalledExactlyOnceWith({ dominio: '', pieza: '' });
  });

  it('con un borrador real, un objetivo con diagrama da su SVG', () => {
    if (recurso === undefined) {
      throw new Error('La pantalla no tiene el recurso del diagrama');
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';
    const peticion = peticionConBorrador('pagina-svg', { objetivos: [{ ...objetivo('O2'), diagrama: svg }] });
    const parametros = new URLSearchParams('dominio=pagina-svg&pieza=O2');
    expect(recurso({ ...peticion, parametros })).toStrictEqual(aceptar({ tipo: 'image/svg+xml', cuerpo: svg }));
  });
});
