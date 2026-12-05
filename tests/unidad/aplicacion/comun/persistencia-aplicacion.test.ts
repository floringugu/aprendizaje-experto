import { describe, expect, it, vi } from 'vitest';
import { abrirAplicacion, crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { Ficheros } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { dependenciasDePrueba } from './dependencias-de-prueba.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import { RUTA } from './persistencia-fabricas.ts';
import { escribirMesa, item, mesaDe, objetivo } from './revision-fabricas.ts';

// La aplicación de verdad sobre ficheros en memoria (PANT-2): lo que se hace en una llamada a
// `abrirAplicacion` lo ve la siguiente, que es lo que pasa en un reinicio del servidor.

const DOMINIO = 'ficticio';
const peticion = { dominio: DOMINIO } as const;
const CABECERA_DE_RESPUESTAS =
  'fecha,dominio,contexto,item,objetivo,correcta,latencia_ms,tras_ejemplo,pasos_retirados,confianza\n';

/** O1 con I1 y O2 con I2, los dos ítems del diagnóstico. */
const MESA = mesaDe(
  {},
  {
    objetivos: [objetivo('O1'), objetivo('O2')],
    items: [
      { ...item('I1', undefined, 'O1'), diagnostico: true },
      { ...item('I2', undefined, 'O2'), diagnostico: true },
    ],
  },
);

/** Los ficheros con el contenido del dominio y sin progreso. */
function ficherosConElDominio() {
  const memoria = ficherosEnMemoria();
  escribirMesa(memoria.ficheros, MESA, DOMINIO);
  return memoria;
}

function dependencias(ficheros: Ficheros) {
  return dependenciasDePrueba(ficheros, () => ({
    umbral_dominio: { valor: 0.85 },
    retencion_diferida_semanas: { valor: [1, 4] },
  }));
}

function aceptado<T>(resultado: Resultado<T>): T {
  if (!resultado.ok) throw new Error(`Se esperaba éxito y fue un rechazo: ${resultado.motivo}`);
  return resultado.valor;
}

/** Abrir la aplicación sobre esos ficheros: lo que hace el servidor al arrancar. */
const abrir = (ficheros: Ficheros): Aplicacion => aceptado(abrirAplicacion(dependencias(ficheros)));

/** La persona responde el ítem del diagnóstico y declara su confianza: el intento queda registrado. */
function responderYDeclarar(aplicacion: Aplicacion, itemId: string, confianza: number): void {
  const recogida = aceptado(
    aplicacion.responderItem({ dominio: DOMINIO, item: itemId, contexto: 'diagnostico', respuesta: 'a' }),
  );
  expect(recogida.esperandoConfianza).toBe(true);
  aceptado(aplicacion.declararConfianza({ dominio: DOMINIO, item: itemId, confianza }));
}

const csv = (aplicacion: Aplicacion, fichero: string): string => aceptado(aplicacion.exportarCsv({ fichero }));

/** Todo lo que la aplicación enseña del dominio y de lo que se guarda: lo que no debe cambiar con un reinicio. */
function vista(aplicacion: Aplicacion) {
  return {
    progreso: aplicacion.consultarProgreso(peticion),
    repasos: aplicacion.consultarRepasos(peticion),
    respuestas: csv(aplicacion, 'respuestas.csv'),
    dominados: csv(aplicacion, 'objetivos_dominados.csv'),
    fases: csv(aplicacion, 'cambios_fase.csv'),
  };
}

describe('abrirAplicacion: el progreso sobrevive a un reinicio del servidor', () => {
  it('@PANT-2.1 tras reabrir siguen los intentos, los dominados, la fase y los repasos, tal como estaban', () => {
    const { ficheros } = ficherosConElDominio();
    const antes = abrir(ficheros);
    responderYDeclarar(antes, 'I1', 0.8);
    responderYDeclarar(antes, 'I2', 0.5);
    aceptado(antes.terminarDiagnostico(peticion));
    const despues = abrir(ficheros);
    expect(vista(despues)).toStrictEqual(vista(antes));
    // Que la comparación no sea entre dos cosas vacías.
    const { respuestas, dominados, fases } = vista(despues);
    expect(respuestas.split('\n')).toHaveLength(4);
    expect(dominados.split('\n').length).toBeGreaterThan(2);
    expect(fases.split('\n')).toHaveLength(3);
    expect(aceptado(despues.consultarProgreso(peticion)).fase).not.toBe('diagnostico');
    // Dos ítems repasados y, de los dos objetivos dominados, una prueba de retención por cada semana de la config.
    const clases = aceptado(despues.consultarRepasos(peticion)).map((repaso) => repaso.clase);
    expect(clases.filter((clase) => clase === 'repaso')).toHaveLength(2);
    expect(clases.filter((clase) => clase === 'retencion')).toHaveLength(4);
  });

  it('@PANT-2.1 un segundo reinicio, y otro intento entre los dos, no pierden nada', () => {
    const { ficheros } = ficherosConElDominio();
    responderYDeclarar(abrir(ficheros), 'I1', 0.8);
    const segunda = abrir(ficheros);
    responderYDeclarar(segunda, 'I2', 0.3);
    const tercera = abrir(ficheros);
    expect(csv(tercera, 'respuestas.csv').split('\n').slice(1, -1)).toStrictEqual([
      '2026-01-01T00:00:00.000,ficticio,diagnostico,I1,O1,true,,,0,0.8',
      '2026-01-01T00:00:00.000,ficticio,diagnostico,I2,O2,true,,,0,0.3',
    ]);
  });

  it('@PANT-2.2 el intento ya está en progreso.json cuando declararConfianza devuelve el feedback', () => {
    const { ficheros, contenidos } = ficherosConElDominio();
    const aplicacion = abrir(ficheros);
    aceptado(aplicacion.responderItem({ dominio: DOMINIO, item: 'I1', contexto: 'diagnostico', respuesta: 'a' }));
    expect(contenidos.has(RUTA)).toBe(false);
    const feedback = aceptado(aplicacion.declararConfianza({ dominio: DOMINIO, item: 'I1', confianza: 0.8 }));
    expect(feedback.correcta).toBe(true);
    expect(contenidos.has(RUTA)).toBe(true);
    // Sin que nadie haya visto el feedback, el servidor se reinicia.
    expect(csv(abrir(ficheros), 'respuestas.csv')).toBe(
      `${CABECERA_DE_RESPUESTAS}2026-01-01T00:00:00.000,ficticio,diagnostico,I1,O1,true,,,0,0.8\n`,
    );
  });

  it('@PANT-2.2 un reintento, que no declara confianza, se guarda al responderlo y sin confianza', () => {
    const { ficheros } = ficherosConElDominio();
    const antes = abrir(ficheros);
    responderYDeclarar(antes, 'I1', 0.8);
    responderYDeclarar(antes, 'I2', 0.8);
    aceptado(antes.terminarDiagnostico(peticion));
    const respuesta = { dominio: DOMINIO, item: 'I1', contexto: 'reintento', respuesta: 'b' } as const;
    expect(aceptado(antes.responderItem(respuesta)).esperandoConfianza).toBe(false);
    const filas = csv(abrir(ficheros), 'respuestas.csv').split('\n');
    expect(filas.at(-2)).toBe('2026-01-01T00:00:00.000,ficticio,reintento,I1,O1,false,,,0,');
  });

  it('@PANT-2.3 una respuesta sin confianza declarada no se guarda: no queda intento ni progreso.json', () => {
    const { ficheros, contenidos } = ficherosConElDominio();
    const antes = abrir(ficheros);
    const respuesta = { dominio: DOMINIO, item: 'I1', contexto: 'diagnostico', respuesta: 'a' } as const;
    expect(aceptado(antes.responderItem(respuesta)).esperandoConfianza).toBe(true);
    expect(contenidos.has(RUTA)).toBe(false);
    const despues = abrir(ficheros);
    expect(csv(despues, 'respuestas.csv')).toBe(CABECERA_DE_RESPUESTAS);
    // I1 sigue sin intento y sin respuesta pendiente: no hay nada a lo que declarar la confianza.
    expect(despues.declararConfianza({ dominio: DOMINIO, item: 'I1', confianza: 0.8 })).toStrictEqual({
      ok: false,
      motivo: 'Primero hay que responder el ítem I1.',
    });
  });

  it('sin progreso.json la persona es nueva, y abrir y mirar no escriben nada', () => {
    const { ficheros, contenidos } = ficherosConElDominio();
    const antes = new Map(contenidos);
    const aplicacion = abrir(ficheros);
    vista(aplicacion);
    expect(contenidos).toStrictEqual(antes);
    expect(csv(aplicacion, 'respuestas.csv')).toBe(CABECERA_DE_RESPUESTAS);
  });

  it('abrir de nuevo sin hacer nada no cambia progreso.json', () => {
    const { ficheros, contenidos } = ficherosConElDominio();
    responderYDeclarar(abrir(ficheros), 'I1', 0.8);
    const guardado = contenidos.get(RUTA);
    const reabierta = abrir(ficheros);
    vista(reabierta);
    expect(contenidos.get(RUTA)).toBe(guardado);
  });
});

describe('abrirAplicacion: un progreso.json que no cumple el formato', () => {
  it('impide abrir, con el motivo, y no pisa el fichero', () => {
    const { ficheros, contenidos } = ficherosConElDominio();
    const roto = new TextEncoder().encode('{"version": 1, "dominios": {"ficticio": {}}}');
    contenidos.set(RUTA, roto);
    const escribir = vi.spyOn(ficheros, 'escribir');
    expect(abrirAplicacion(dependencias(ficheros))).toStrictEqual({
      ok: false,
      motivo: 'progreso.json no cumple el formato: revisa dominios.ficticio.intentos.',
    });
    expect(escribir).not.toHaveBeenCalled();
    expect(contenidos.get(RUTA)).toBe(roto);
  });

  it('un fichero que no es JSON tampoco deja abrir ni se pisa', () => {
    const { ficheros, contenidos } = ficherosConElDominio();
    const basura = new TextEncoder().encode('esto no es un JSON');
    contenidos.set(RUTA, basura);
    const resultado = abrirAplicacion(dependencias(ficheros));
    expect(resultado).toStrictEqual({ ok: false, motivo: 'progreso.json no es un JSON en UTF-8: revisa el fichero.' });
    expect(contenidos.get(RUTA)).toBe(basura);
  });
});

describe('crearAplicacion: una persona en memoria', () => {
  it('no lee ni escribe progreso.json, tenga o no cambios', () => {
    const { ficheros, contenidos } = ficherosConElDominio();
    const leer = vi.spyOn(ficheros, 'leer');
    const aplicacion = crearAplicacion(dependencias(ficheros));
    responderYDeclarar(aplicacion, 'I1', 0.8);
    expect(contenidos.has(RUTA)).toBe(false);
    expect(leer).not.toHaveBeenCalledWith(RUTA);
    expect(csv(aplicacion, 'respuestas.csv').split('\n')).toHaveLength(3);
  });

  it('empieza sin intentos aunque haya un progreso.json, que no toca', () => {
    const { ficheros, contenidos } = ficherosConElDominio();
    responderYDeclarar(abrir(ficheros), 'I1', 0.8);
    const guardado = contenidos.get(RUTA);
    const otra = crearAplicacion(dependencias(ficheros));
    expect(csv(otra, 'respuestas.csv')).toBe(CABECERA_DE_RESPUESTAS);
    responderYDeclarar(otra, 'I2', 0.8);
    expect(contenidos.get(RUTA)).toBe(guardado);
  });
});
