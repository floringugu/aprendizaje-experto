import { describe, expect, it } from 'vitest';
import { DOMINIO, INICIO, PETICION, despues, ejecutar, prepararBucle, registrar } from './preparacion-bucle.ts';
import type { Preparado } from './preparacion-bucle.ts';

// El paso 1 dice qué rangos cambiaron (BUCL-4): con qué día compara `ejecutarBucle` el rango de hoy. R1 es el único
// ítem de O3: fallado, Bronce I; acertado, Bronce III.

const FIN_DEL_DIAGNOSTICO = INICIO;
const PRIMER_BUCLE = despues(INICIO, 7);
const HOY = despues(INICIO, 14);

/** Los cambios de rango que presenta el paso 1. */
function cambiosPresentados(preparado: Preparado): Readonly<Record<string, string>> | undefined {
  return ejecutar(preparado).resultados.cambiosDeRangoPorObjetivo;
}

/** El intento de práctica de R1, el único ítem de O3, en esa fecha. */
function intentoDeO3(preparado: Preparado, correcta: boolean, fecha: Date): void {
  registrar(preparado.estado, { item: 'R1', objetivo: 'O3', correcta, fecha });
}

/** El diagnóstico terminó en `FIN_DEL_DIAGNOSTICO`: la persona pasó a novato. */
function terminarElDiagnostico(preparado: Preparado): void {
  preparado.estado.avance.cambiarFase(FIN_DEL_DIAGNOSTICO, 'novato');
}

/** Un bucle de `PRIMER_BUCLE` ya terminado, sin intentos en su semana. */
function terminarUnBucle(preparado: Preparado): void {
  preparado.estado.bucle.empezar({ inicio: PRIMER_BUCLE, desde: 0, hasta: 0, ajustes: [] });
  preparado.estado.bucle.terminar('si llueve, entonces repaso');
}

/**
 * Diagnóstico terminado, O3 fallado en su semana, un bucle de `PRIMER_BUCLE` terminado y O3 acertado después: O3 pasó
 * de Bronce I a Bronce III desde el inicio de ese bucle.
 */
function conUnBucleTerminado(): Preparado {
  const preparado = prepararBucle(HOY);
  terminarElDiagnostico(preparado);
  intentoDeO3(preparado, false, despues(INICIO, 3));
  terminarUnBucle(preparado);
  intentoDeO3(preparado, true, despues(INICIO, 10));
  return preparado;
}

describe('ejecutarBucle: paso 1, cambios de rango', () => {
  it('@BUCL-4.4 el primer bucle compara con el fin del diagnóstico', () => {
    const preparado = prepararBucle(HOY);
    terminarElDiagnostico(preparado);
    // Sin intentos al terminar el diagnóstico y con uno después: el objetivo empieza.
    intentoDeO3(preparado, false, despues(INICIO, 3));
    expect(cambiosPresentados(preparado)).toStrictEqual({ O3: 'Integrales empieza en Bronce I' });
  });

  it('@BUCL-4.4 un intento del diagnóstico ya cuenta como rango del fin del diagnóstico', () => {
    const preparado = prepararBucle(HOY);
    registrar(preparado.estado, { item: 'R1', objetivo: 'O3', correcta: false, contexto: 'diagnostico' });
    terminarElDiagnostico(preparado);
    intentoDeO3(preparado, true, despues(INICIO, 3));
    expect(cambiosPresentados(preparado)).toStrictEqual({ O3: 'Integrales sube a Bronce III' });
  });

  it('@BUCL-4.1 el segundo bucle compara con el inicio del primero, no con el fin del diagnóstico', () => {
    const preparado = conUnBucleTerminado();
    // Frente al fin del diagnóstico «empezaría» en Bronce III; frente al primer bucle, sube a él desde Bronce I.
    expect(cambiosPresentados(preparado)).toStrictEqual({ O3: 'Integrales sube a Bronce III' });
  });

  it('@BUCL-4.1 un bucle en curso que se vuelve a ejecutar dice lo mismo que la primera vez', () => {
    const preparado = conUnBucleTerminado();
    const primera = cambiosPresentados(preparado);
    // El bucle de hoy ya está en curso y su inicio es posterior al intento: comparar con él daría {}.
    preparado.fijarAhora(despues(HOY, 1));
    expect(cambiosPresentados(preparado)).toStrictEqual(primera);
    expect(primera).toStrictEqual({ O3: 'Integrales sube a Bronce III' });
  });

  it('@BUCL-4.4 sin bucle anterior ni diagnóstico terminado no hay con qué comparar: sin cambios', () => {
    const preparado = prepararBucle(HOY);
    intentoDeO3(preparado, true, despues(INICIO, 3));
    expect(cambiosPresentados(preparado)).toStrictEqual({});
  });

  it('@BUCL-4.1 si no se pueden leer los nombres de los objetivos, el bucle rechaza en vez de decir ids', () => {
    const preparado = prepararBucle(HOY);
    terminarElDiagnostico(preparado);
    intentoDeO3(preparado, false, despues(INICIO, 3));
    preparado.ficheros.escribir(`contenido/borradores/${DOMINIO}.json`, new TextEncoder().encode('esto no es JSON'));
    expect(preparado.casos.ejecutarBucle(PETICION).ok).toBe(false);
  });
});
