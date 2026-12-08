import { describe, expect, it } from 'vitest';
import { cambiosDeRango } from '../../../../src/aplicacion/bucl/cambios-de-rango.ts';
import { DOMINIO, INICIO, despues, prepararBucle, registrar, situacionDe } from './preparacion-bucle.ts';
import type { Preparado } from './preparacion-bucle.ts';
import { codificar, objetivo } from '../comun/revision-fabricas.ts';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';

// El rango de hoy frente al de `entonces` (BUCL-4). Los objetivos del contenido: O1 con 8 ítems (H1 a H4 y P1 a P4),
// O2 con Q1 y Q2, y O3 con R1. Con un solo ítem el acierto es 0 o 1: fallado, Bronce I; acertado sin dominar,
// Bronce III (cortes de 0,5 y 0,7).

const ENTONCES = despues(INICIO, 7);
const ANTES = despues(INICIO, 3);
const DESPUES = despues(INICIO, 10);

/** Los cambios de rango de hoy frente a `ENTONCES`, sin esperar rechazo. */
function cambios(preparado: Preparado): Readonly<Record<string, string>> {
  const resultado = cambiosDeRango(preparado.entorno, situacionDe(preparado), { dominio: DOMINIO, entonces: ENTONCES });
  if (!resultado.ok) throw new Error(resultado.motivo);
  return resultado.valor;
}

/** Deja `propuesta` en el borrador del dominio, sin tocar lo aprobado. */
function proponer(preparado: Preparado, propuesta: { objetivo: string; nombre: string; icono: string }): void {
  const ruta = `contenido/borradores/${DOMINIO}.json`;
  const borrador = JSON.parse(new TextDecoder().decode(preparado.ficheros.leer(ruta))) as object;
  preparado.ficheros.escribir(ruta, codificar({ ...borrador, propuestas_de_nombre: [propuesta] }));
}

/** El intento de práctica de R1, el único ítem de O3, en esa fecha. */
function intentoDeO3(preparado: Preparado, correcta: boolean, fecha: Date): void {
  registrar(preparado.estado, { item: 'R1', objetivo: 'O3', correcta, fecha });
}

/** El objetivo pasa a estar dominado ese día; el acierto va con el cambio pero no decide el rango. */
function dominar(preparado: Preparado, objetivo: string, fecha: Date): void {
  preparado.estado.avance.cambiarDominado({ fecha, objetivo, dominado: true, acierto: 1 });
}

/** El objetivo deja de estar dominado ese día. */
function perderDominio(preparado: Preparado, objetivo: string, fecha: Date): void {
  preparado.estado.avance.cambiarDominado({ fecha, objetivo, dominado: false, acierto: 0 });
}

describe('cambiosDeRango', () => {
  it('@BUCL-4.2 sin intentos ni dominios no cambia ningún rango', () => {
    expect(cambios(prepararBucle())).toStrictEqual({});
  });

  it('@BUCL-4.2 un objetivo con el mismo rango que entonces no sale', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, false, ANTES);
    intentoDeO3(preparado, false, DESPUES);
    expect(cambios(preparado)).toStrictEqual({});
  });

  it('@BUCL-4.1 un objetivo sin rango entonces que tiene un intento después empieza en Bronce I', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, false, DESPUES);
    expect(cambios(preparado)).toStrictEqual({ O3: 'Integrales empieza en Bronce I' });
  });

  it('@BUCL-4.1 con todos los intentos posteriores a entonces, el nivel de Bronce sale del acierto de hoy', () => {
    const preparado = prepararBucle();
    // 6 de 8 ítems de O1 acertados: 0,75, por encima del corte de Bronce III.
    ['H1', 'H2', 'H3', 'H4', 'P1', 'P2', 'P3', 'P4'].forEach((item, posicion) => {
      registrar(preparado.estado, { item, objetivo: 'O1', correcta: posicion < 6, fecha: DESPUES });
    });
    expect(cambios(preparado)).toStrictEqual({ O1: 'Límites empieza en Bronce III' });
  });

  it('@BUCL-4.1 un objetivo que pasa de Bronce a Plata al dominarse tras entonces, sube', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, false, ANTES);
    intentoDeO3(preparado, true, DESPUES);
    dominar(preparado, 'O3', DESPUES);
    expect(cambios(preparado)).toStrictEqual({ O3: 'Integrales sube a Plata' });
  });

  it('@BUCL-4.1 sube de nivel dentro de Bronce cuando mejora el acierto', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, false, ANTES);
    intentoDeO3(preparado, true, DESPUES);
    expect(cambios(preparado)).toStrictEqual({ O3: 'Integrales sube a Bronce III' });
  });

  it('@BUCL-4.1 un objetivo dominado antes de entonces que cae a Bronce después, vuelve', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, true, ANTES);
    dominar(preparado, 'O3', ANTES);
    intentoDeO3(preparado, false, DESPUES);
    perderDominio(preparado, 'O3', DESPUES);
    expect(cambios(preparado)).toStrictEqual({ O3: 'Integrales vuelve a Bronce I' });
  });

  it('@BUCL-4.3 un objetivo dominado antes de entonces que se pierde y se recupera entre entonces y hoy no cambia', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, true, ANTES);
    dominar(preparado, 'O3', ANTES);
    // Entre entonces y hoy: falla, pierde el dominio y lo recupera. El historial de cambios lo recoge.
    intentoDeO3(preparado, false, despues(ENTONCES, 1));
    perderDominio(preparado, 'O3', despues(ENTONCES, 1));
    intentoDeO3(preparado, true, despues(ENTONCES, 2));
    dominar(preparado, 'O3', despues(ENTONCES, 2));
    expect(cambios(preparado)).toStrictEqual({});
  });

  it('@BUCL-4.3 el dominio de entonces es el último cambio de esa fecha o anterior, no el de hoy', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, true, ANTES);
    // Dominado y perdido antes de entonces; hoy sigue sin estarlo: ni entonces ni ahora era Plata.
    dominar(preparado, 'O3', ANTES);
    perderDominio(preparado, 'O3', despues(ANTES, 1));
    expect(cambios(preparado)).toStrictEqual({});
  });

  it('@BUCL-4.4 los intentos de la fecha exacta de entonces cuentan como de entonces', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, false, ENTONCES);
    intentoDeO3(preparado, true, DESPUES);
    // Si el intento de entonces no contara, el objetivo «empezaría» en Bronce III en vez de subir a él.
    expect(cambios(preparado)).toStrictEqual({ O3: 'Integrales sube a Bronce III' });
  });

  it('@BUCL-4.1 solo salen los objetivos que cambian, en el orden del contenido', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, true, DESPUES);
    registrar(preparado.estado, { item: 'Q1', objetivo: 'O2', correcta: false, fecha: ANTES });
    registrar(preparado.estado, { item: 'Q1', objetivo: 'O2', correcta: false, fecha: DESPUES });
    registrar(preparado.estado, { item: 'H1', objetivo: 'O1', correcta: false, fecha: DESPUES });
    const resultado = cambios(preparado);
    expect(Object.keys(resultado)).toStrictEqual(['O1', 'O3']);
    expect(resultado).toStrictEqual({ O1: 'Límites empieza en Bronce I', O3: 'Integrales empieza en Bronce III' });
  });

  it('@BUCL-4.1 nombra el objetivo con la propuesta sin aprobar, que manda sobre su nombre aprobado', () => {
    const preparado = prepararBucle();
    proponer(preparado, { objetivo: 'O3', nombre: 'Primitivas', icono: 'i2' });
    intentoDeO3(preparado, true, DESPUES);
    expect(cambios(preparado)).toStrictEqual({ O3: 'Primitivas empieza en Bronce III' });
  });

  it('@BUCL-4.1 un objetivo aprobado sin nombre se dice por su instrucción, no por su id', () => {
    const preparado = prepararBucle();
    const ruta = `contenido/${DOMINIO}.json`;
    const aprobado = JSON.parse(new TextDecoder().decode(preparado.ficheros.leer(ruta))) as {
      objetivos: ObjetivoContenido[];
    };
    // `objetivo` de las fábricas no lleva nombre ni icono.
    const objetivos = aprobado.objetivos.map((pieza) => (pieza.id === 'O3' ? objetivo('O3') : pieza));
    preparado.ficheros.escribir(ruta, codificar({ ...aprobado, objetivos }));
    intentoDeO3(preparado, true, DESPUES);
    expect(cambios(preparado)).toStrictEqual({ O3: 'Instrucción de O3 empieza en Bronce III' });
  });

  it('rechaza como la respuesta de los nombres si no puede leer la mesa', () => {
    const preparado = prepararBucle();
    preparado.ficheros.escribir(`contenido/borradores/${DOMINIO}.json`, new TextEncoder().encode('esto no es JSON'));
    const resultado = cambiosDeRango(preparado.entorno, situacionDe(preparado), {
      dominio: DOMINIO,
      entonces: ENTONCES,
    });
    expect(resultado.ok).toBe(false);
  });

  it('lee sin escribir: no cambia el avance ni los intentos', () => {
    const preparado = prepararBucle();
    intentoDeO3(preparado, true, DESPUES);
    const instantanea = () => ({
      avance: preparado.estado.avance.cambios,
      intentos: preparado.estado.respuestas.intentos.length,
    });
    const antes = instantanea();
    cambios(preparado);
    expect(instantanea()).toStrictEqual(antes);
  });
});
