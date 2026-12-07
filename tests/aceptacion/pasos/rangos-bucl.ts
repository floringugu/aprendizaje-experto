import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { ejecutarBucleSemanal } from '../soporte/acciones.ts';
import {
  acertarComoBronce,
  dominarElDia,
  ejecutarHistoria,
  estadosDeLosObjetivos,
  eventosDeRango,
} from '../soporte/bucle.ts';
import { presente } from '../soporte/comprobar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { irAlDia } from '../soporte/rangos.ts';
import { MS_POR_DIA, soloFecha } from '../soporte/reloj.ts';

// Pasos de BUCL-4: el paso 1 dice cómo ha cambiado el rango de cada objetivo desde el bucle anterior.
// El rango de «entonces» no se guarda: los «Dado» dejan intentos, dominios y pruebas con sus fechas
// (`eventosDeRango`) y la aplicación lo calcula con los datos hasta la fecha del bucle anterior.

const FECHA = '(\\d{4}-\\d{2}-\\d{2})';
/** Cuántos días después del bucle anterior toca el siguiente (BUCL-1). */
const DIAS_HASTA_EL_SIGUIENTE_BUCLE = 7;
/** La sesión de BUCL-4.6 es dos días después del bucle anterior. */
const DIAS_HASTA_LA_SESION = 2;
/** Los rangos se miden con el acierto sobre 20 ítems por objetivo, como en MAST-9 a MAST-11. */
const ITEMS_POR_OBJETIVO = 20;
const MENCION_DE_RANGO = /\b(?:rango|Bronce|Plata|Oro|Diamante)\b|sube a|baja a|vuelve a|empieza en/;

function bucleActual(): NonNullable<Mundo['bucle']['resultado']> {
  return presente(mundo().bucle.resultado, 'el resultado del bucle semanal');
}

function cambiosDelPaso1(): Readonly<Record<string, string>> {
  return presente(bucleActual().resultados.cambiosDeRangoPorObjetivo, 'los cambios de rango del paso 1');
}

/** El contenido tiene que estar completo antes de que se abra la aplicación: no se puede dejar para la cola. */
function conItemsParaLosRangos(): Mundo {
  const actual = mundo();
  actual.contenido().asegurarItemsPorObjetivo(ITEMS_POR_OBJETIVO);
  return actual;
}

function antesDelEscenario(): NonNullable<Mundo['bucle']['rangosAntes']> {
  return presente(mundo().bucle.rangosAntes, 'cómo estaban los objetivos en el bucle anterior');
}

function sumarDiasA(fecha: string, dias: number): string {
  return soloFecha(new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * MS_POR_DIA));
}

// --- Cómo estaban y cómo están ----------------------------------------------------------------------

// Solo recuerda cómo estaban: los datos con sus fechas se dejan en el «Dado» de «ahora», que conoce los dos.
Given(
  new RegExp(`^que el último bucle semanal se ejecutó el ${FECHA} y entonces (O\\d+ estaba .+)$`),
  (fecha: string, texto: string) => {
    mundo().bucle.rangosAntes = { fecha, estados: estadosDeLosObjetivos(texto), conBucle: true };
  },
);

// El primer bucle compara con el final del diagnóstico, que ya fijó el reloj (BUCL-1.3).
Given(/^que entonces (O\d+) no tenía rango$/, (objetivo: string) => {
  const actual = mundo();
  actual.bucle.rangosAntes = {
    fecha: soloFecha(actual.reloj.ahora()),
    estados: { [objetivo]: 'sin rango' },
    conBucle: false,
  };
});

Given(new RegExp(`^que el ${FECHA} (O\\d+ (?:está|sigue) .+)$`), (fecha: string, texto: string) => {
  const actual = conItemsParaLosRangos();
  const antes = antesDelEscenario();
  const ahora = estadosDeLosObjetivos(texto);
  const eventos = Object.entries(ahora).flatMap(([objetivo, estado]) =>
    eventosDeRango(objetivo, {
      antes: antes.estados[objetivo] ?? 'sin rango',
      ahora: estado,
      fechaAntes: antes.fecha,
      fechaAhora: fecha,
    }),
  );
  actual.preparar(() => {
    ejecutarHistoria(actual, { eventos, fechaAntes: antes.fecha, conBucle: antes.conBucle });
    irAlDia(actual, fecha);
  });
});

// BUCL-4.3: entre los dos bucles el objetivo baja de Plata y la recupera; solo cuenta el de entonces frente al de ahora.
Given(
  new RegExp(`^que (O\\d+) volvió a Bronce II el ${FECHA} y a Plata el ${FECHA}$`),
  (objetivo: string, bajada: string, subida: string) => {
    const actual = conItemsParaLosRangos();
    const antes = antesDelEscenario();
    assert.equal(antes.estados[objetivo], 'Plata', `${objetivo} no estaba en Plata en el bucle anterior`);
    const eventos = eventosDeRango(objetivo, {
      antes: 'Plata',
      ahora: 'Plata',
      fechaAntes: antes.fecha,
      fechaAhora: subida,
    });
    actual.preparar(() => {
      ejecutarHistoria(actual, { eventos, fechaAntes: antes.fecha, conBucle: antes.conBucle });
      acertarComoBronce(actual, { objetivo, fecha: bajada, estado: 'Bronce II' });
      dominarElDia(actual, { objetivo, fecha: subida });
    });
  },
);

// BUCL-4.6: pasa a Plata dentro de una sesión de práctica, y desde su comienzo se recogen los avisos.
Given(
  /^que durante una sesión de práctica (O\d+) pasa de «([^»]+)» a «([^»]+)»$/,
  (objetivo: string, antes: string, ahora: string) => {
    const actual = conItemsParaLosRangos();
    const fechaAntes = '2026-03-02';
    const fechaDeLaSesion = sumarDiasA(fechaAntes, DIAS_HASTA_LA_SESION);
    actual.bucle.rangosAntes = { fecha: fechaAntes, estados: { [objetivo]: antes }, conBucle: true };
    actual.preparar(() => {
      ejecutarHistoria(actual, {
        eventos: eventosDeRango(objetivo, { antes, ahora, fechaAntes, fechaAhora: fechaDeLaSesion }),
        fechaAntes,
        conBucle: true,
        alEmpezarLoNuevo: () => {
          irAlDia(actual, fechaDeLaSesion);
          actual.sesion = aceptado(
            actual.listo().iniciarSesion({ dominio: actual.dominio, tipo: 'practica', objetivo }),
          );
          actual.bucle.avisos.length = 0;
        },
      });
    });
  },
);

// --- Lo que hace la persona -------------------------------------------------------------------------

When(new RegExp(`^se ejecuta el bucle semanal el ${FECHA}$`), (fecha: string) => {
  const actual = mundo();
  actual.listo();
  irAlDia(actual, fecha);
  ejecutarBucleSemanal(actual);
});

When('la persona termina la sesión', () => {
  const actual = mundo();
  actual.ultimoResultado = actual.listo().terminarSesion({ dominio: actual.dominio });
});

// --- Lo que dice el paso 1 --------------------------------------------------------------------------

Then(/^el paso 1 dice «([^»]+)» junto al acierto de (O\d+)$/, (texto: string, objetivo: string) => {
  assert.equal(cambiosDelPaso1()[objetivo], texto, `Cambio de rango de ${objetivo} en el paso 1`);
});

Then(/^el paso 1 muestra el acierto de (O\d+) sin ningún cambio de rango$/, (objetivo: string) => {
  assert.equal(cambiosDelPaso1()[objetivo], undefined, `Cambio de rango de ${objetivo} en el paso 1`);
});

Then('los pasos 2, 3, 4 y 5 no dicen nada de cambios de rango', () => {
  const { calibracion, ajustes, repasos, revisionPlan } = bucleActual();
  assert.doesNotMatch(JSON.stringify({ calibracion, ajustes, repasos, revisionPlan }), MENCION_DE_RANGO);
});

Then('la aplicación no le dice nada de un cambio de rango ni de nivel', () => {
  const actual = mundo();
  const dicho = JSON.stringify({ final: actual.ultimoResultado, durante: actual.bucle.avisos, sesion: actual.sesion });
  assert.doesNotMatch(dicho, MENCION_DE_RANGO);
});

Then(
  /^el paso 1 del siguiente bucle semanal dice «([^»]+)» junto al acierto de (O\d+)$/,
  (texto: string, objetivo: string) => {
    const actual = mundo();
    const { fecha } = antesDelEscenario();
    irAlDia(actual, sumarDiasA(fecha, DIAS_HASTA_EL_SIGUIENTE_BUCLE));
    ejecutarBucleSemanal(actual);
    assert.equal(cambiosDelPaso1()[objetivo], texto, `Cambio de rango de ${objetivo} en el paso 1`);
  },
);
