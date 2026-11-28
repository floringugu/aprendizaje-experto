import { describe, expect, it, vi } from 'vitest';
import { crearAplicacion } from '../../src/aplicacion/aplicacion.ts';
import type { Dependencias } from '../../src/aplicacion/dependencias.ts';
import { terminarDiagnostico } from '../../src/aplicacion/diagnostico.ts';
import { EstadoPersona, type Entorno } from '../../src/aplicacion/estado.ts';
import { RespuestasDelDominio, type Intento } from '../../src/aplicacion/estado-respuestas.ts';
import { guardarDocumento } from '../../src/aplicacion/material-guardado.ts';
import type { Mesa } from '../../src/aplicacion/mesa.ts';
import type { Ficheros } from '../../src/aplicacion/puertos.ts';
import { declararConfianza, presentarItem, responderItem } from '../../src/aplicacion/respuestas.ts';
import type { Resultado } from '../../src/aplicacion/resultado.ts';
import { verFuente, type FuenteAbierta } from '../../src/aplicacion/revision-del-material.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import {
  FUENTE_BUENA,
  FUENTE_MALA,
  ejemplo,
  escribirMesa,
  item,
  mesaDe,
  objetivo,
  tarea,
} from './revision-fabricas.ts';

const DOMINIO = 'ficticio';
const AHORA = new Date('2026-01-01T00:00:00Z');
const UMBRAL = 0.85;
const TEXTO_DE_LA_PAGINA = 'Esta página dice buena.';

/** Un ítem del diagnóstico: es el único que `presentarItem` acepta mientras el diagnóstico está pendiente. */
const itemDelDiagnostico = (id: string, fuente?: typeof FUENTE_BUENA) => ({ ...item(id, fuente), diagnostico: true });

/**
 * Lo aprobado: I7 con fuente buena (del diagnóstico), I1 escrito a mano (sin fuente) e I3 con una cita que no
 * está en el material. Lo del borrador: una pieza de cada tipo con fuente buena, un ejemplo aparte, y un
 * ítem sin fuente y otro con cita no encontrada.
 */
const MESA: Mesa = mesaDe(
  {
    objetivos: [objetivo('O2', [ejemplo('E1', FUENTE_BUENA)], FUENTE_BUENA)],
    ejemplos_resueltos: [{ ...ejemplo('E2', FUENTE_BUENA), objetivo: 'O1' }],
    items: [item('I9', FUENTE_BUENA), item('I10'), item('I11', FUENTE_MALA)],
    tareas: [tarea('T1', FUENTE_BUENA)],
  },
  {
    objetivos: [objetivo('O1', [], FUENTE_BUENA)],
    items: [itemDelDiagnostico('I7', FUENTE_BUENA), item('I1'), item('I3', FUENTE_MALA)],
  },
);

/** El material con tres páginas: solo la segunda dice «buena», que es el fragmento de FUENTE_BUENA. */
function guardarApuntes(ficheros: Ficheros): void {
  const paginas = ['Antes de la cita.', TEXTO_DE_LA_PAGINA, 'Después de la cita.'];
  guardarDocumento(ficheros, DOMINIO, { nombre: 'apuntes.pdf', bytes: new Uint8Array(), paginas });
}

const noSeUsa = (): never => {
  throw new Error('Este caso de uso no usa este puerto');
};

/** Las dependencias de la aplicación: solo los ficheros y lo que leen las sesiones hacen algo; el resto es relleno. */
function dependenciasDe(ficheros: Ficheros): Dependencias {
  return {
    reloj: { ahora: () => AHORA },
    leerParametros: () => ({ umbral_dominio: { valor: UMBRAL } }),
    direccion: 'http://192.168.1.20:3000',
    planificadorFsrs: { programar: noSeUsa, recalcular: noSeUsa },
    ficheros,
    leerIa: () => undefined,
    libreOffice: { instalado: () => Promise.resolve(false), convertirAPdf: noSeUsa },
    web: { descargar: () => Promise.resolve(undefined) },
    claudeCode: { iniciarSesion: noSeUsa, estado: () => Promise.resolve({ iniciada: false }) },
    temporizador: { programar: () => () => undefined },
  };
}

/** Los ficheros de la mesa, con el material guardado, y un entorno sin ningún dominio abierto. */
function preparar(mesa: Mesa = MESA, conMaterial = true) {
  const { ficheros, contenidos } = ficherosEnMemoria();
  escribirMesa(ficheros, mesa, DOMINIO);
  if (conMaterial) guardarApuntes(ficheros);
  const entorno: Entorno = { dependencias: dependenciasDe(ficheros), persona: new EstadoPersona() };
  return { entorno, contenidos };
}

const ver = (entorno: Entorno, pieza: string): Resultado<FuenteAbierta> =>
  verFuente(entorno, { dominio: DOMINIO, pieza });

/** Un rechazo con esa causa y un motivo que contiene ese texto. */
const rechazo = (causa: string, motivo: string) => ({
  ok: false,
  causa,
  motivo: expect.stringContaining(motivo) as unknown,
});

const HOJA = { documento: 'apuntes.pdf', lugar: 'página 12', fragmento: 'buena', texto: TEXTO_DE_LA_PAGINA };
const ANTES_DE_RESPONDER = rechazo('antes_de_responder', '«I7»');

describe('verFuente: la hoja', () => {
  it('@MATE-4.3 da la fuente con el texto de la página citada, y no el de las demás', () => {
    expect(ver(preparar().entorno, 'I9')).toStrictEqual({ ok: true, valor: HOJA });
  });

  it.each(['O2', 'E1', 'E2', 'I9', 'T1'])('@MATE-4.3 abre la fuente de %s, una pieza del borrador', (pieza) => {
    expect(ver(preparar().entorno, pieza)).toStrictEqual({ ok: true, valor: HOJA });
  });

  it.each(['O1', 'I7'])('@MATE-7.2 abre la fuente de %s, una pieza aprobada que no está en curso', (pieza) => {
    expect(ver(preparar().entorno, pieza)).toStrictEqual({ ok: true, valor: HOJA });
  });

  it('@MATE-4.3 solo da los campos de la fuente y el texto, aunque el borrador traiga más (regla que la feature no cubre)', () => {
    const conDeMas = { ...FUENTE_BUENA, nota: 'de la IA' };
    const { entorno } = preparar(mesaDe({ items: [item('I9', conDeMas)] }, MESA.aprobado));
    expect(ver(entorno, 'I9')).toStrictEqual({ ok: true, valor: HOJA });
  });

  it('@MATE-4.3 abrir la fuente no escribe nada y no abre el dominio (regla que la feature no cubre)', () => {
    const { entorno, contenidos } = preparar();
    const antes = [...contenidos];
    ver(entorno, 'I9');
    ver(entorno, 'I10');
    ver(entorno, 'I99');
    expect([...contenidos]).toStrictEqual(antes);
    expect(entorno.persona.todosLosDominios.has(DOMINIO)).toBe(false);
  });
});

describe('verFuente: los rechazos', () => {
  it('@MATE-4.3 una pieza que no está en la mesa rechaza con pieza_no_encontrada', () => {
    expect(ver(preparar().entorno, 'I99')).toMatchObject(rechazo('pieza_no_encontrada', '«I99»'));
  });

  it('@MATE-7.3 una pieza sin fuente rechaza con sin_fuente, en el borrador y en el aprobado', () => {
    const { entorno } = preparar();
    expect(ver(entorno, 'I10')).toMatchObject(rechazo('sin_fuente', '«I10»'));
    expect(ver(entorno, 'I1')).toMatchObject(rechazo('sin_fuente', '«I1»'));
  });

  it.each(['I11', 'I3'])(
    '@MATE-4.3 %s, con una cita que no está en el material, rechaza con cita_no_encontrada',
    (pieza) => {
      expect(ver(preparar().entorno, pieza)).toMatchObject(rechazo('cita_no_encontrada', `«${pieza}»`));
    },
  );

  it('@MATE-4.3 si el documento no está en el material, rechaza con cita_no_encontrada (regla que la feature no cubre)', () => {
    expect(ver(preparar(MESA, false).entorno, 'I9')).toMatchObject({ ok: false, causa: 'cita_no_encontrada' });
  });

  it('@MATE-7.1 un ítem aprobado en curso rechaza con antes_de_responder', () => {
    const { entorno } = preparar();
    entorno.persona.estadoDe(DOMINIO).respuestas.marcarEnCurso('I7');
    expect(ver(entorno, 'I7')).toMatchObject(ANTES_DE_RESPONDER);
  });

  it('@MATE-7.2 el ítem aprobado se abre en cuanto se registra su intento, y solo ese ítem', () => {
    const { entorno } = preparar();
    const { respuestas } = entorno.persona.estadoDe(DOMINIO);
    respuestas.marcarEnCurso('I7');
    respuestas.marcarEnCurso('I3');
    respuestas.registrarIntento(intento('I7'));
    expect(ver(entorno, 'I7')).toStrictEqual({ ok: true, valor: HOJA });
    expect(ver(entorno, 'I3')).toMatchObject(rechazo('antes_de_responder', '«I3»'));
  });

  it('@MATE-7.1 un ítem del borrador en curso se abre: las sesiones solo presentan lo aprobado (regla que la feature no cubre)', () => {
    const { entorno } = preparar();
    entorno.persona.estadoDe(DOMINIO).respuestas.marcarEnCurso('I9');
    expect(ver(entorno, 'I9')).toStrictEqual({ ok: true, valor: HOJA });
  });

  it('@MATE-7.1 solo cuenta el ítem en curso del dominio pedido (regla que la feature no cubre)', () => {
    const { entorno } = preparar();
    entorno.persona.estadoDe('otro').respuestas.marcarEnCurso('I7');
    expect(ver(entorno, 'I7')).toStrictEqual({ ok: true, valor: HOJA });
  });

  it('@MATE-7.1 solo se cierra la fuente de un ítem, no la de otro tipo de pieza con ese id (regla que la feature no cubre)', () => {
    const { entorno } = preparar();
    entorno.persona.estadoDe(DOMINIO).respuestas.marcarEnCurso('O1');
    expect(ver(entorno, 'O1')).toStrictEqual({ ok: true, valor: HOJA });
  });

  it('@MATE-7.1 el orden de los rechazos: antes_de_responder va antes que sin_fuente y que cita_no_encontrada', () => {
    const { entorno } = preparar();
    const { respuestas } = entorno.persona.estadoDe(DOMINIO);
    respuestas.marcarEnCurso('I1');
    respuestas.marcarEnCurso('I3');
    expect(ver(entorno, 'I1')).toMatchObject({ ok: false, causa: 'antes_de_responder' });
    expect(ver(entorno, 'I3')).toMatchObject({ ok: false, causa: 'antes_de_responder' });
  });

  it('@MATE-7.1 un ítem en curso que no está en la mesa rechaza con pieza_no_encontrada (regla que la feature no cubre)', () => {
    const { entorno } = preparar();
    entorno.persona.estadoDe(DOMINIO).respuestas.marcarEnCurso('I99');
    expect(ver(entorno, 'I99')).toMatchObject({ ok: false, causa: 'pieza_no_encontrada' });
  });
});

describe('verFuente: la mesa no se puede leer', () => {
  it('@MATE-4.3 sin contenido aprobado rechaza como la revisión, sin causa (regla que la feature no cubre)', () => {
    const { entorno, contenidos } = preparar();
    contenidos.delete(`contenido/${DOMINIO}.json`);
    const rechazado = ver(entorno, 'I9');
    expect(rechazado).toMatchObject({
      ok: false,
      motivo: expect.stringContaining('No existe el dominio «ficticio»') as unknown,
    });
    expect(rechazado).not.toHaveProperty('causa');
  });

  // El borrador lleva el I9 con una cita que no está en el material: si se abriera ese, daría cita_no_encontrada.
  it('@MATE-4.3 con un id en el borrador y en el aprobado abre la fuente del aprobado (regla que la feature no cubre)', () => {
    const { entorno } = preparar(mesaDe({ items: [item('I9', FUENTE_MALA)] }, { items: [item('I9', FUENTE_BUENA)] }));
    expect(ver(entorno, 'I9')).toStrictEqual({ ok: true, valor: HOJA });
  });

  it('@MATE-4.3 una pieza aprobada se abre aunque el borrador no sea JSON (regla que la feature no cubre)', () => {
    const { entorno, contenidos } = preparar();
    contenidos.set(`contenido/borradores/${DOMINIO}.json`, new TextEncoder().encode('esto no es JSON'));
    expect(ver(entorno, 'I7')).toStrictEqual({ ok: true, valor: HOJA });
  });

  it('@MATE-4.3 una pieza solo del borrador rechaza con id_repetido si el borrador repite el id de otra aprobada (regla que la feature no cubre)', () => {
    const borrador = { items: [item('I9', FUENTE_BUENA), item('I7', FUENTE_BUENA)] };
    const { entorno } = preparar(mesaDe(borrador, { items: [item('I7', FUENTE_BUENA)] }));
    expect(ver(entorno, 'I9')).toMatchObject(rechazo('id_repetido', '«I7»'));
  });
});

describe('verFuente: el dominio que sale de la carpeta de datos', () => {
  it('@MATE-4.3 rechaza con campo dominio antes de leer nada, aunque la pieza no exista', () => {
    const { ficheros } = ficherosEnMemoria();
    const leer = vi.fn((ruta: string) => ficheros.leer(ruta));
    const entorno: Entorno = {
      dependencias: dependenciasDe({ ...ficheros, leer }),
      persona: new EstadoPersona(),
    };
    const rechazado = verFuente(entorno, { dominio: '../fuera', pieza: 'I9' });
    expect(rechazado).toMatchObject({ ok: false, campo: 'dominio' });
    expect(leer).not.toHaveBeenCalled();
  });
});

describe('enDominio: el dominio que sale de la carpeta de datos', () => {
  it('@MATE-6.1 abrirDominio rechaza con campo dominio sin leer ningún fichero', () => {
    const { entorno } = preparar();
    const leer = vi.fn((ruta: string) => entorno.dependencias.ficheros.leer(ruta));
    const aplicacion = crearAplicacion({
      ...entorno.dependencias,
      ficheros: { ...entorno.dependencias.ficheros, leer },
    });
    expect(aplicacion.abrirDominio({ dominio: '../fuera' })).toMatchObject({ ok: false, campo: 'dominio' });
    expect(leer).not.toHaveBeenCalled();
  });

  it('@MATE-6.1 abrirDominio lee lo aprobado con contenidoDeFicheros: el que escribió la revisión', () => {
    const { entorno } = preparar();
    expect(crearAplicacion(entorno.dependencias).abrirDominio({ dominio: DOMINIO })).toMatchObject({ ok: true });
  });
});

/** Un intento cualquiera del ítem, para registrarlo. */
function intento(id: string): Intento {
  return { fecha: AHORA, contexto: 'practica', item: id, objetivo: 'O1', correcta: true, pasosRetirados: 0 };
}

describe('RespuestasDelDominio: los ítems en curso', () => {
  it('@MATE-7.1 un ítem está en curso desde que se marca presentado, y solo él', () => {
    const estado = new RespuestasDelDominio();
    expect(estado.enCurso('I7')).toBe(false);
    estado.marcarEnCurso('I7');
    expect(estado.enCurso('I7')).toBe(true);
    expect(estado.enCurso('I8')).toBe(false);
  });

  it('@MATE-7.1 sigue en curso después de responder y antes de declarar la confianza', () => {
    const estado = new RespuestasDelDominio();
    estado.marcarEnCurso('I7');
    estado.guardarRespuesta('I7', { fecha: AHORA, contexto: 'practica', respuesta: 'a' });
    expect(estado.enCurso('I7')).toBe(true);
  });

  it('@MATE-7.2 registrar el intento de un ítem lo saca de en curso y deja los demás', () => {
    const estado = new RespuestasDelDominio();
    estado.marcarEnCurso('I7');
    estado.marcarEnCurso('I8');
    estado.registrarIntento(intento('I7'));
    expect(estado.enCurso('I7')).toBe(false);
    expect(estado.enCurso('I8')).toBe(true);
  });

  it('@MATE-7.2 un ítem vuelve a estar en curso si se presenta otra vez después de su intento', () => {
    const estado = new RespuestasDelDominio();
    estado.marcarEnCurso('I7');
    estado.registrarIntento(intento('I7'));
    estado.marcarEnCurso('I7');
    expect(estado.enCurso('I7')).toBe(true);
  });

  it('@MATE-7.1 olvidar lo que está en curso deja todos los ítems fuera de en curso (regla que la feature no cubre)', () => {
    const respuestas = new RespuestasDelDominio();
    respuestas.marcarEnCurso('I7');
    respuestas.marcarEnCurso('I8');
    respuestas.olvidarLoQueEstaEnCurso();
    expect([respuestas.enCurso('I7'), respuestas.enCurso('I8')]).toStrictEqual([false, false]);
  });

  it('@MATE-7.1 olvidar lo que está en curso conserva los intentos y olvida la respuesta pendiente (regla que la feature no cubre)', () => {
    const respuestas = new RespuestasDelDominio();
    respuestas.registrarIntento(intento('I9'));
    respuestas.guardarRespuesta('I8', { fecha: AHORA, contexto: 'diagnostico', respuesta: 'a' });
    respuestas.olvidarLoQueEstaEnCurso();
    expect(respuestas.intentos).toStrictEqual([intento('I9')]);
    expect(respuestas.respuestaPendiente('I8')).toBeUndefined();
  });
});

describe('presentarItem y el ítem en curso', () => {
  const peticion = { dominio: DOMINIO, item: 'I7', contexto: 'diagnostico' } as const;

  it('@MATE-7.1 el ítem que se presenta queda en curso', () => {
    const { entorno } = preparar();
    expect(presentarItem(entorno, peticion).ok).toBe(true);
    expect(entorno.persona.estadoDe(DOMINIO).respuestas.enCurso('I7')).toBe(true);
  });

  it.each([
    { nombre: 'no existe', peticion: { ...peticion, item: 'I99' } },
    { nombre: 'no es del diagnóstico', peticion: { ...peticion, item: 'I1' } },
    { nombre: 'se pide fuera del diagnóstico, que sigue pendiente', peticion: { ...peticion, contexto: 'practica' } },
  ] as const)('@MATE-7.1 un ítem que $nombre se rechaza y no queda en curso', ({ peticion: pedida }) => {
    const { entorno } = preparar();
    expect(presentarItem(entorno, pedida).ok).toBe(false);
    expect(entorno.persona.estadoDe(DOMINIO).respuestas.enCurso(pedida.item)).toBe(false);
  });

  it('@MATE-7.2 la fuente se abre cuando la persona ve el feedback, no antes', () => {
    const { entorno } = preparar();
    const declaracion = { dominio: DOMINIO, item: 'I7', confianza: 3 };
    presentarItem(entorno, peticion);
    expect(ver(entorno, 'I7')).toMatchObject(ANTES_DE_RESPONDER);
    responderItem(entorno, { ...peticion, respuesta: 'a' });
    expect(ver(entorno, 'I7')).toMatchObject(ANTES_DE_RESPONDER);
    expect(declararConfianza(entorno, declaracion).ok).toBe(true);
    expect(ver(entorno, 'I7')).toStrictEqual({ ok: true, valor: HOJA });
  });

  // Sin olvidar lo que está en curso al cerrar el diagnóstico, el ítem presentado y sin responder
  // tendría la fuente cerrada para siempre: nadie registra ya su intento.
  it('@MATE-7.1 al terminar el diagnóstico, la fuente de un ítem presentado y sin responder se abre (regla que la feature no cubre)', () => {
    const { entorno } = preparar();
    presentarItem(entorno, peticion);
    expect(ver(entorno, 'I7')).toMatchObject(ANTES_DE_RESPONDER);
    expect(terminarDiagnostico(entorno, { dominio: DOMINIO }).ok).toBe(true);
    expect(ver(entorno, 'I7')).toStrictEqual({ ok: true, valor: HOJA });
  });
});
