import { describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { FichaDePieza } from '../../../../src/aplicacion/pant/fichas-del-borrador.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-revision.ts';
import { textoDeLaAccion } from '../../../../src/interfaz/pantallas/material/avisos-de-revision.ts';
import {
  RUTA_DE_APROBAR,
  RUTA_DE_DESCARTAR,
  RUTA_DE_DESHACER,
} from '../../../../src/interfaz/pantallas/material/vista-revision.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../../aplicacion/comun/revision-fabricas.ts';
import {
  conCasos,
  conFormulario,
  cuerpoDelDominio,
  emparejarOtroMovil,
  enviarAccion,
  PARAMETROS_DE_PRUEBA,
  peticionEmparejada,
} from './peticion-de-prueba.ts';

// Las acciones de la Revisión: aprobar, descartar y deshacer (@MATE-4.4, @MATE-4.5, @MATE-4.9, PANT
// `pant-pantallas-material`). Qué piden a la aplicación, qué aviso guardan para el `GET` siguiente y adónde redirigen.
// La memoria de los avisos es del módulo y va por dominio: cada prueba usa el suyo.

/** Corre la acción de la ruta con los campos del formulario y devuelve adónde redirige. */
const enviar = (ruta: string, peticion: PeticionDePantalla, campos: Record<string, string>): Promise<string> =>
  enviarAccion(pantalla, ruta, conFormulario(peticion, campos));

/** El cuerpo de `GET /material/revision?dominio=<dominio>`. */
const cuerpoDe = (peticion: PeticionDePantalla, dominio: string): string =>
  cuerpoDelDominio(pantalla, peticion, dominio);

/** Una ficha de ítem, o del tipo que se pida. */
function ficha(id: string, tipo: 'item' | 'categoria' | 'tarea' = 'item'): FichaDePieza {
  const base = { id, tieneDiagrama: false, tieneFuente: false };
  if (tipo === 'item') {
    return { ...base, tipo, texto: `Texto ${id}`, respuesta: 'a', feedback: 'f' };
  }
  return { ...base, tipo, texto: `Texto ${id}` };
}

/** Los casos que usan las acciones, con una revisión vacía y los espías que cada prueba cambia. */
interface Espias {
  readonly aprobarPieza: Mock<Aplicacion['aprobarPieza']>;
  readonly descartarPieza: Mock<Aplicacion['descartarPieza']>;
  readonly deshacer: Mock<Aplicacion['deshacer']>;
  readonly fichasDelBorrador: Mock<Aplicacion['fichasDelBorrador']>;
}

function espias(fichas = [ficha('I7')]): Espias {
  return {
    aprobarPieza: vi.fn<Aplicacion['aprobarPieza']>(() => aceptar(null)),
    descartarPieza: vi.fn<Aplicacion['descartarPieza']>(() => aceptar(null)),
    deshacer: vi.fn<Aplicacion['deshacer']>(() => aceptar(null)),
    fichasDelBorrador: vi.fn<Aplicacion['fichasDelBorrador']>(() => aceptar(fichas)),
  };
}

/** Una petición con esos espías y una revisión vacía, para ver solo el aviso de la acción. */
function conEspias(casos: Espias): PeticionDePantalla {
  const abrirRevision = (): ReturnType<Aplicacion['abrirRevision']> => aceptar({ grupos: [], avisos: [] });
  return conCasos(peticionEmparejada(), { ...casos, abrirRevision });
}

describe('textoDeLaAccion', () => {
  // @MATE-4.9
  it.each([
    ['aprobar', ficha('I7'), 'Ítem I7 aprobado.'],
    ['descartar', ficha('I8'), 'Ítem I8 descartado.'],
    ['aprobar', ficha('C1', 'categoria'), 'Categoría C1 aprobada.'],
    ['descartar', ficha('T3', 'tarea'), 'Tarea T3 descartada.'],
    ['corregir', ficha('I7'), 'Ítem I7 corregido; sigue pendiente de aprobar.'],
    ['corregir', ficha('C1', 'categoria'), 'Categoría C1 corregida; sigue pendiente de aprobar.'],
  ] as const)('%s %j dice «%s»', (tipo, laFicha, texto) => {
    expect(textoDeLaAccion(tipo, laFicha)).toBe(texto);
  });

  it('un objetivo y un ejemplo van en masculino', () => {
    const base = { tieneDiagrama: false, tieneFuente: false };
    expect(textoDeLaAccion('aprobar', { ...base, id: 'O2', tipo: 'objetivo', texto: 't' })).toBe(
      'Objetivo O2 aprobado.',
    );
    expect(textoDeLaAccion('descartar', { ...base, id: 'E1', tipo: 'ejemplo', pasos: ['p'] })).toBe(
      'Ejemplo E1 descartado.',
    );
  });
});

describe('las acciones con un borrador real', () => {
  /** Una aplicación de verdad con los ítems I7 (sin fuente) e I8 pendientes en `dominio`. */
  function peticionConBorrador(dominio: string): PeticionDePantalla {
    const { ficheros } = ficherosEnMemoria();
    const mesa = mesaDe({ items: [item('I7'), item('I8')] }, { objetivos: [objetivo('O1')] });
    escribirMesa(ficheros, mesa, dominio);
    const aplicacion = crearAplicacion(
      dependenciasDePrueba(ficheros, () => ({ ...PARAMETROS_DE_PRUEBA, minimo_problemas_reservados: { valor: 1 } })),
    );
    return { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams() };
  }

  // @MATE-4.4 @MATE-4.9
  it('aprobar quita la pieza de la página y da el aviso con «Deshacer»; deshacer la devuelve y quita el aviso', async () => {
    const dominio = 'acc-real';
    const peticion = peticionConBorrador(dominio);
    expect(cuerpoDe(peticion, dominio)).toContain('id="pieza-I7"');

    const destino = await enviar(RUTA_DE_APROBAR, peticion, { dominio, pieza: 'I7' });
    expect(destino).toBe('/material/revision?dominio=acc-real');
    const tras = cuerpoDe(peticion, dominio);
    expect(tras).not.toContain('id="pieza-I7"');
    expect(tras).toContain('id="pieza-I8"');
    expect(tras).toContain('<span>Ítem I7 aprobado.</span><form method="post" action="/material/revision/deshacer">');
    expect(tras).toContain('<button class="boton" type="submit">Deshacer</button>');

    await enviar(RUTA_DE_DESHACER, peticion, { dominio });
    const vuelta = cuerpoDe(peticion, dominio);
    expect(vuelta).toContain('id="pieza-I7"');
    expect(vuelta).not.toContain('role="status"');
  });

  // @MATE-4.5 @MATE-4.9
  it('descartar quita la pieza y dice «descartado»; deshacer la devuelve', async () => {
    const dominio = 'acc-descartar';
    const peticion = peticionConBorrador(dominio);
    await enviar(RUTA_DE_DESCARTAR, peticion, { dominio, pieza: 'I8' });
    const tras = cuerpoDe(peticion, dominio);
    expect(tras).not.toContain('id="pieza-I8"');
    expect(tras).toContain('Ítem I8 descartado.');
    await enviar(RUTA_DE_DESHACER, peticion, { dominio });
    expect(cuerpoDe(peticion, dominio)).toContain('id="pieza-I8"');
  });

  it('aprobar una pieza que no existe da el motivo de la aplicación, sin «Deshacer»', async () => {
    const dominio = 'acc-noexiste';
    const peticion = peticionConBorrador(dominio);
    await enviar(RUTA_DE_APROBAR, peticion, { dominio, pieza: 'NO-EXISTE' });
    const cuerpo = cuerpoDe(peticion, dominio);
    expect(cuerpo).toContain('<div class="aviso" role="status"><span>');
    expect(cuerpo).not.toContain('Deshacer');
    expect(cuerpo).toContain('id="pieza-I7"');
  });
});

describe('las acciones: adónde redirigen', () => {
  it.each([RUTA_DE_APROBAR, RUTA_DE_DESCARTAR, RUTA_DE_DESHACER])(
    '%s vuelve a la Revisión del dominio',
    async (ruta) => {
      const peticion = conEspias(espias());
      expect(await enviar(ruta, peticion, { dominio: 'redir-a', pieza: 'I7' })).toBe(
        '/material/revision?dominio=redir-a',
      );
    },
  );

  it.each(['sin_fuente', 'cita_no_encontrada', 'un_solo_paso'])(
    'con el filtro «%s» lo lleva en la dirección',
    async (filtro) => {
      const destino = await enviar(RUTA_DE_APROBAR, conEspias(espias()), { dominio: 'redir-b', pieza: 'I7', filtro });
      expect(destino).toBe(`/material/revision?dominio=redir-b&filtro=${filtro}`);
    },
  );

  it.each(['pendientes', '', 'otro'])('con el filtro «%s» no lo lleva', async (filtro) => {
    const destino = await enviar(RUTA_DE_DESCARTAR, conEspias(espias()), { dominio: 'redir-c', pieza: 'I7', filtro });
    expect(destino).toBe('/material/revision?dominio=redir-c');
  });
});

describe('las acciones: un dominio que no vale', () => {
  it.each([RUTA_DE_APROBAR, RUTA_DE_DESCARTAR, RUTA_DE_DESHACER])(
    '%s redirige a /material sin llamar a la aplicación',
    async (ruta) => {
      const casos = espias();
      for (const dominio of ['', '../x', 'Mayús', 'a b']) {
        expect(await enviar(ruta, conEspias(casos), { dominio, pieza: 'I7' })).toBe('/material');
      }
      expect(casos.aprobarPieza).not.toHaveBeenCalled();
      expect(casos.descartarPieza).not.toHaveBeenCalled();
      expect(casos.deshacer).not.toHaveBeenCalled();
      expect(casos.fichasDelBorrador).not.toHaveBeenCalled();
    },
  );

  it('sin el campo dominio también redirige a /material', async () => {
    expect(await enviar(RUTA_DE_APROBAR, conEspias(espias()), { pieza: 'I7' })).toBe('/material');
  });
});

describe('las acciones: lo que piden a la aplicación', () => {
  // @MATE-4.4 @MATE-4.5
  it('aprobar y descartar piden su caso con el dominio y la pieza, cada uno el suyo', async () => {
    const casos = espias();
    await enviar(RUTA_DE_APROBAR, conEspias(casos), { dominio: 'pide-a', pieza: 'I7' });
    expect(casos.aprobarPieza).toHaveBeenCalledExactlyOnceWith({ dominio: 'pide-a', pieza: 'I7' });
    expect(casos.descartarPieza).not.toHaveBeenCalled();
    await enviar(RUTA_DE_DESCARTAR, conEspias(casos), { dominio: 'pide-a', pieza: 'I7' });
    expect(casos.descartarPieza).toHaveBeenCalledExactlyOnceWith({ dominio: 'pide-a', pieza: 'I7' });
    expect(casos.aprobarPieza).toHaveBeenCalledTimes(1);
  });

  it('sin pieza la pide vacía, para que la aplicación la rechace', async () => {
    const casos = espias();
    await enviar(RUTA_DE_APROBAR, conEspias(casos), { dominio: 'pide-b' });
    expect(casos.aprobarPieza).toHaveBeenCalledExactlyOnceWith({ dominio: 'pide-b', pieza: '' });
  });

  it('toma la ficha antes de actuar, porque después la pieza ya no está en el borrador', async () => {
    const orden: string[] = [];
    const casos = espias();
    casos.fichasDelBorrador.mockImplementation(() => (orden.push('fichas'), aceptar([ficha('I7')])));
    casos.aprobarPieza.mockImplementation(() => (orden.push('aprobar'), aceptar(null)));
    await enviar(RUTA_DE_APROBAR, conEspias(casos), { dominio: 'pide-c', pieza: 'I7' });
    expect(orden).toStrictEqual(['fichas', 'aprobar']);
  });

  it('deshacer pide el caso con solo el dominio', async () => {
    const casos = espias();
    await enviar(RUTA_DE_DESHACER, conEspias(casos), { dominio: 'pide-d', pieza: 'I7' });
    expect(casos.deshacer).toHaveBeenCalledExactlyOnceWith({ dominio: 'pide-d' });
  });
});

describe('los avisos de la última acción, por dominio', () => {
  /** El aviso (su texto y si lleva «Deshacer») que enseña la página del dominio, o `undefined` si no hay. */
  function avisoDe(peticion: PeticionDePantalla, dominio: string): { texto: string; deshacer: boolean } | undefined {
    const cuerpo = cuerpoDe(peticion, dominio);
    const texto = /<div class="aviso" role="status"><span>([^<]*)<\/span>/.exec(cuerpo)?.[1];
    return texto === undefined ? undefined : { texto, deshacer: cuerpo.includes('>Deshacer</button>') };
  }

  // @MATE-4.9
  it('el aviso persiste al leer la página dos veces', async () => {
    const peticion = conEspias(espias());
    await enviar(RUTA_DE_APROBAR, peticion, { dominio: 'aviso-a', pieza: 'I7' });
    const esperado = { texto: 'Ítem I7 aprobado.', deshacer: true };
    expect(avisoDe(peticion, 'aviso-a')).toStrictEqual(esperado);
    expect(avisoDe(peticion, 'aviso-a')).toStrictEqual(esperado);
  });

  it('no se mezcla entre dominios: cada uno enseña el suyo y el que no ha hecho nada, ninguno', async () => {
    const peticion = conEspias(espias([ficha('I7'), ficha('T3', 'tarea')]));
    await enviar(RUTA_DE_APROBAR, peticion, { dominio: 'aviso-b1', pieza: 'I7' });
    await enviar(RUTA_DE_DESCARTAR, peticion, { dominio: 'aviso-b2', pieza: 'T3' });
    expect(avisoDe(peticion, 'aviso-b1')?.texto).toBe('Ítem I7 aprobado.');
    expect(avisoDe(peticion, 'aviso-b2')?.texto).toBe('Tarea T3 descartada.');
    expect(avisoDe(peticion, 'aviso-b3')).toBeUndefined();
  });

  it('una acción nueva sustituye al aviso anterior del dominio', async () => {
    const peticion = conEspias(espias([ficha('I7'), ficha('C1', 'categoria')]));
    await enviar(RUTA_DE_APROBAR, peticion, { dominio: 'aviso-c', pieza: 'I7' });
    await enviar(RUTA_DE_DESCARTAR, peticion, { dominio: 'aviso-c', pieza: 'C1' });
    expect(avisoDe(peticion, 'aviso-c')).toStrictEqual({ texto: 'Categoría C1 descartada.', deshacer: true });
  });

  // @MATE-4.9
  it('si la aplicación rechaza aprobar, el aviso es el motivo, escapado y sin «Deshacer»', async () => {
    const casos = espias();
    casos.aprobarPieza.mockImplementation(() => rechazar('La cita de <I7> no está.'));
    const peticion = conEspias(casos);
    await enviar(RUTA_DE_APROBAR, peticion, { dominio: 'aviso-d', pieza: 'I7' });
    expect(avisoDe(peticion, 'aviso-d')).toStrictEqual({ texto: 'La cita de &lt;I7&gt; no está.', deshacer: false });
  });

  it('si la aplicación rechaza descartar, el aviso también es el motivo, sin «Deshacer»', async () => {
    const casos = espias();
    casos.descartarPieza.mockImplementation(() => rechazar('No se puede descartar.'));
    const peticion = conEspias(casos);
    await enviar(RUTA_DE_DESCARTAR, peticion, { dominio: 'aviso-e', pieza: 'I7' });
    expect(avisoDe(peticion, 'aviso-e')).toStrictEqual({ texto: 'No se puede descartar.', deshacer: false });
  });

  // @MATE-4.9
  it('deshacer con éxito quita el aviso', async () => {
    const peticion = conEspias(espias());
    await enviar(RUTA_DE_APROBAR, peticion, { dominio: 'aviso-f', pieza: 'I7' });
    await enviar(RUTA_DE_DESHACER, peticion, { dominio: 'aviso-f' });
    expect(avisoDe(peticion, 'aviso-f')).toBeUndefined();
  });

  it('deshacer rechazado deja como aviso su motivo, sin «Deshacer», aunque no hubiera aviso antes', async () => {
    const casos = espias();
    casos.deshacer.mockImplementation(() => rechazar('No hay ninguna acción que deshacer.'));
    const peticion = conEspias(casos);
    await enviar(RUTA_DE_DESHACER, peticion, { dominio: 'aviso-g' });
    expect(avisoDe(peticion, 'aviso-g')).toStrictEqual({
      texto: 'No hay ninguna acción que deshacer.',
      deshacer: false,
    });
  });

  it('si la aplicación acepta una pieza que no estaba en el borrador, no hay nada que decir de ella', async () => {
    const casos = espias([]);
    const peticion = conEspias(casos);
    await enviar(RUTA_DE_APROBAR, conEspias(espias()), { dominio: 'aviso-h', pieza: 'I7' });
    expect(avisoDe(peticion, 'aviso-h')).toBeDefined();
    await enviar(RUTA_DE_APROBAR, peticion, { dominio: 'aviso-h', pieza: 'I7' });
    expect(avisoDe(peticion, 'aviso-h')).toBeUndefined();
  });

  it('si fichasDelBorrador rechaza, la acción se hace igual y, al aceptarla, no queda aviso (no hay ficha que nombrar)', async () => {
    const casos = espias();
    casos.fichasDelBorrador.mockImplementation(() => rechazar('Ids repetidos.'));
    const destino = await enviar(RUTA_DE_APROBAR, conEspias(casos), { dominio: 'aviso-i', pieza: 'I7' });
    expect(destino).toBe('/material/revision?dominio=aviso-i');
    expect(casos.aprobarPieza).toHaveBeenCalledOnce();
    expect(avisoDe(conEspias(espias()), 'aviso-i')).toBeUndefined();
  });
});
