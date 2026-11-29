import assert from 'node:assert/strict';
import { Given, When } from '@cucumber/cucumber';
import { exportarTexto } from '../soporte/csv.ts';
import { OBJETIVO, avanzarHasta, estudiarPresentacion, pedirEtapa, plan } from '../soporte/experimento.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { soloFecha } from '../soporte/reloj.ts';

// Pasos del experimento de releer frente a recuperar en los CSV (INST-1.8, INST-1.9). Usan el plan del
// experimento de `soporte/experimento.ts`: los «Dado» anotan dónde está cada ítem y cuánto se estudió, y un
// solo `preparar` lo ejecuta por etapas.

const MS_POR_SEGUNDO = 1000;
const MS_POR_PRESENTACION = 1000;
const ITEMS_POR_MITAD_DE_LA_FILA = 1;

// --- INST-1.8: un ítem de la mitad releída no genera ninguna fila en respuestas.csv --------------------------

Given(
  'que {item} está en la mitad releída de un experimento en curso e {item}, en la recuperada',
  (releido: string, recuperado: string) => {
    plan(mundo()).lugares.set(releido, 'releida');
    plan(mundo()).lugares.set(recuperado, 'recuperada');
    pedirEtapa(mundo(), 'empezado');
  },
);

// Solo la primera pasada: cada ítem del experimento se presenta una vez.
When('la persona estudia una pasada del experimento y exporta respuestas.csv', () => {
  const actual = mundo();
  avanzarHasta(actual, 'empezado');
  const estudio = aceptado(actual.aplicacion().consultarEstudio({ dominio: actual.dominio }));
  plan(actual).estudio = estudio;
  estudio.presentaciones
    .filter((presentacion) => presentacion.pasada === 1)
    .forEach(({ item, mitad }) => {
      estudiarPresentacion(actual, { item, mitad, ms: MS_POR_PRESENTACION });
    });
  exportarTexto(actual, 'respuestas.csv');
});

// --- INST-1.9: cada ítem del experimento ocupa una fila al terminar el estudio -----------------------------

// El experimento de la fila tiene solo I1 e I2, un ítem por mitad. El estudio acaba en el instante dicho: como
// el reloj solo avanza, empieza tanto antes como dure (los dos «Dado» siguientes dicen cuánto).
Given('que el estudio de un experimento en {objetivo} terminó el {instante}', (objetivo: string, fin: Date) => {
  const actual = mundo();
  assert.equal(objetivo, OBJETIVO, 'El experimento es del objetivo O2');
  actual.establecerParametro('experimento_items_por_mitad', ITEMS_POR_MITAD_DE_LA_FILA);
  const datos = plan(actual);
  datos.fecha = soloFecha(fin);
  actual.preparar(() => {
    const segundos = datos.segundosDeEstudio.releida + datos.segundosDeEstudio.recuperada;
    actual.reloj.fijar(new Date(fin.getTime() - Math.round(segundos * MS_POR_SEGUNDO)));
  });
  pedirEtapa(actual, 'estudiado');
});

Given('que {item} está en la mitad releída y se vio {decimal} segundos en total', (item: string, segundos: number) => {
  plan(mundo()).lugares.set(item, 'releida');
  plan(mundo()).segundosDeEstudio.releida = segundos;
  pedirEtapa(mundo(), 'empezado');
});

Given(
  'que {item} está en la mitad recuperada y se estudió {int} segundos en total',
  (item: string, segundos: number) => {
    plan(mundo()).lugares.set(item, 'recuperada');
    plan(mundo()).segundosDeEstudio.recuperada = segundos;
    pedirEtapa(mundo(), 'empezado');
  },
);
