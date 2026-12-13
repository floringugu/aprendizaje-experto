import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { LineaDeParametro, ParametroAjustable } from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { ejecutarBucleSemanal } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { conAridad } from '../soporte/aridad.ts';
import { mundo } from '../soporte/mundo.ts';
import { PARAMETROS_AJUSTABLES, parametroDeHorizonte } from '../soporte/parametros-ajustables.ts';
import { modeloDePantalla } from '../soporte/pantalla-abierta.ts';
import {
  MENCION_DEL_AJUSTE,
  anotarPruebas,
  fijarValorActual,
  moverValorActual,
  seccionDeParametros,
} from '../soporte/planificador-parametros.ts';
import { repartirPruebas } from '../soporte/pruebas-para-mover.ts';
import { iniciarSesionDePractica } from '../soporte/sesion.ts';

// Pasos de PLAN-9: «Ajustes» enseña qué parámetro se ha movido, desde qué valor y con cuántos datos. El «Entonces ve {texto}»
// de PLAN-9.1 y PLAN-9.2 es el de CALI-7, que mira la sección de parámetros mientras el escenario diga que la persona la ve
// (`viendoParametros`). Lo que se mueve y las pruebas que lo justifican son «Dado» de la cola de preparación.

const RETENCION = 'retencion_objetivo_fsrs';
const MIRADAS = ['«Hoy»', 'la sesión de práctica', 'el bucle semanal'];
/** Lo que enseñaría una opción para ajustar un parámetro de medida: el nombre de su umbral. */
const UMBRAL_DE_MEDIDA = /umbral/i;

// --- PLAN-9.1: un valor movido ------------------------------------------------------------------------------------

Given(
  'que la persona movió la retención objetivo de FSRS de {decimal} a {decimal} el {fecha}',
  (desde: number, hasta: number, fecha: string) => {
    const actual = mundo();
    fijarValorActual(actual, { parametro: RETENCION, valor: desde });
    actual.planificador.movimientoPendiente = { parametro: RETENCION, hasta, fecha };
    actual.planificador.viendoParametros = true;
  },
);

Given(
  'que con {decimal} hubo {int} pruebas con un acierto del {fraccion}, con {decimal} hubo {int} con un {fraccion} y con {decimal} hubo {int} con un {fraccion}',
  conAridad(
    9,
    (
      ...[
        primero,
        pruebasPrimero,
        aciertoPrimero,
        segundo,
        pruebasSegundo,
        aciertoSegundo,
        tercero,
        pruebasTercero,
        aciertoTercero,
      ]: [number, number, number, number, number, number, number, number, number]
    ) => {
      const actual = mundo();
      const movimiento = presente(actual.planificador.movimientoPendiente, 'el movimiento que cuenta el escenario');
      const { parametro, hasta, fecha } = movimiento;
      actual.preparar(() => {
        anotarPruebas(actual, { parametro, valor: primero, pruebas: pruebasPrimero, acierto: aciertoPrimero });
        anotarPruebas(actual, { parametro, valor: segundo, pruebas: pruebasSegundo, acierto: aciertoSegundo });
        anotarPruebas(actual, { parametro, valor: tercero, pruebas: pruebasTercero, acierto: aciertoTercero });
        moverValorActual(actual, { parametro, hasta, fecha });
      });
    },
  ),
);

// --- PLAN-9.2: un valor sin mover ----------------------------------------------------------------------------------

Given(
  'que la fracción de {horizonte} no se ha movido y tiene {int} pruebas de retención repartidas entre sus tres valores',
  (horizonte: string, pruebas: number) => {
    const actual = mundo();
    const parametro = parametroDeHorizonte(horizonte);
    actual.planificador.viendoParametros = true;
    actual.preparar(() => {
      repartirPruebas(actual, { parametro, pruebas });
    });
  },
);

// --- PLAN-9.3: una persona sin datos --------------------------------------------------------------------------------

/** La línea de un parámetro tiene su título y su detalle. */
function esperarTextoEnLaLinea(linea: LineaDeParametro): void {
  assert.ok(linea.titulo.length > 0 && linea.detalle.length > 0, `${linea.parametro} no tiene texto en «Ajustes»`);
}

Then(
  've la fracción de 1 semana, la de 1 año, la retención objetivo de FSRS, los pasos por ajuste y los pesos de FSRS',
  () => {
    const { parametros, pesos } = seccionDeParametros(mundo());
    const esperados: readonly ParametroAjustable[] = PARAMETROS_AJUSTABLES;
    assert.deepEqual(
      parametros.map((linea) => linea.parametro),
      esperados,
      'Los parámetros que enseña «Ajustes»',
    );
    parametros.forEach(esperarTextoEnLaLinea);
    assert.equal(pesos.titulo, 'Pesos de FSRS', 'El título de los pesos');
  },
);

Then('ninguno aparece como movido', () => {
  const { parametros, pesos } = seccionDeParametros(mundo());
  const movidos = parametros.filter((linea) => linea.movido).map((linea) => linea.parametro);
  assert.deepEqual(movidos, [], 'Parámetros que «Ajustes» enseña como movidos');
  assert.equal(pesos.optimizacion, undefined, 'Los pesos de FSRS aparecen como movidos');
});

// --- PLAN-9.4: los parámetros de medida no se ajustan --------------------------------------------------------------

/** Los nombres de campo de lo que devuelve la aplicación, a cualquier profundidad. */
function clavesDe(valor: unknown): readonly string[] {
  const claves: string[] = [];
  JSON.stringify(valor, (clave, contenido: unknown) => {
    claves.push(clave);
    return contenido;
  });
  return claves;
}

Then(
  'no ve ninguna opción para ajustar el umbral de dominio, el de transferencia ni el de retirada de la ayuda',
  () => {
    const actual = mundo();
    const { parametros } = seccionDeParametros(actual);
    const esperados: readonly ParametroAjustable[] = PARAMETROS_AJUSTABLES;
    assert.deepEqual(
      parametros.map((linea) => linea.parametro),
      esperados,
      'Los parámetros que se pueden ajustar en «Ajustes»',
    );
    const textos = parametros.flatMap((linea) => [linea.parametro, linea.titulo, linea.detalle]);
    assert.ok(!textos.some((texto) => UMBRAL_DE_MEDIDA.test(texto)), '«Ajustes» ofrece ajustar un umbral');
    const campos = clavesDe(modeloDePantalla(actual, { nombre: 'ajustes' }));
    assert.ok(
      !campos.some((campo) => UMBRAL_DE_MEDIDA.test(campo)),
      'La pantalla «Ajustes» tiene una opción de umbral',
    );
  },
);

// --- PLAN-9.5: solo en «Ajustes» ----------------------------------------------------------------------------------------

Given(
  'que la persona movió la fracción de {horizonte} de {decimal} a {decimal}',
  (horizonte: string, desde: number, hasta: number) => {
    const actual = mundo();
    const parametro = parametroDeHorizonte(horizonte);
    fijarValorActual(actual, { parametro, valor: desde });
    actual.preparar(() => {
      moverValorActual(actual, { parametro, hasta });
    });
  },
);

When('abre la pantalla «Hoy», hace una sesión de práctica y se ejecuta el bucle semanal', () => {
  const actual = mundo();
  const hoy = modeloDePantalla(actual, { nombre: 'hoy' });
  const sesion = iniciarSesionDePractica(actual);
  ejecutarBucleSemanal(actual);
  actual.planificador.vistas.push(hoy, sesion, actual.bucle.resultado);
});

Then(
  'ni «Hoy», ni la sesión de práctica, ni ningún paso del bucle semanal mencionan el ajuste de los parámetros',
  () => {
    const { vistas } = mundo().planificador;
    assert.equal(vistas.length, MIRADAS.length, 'Faltan pantallas por mirar');
    vistas.forEach((vista, posicion) => {
      assert.doesNotMatch(JSON.stringify(vista), MENCION_DEL_AJUSTE, `${MIRADAS[posicion] ?? ''} menciona el ajuste`);
    });
  },
);
