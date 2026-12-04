import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import type { FormaDeSilueta, GrupoDeItems } from '../../../src/aplicacion/bucl/bucle.ts';
import {
  calibracionDelBucle,
  escenarioCalibracion,
  responderFilas,
  responderGrupo,
  siluetaConDibujo,
  siluetaDe,
} from '../soporte/calibracion.ts';
import type { ConfianzaYAciertos, Trazo } from '../soporte/calibracion.ts';
import { presente } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';

// Pasos de las siluetas de la calibración (CALI-4): pantalla 1, una silueta por objetivo y grupo de ítems.

// --- Datos de partida ------------------------------------------------------------------------------

function responderLosItems(
  grupo: GrupoDeItems,
  donde: { objetivo: string; total: number },
  dibujo: ConfianzaYAciertos,
): void {
  const actual = mundo();
  actual.preparar(() => {
    responderGrupo(actual, { ...dibujo, ...donde, grupo });
  });
}

Given(
  'que en {objetivo} (la persona )respondió {int} ítems no reservados, {confianza_y_aciertos}',
  (objetivo: string, total: number, dibujo: ConfianzaYAciertos) => {
    responderLosItems('practicados', { objetivo, total }, dibujo);
  },
);

Given(
  'que respondió {int} ítems reservados de {objetivo}, {confianza_y_aciertos}',
  (total: number, objetivo: string, dibujo: ConfianzaYAciertos) => {
    responderLosItems('reservados', { objetivo, total }, dibujo);
  },
);

Given('que no ha respondido ningún ítem de {objetivo}', (objetivo: string) => {
  assert.deepEqual(mundo().contenido().itemsDe(objetivo), [], `${objetivo} no debe tener ítems con intentos`);
});

Given('que en {objetivo} la persona respondió estos ítems:', (objetivo: string, tabla: DataTable) => {
  const actual = mundo();
  actual.preparar(() => {
    responderFilas(actual, tabla.hashes(), objetivo);
  });
});

// --- Lo que enseña la silueta ----------------------------------------------------------------------

/** Comprueba el contorno, el relleno y, si el paso lo dice, la frecuencia de una silueta. */
function comprobarSilueta(grupo: GrupoDeItems, objetivo: string, trazo: Trazo): void {
  const dibujo = siluetaConDibujo(mundo(), grupo, objetivo);
  assert.deepEqual(
    { contorno: dibujo.contorno, relleno: dibujo.relleno },
    { contorno: trazo.contorno, relleno: trazo.relleno },
  );
  if (trazo.frecuencia !== undefined) {
    assert.equal(dibujo.frecuencia, trazo.frecuencia);
  }
}

Then(
  '(el paso de calibración muestra )la silueta de {grupo_de_items} de {objetivo} con/tiene {trazo}',
  comprobarSilueta,
);

Then('el paso de calibración muestra para {grupo_de_items} de {objetivo} la silueta con {trazo}', comprobarSilueta);

Then(
  'el paso de calibración muestra la silueta de {grupo_de_items} de {objetivo}',
  (grupo: GrupoDeItems, objetivo: string) => {
    siluetaConDibujo(mundo(), grupo, objetivo);
  },
);

Then('ninguna silueta de {objetivo}', (objetivo: string) => {
  const siluetas = calibracionDelBucle(mundo()).siluetas.filter((silueta) => silueta.objetivo === objetivo);
  assert.deepEqual(siluetas, [], `El paso de calibración muestra ${String(siluetas.length)} siluetas de ${objetivo}`);
});

Then('ninguna silueta de {objetivo} junta ítems practicados y reservados', (objetivo: string) => {
  const siluetas = calibracionDelBucle(mundo()).siluetas.filter((silueta) => silueta.objetivo === objetivo);
  assert.deepEqual(siluetas.map((silueta) => silueta.grupo).sort(), ['practicados', 'reservados']);
  for (const silueta of siluetas) {
    assert.doesNotMatch(silueta.texto, /practicados.*(reservados|casos nuevos)|(reservados|casos nuevos).*practicados/);
  }
});

Then(
  '(el paso de calibración muestra )para {grupo_de_items} de {objetivo} solo el texto {texto}(, sin silueta)',
  (grupo: GrupoDeItems, objetivo: string, texto: string) => {
    const silueta = presente(siluetaDe(mundo(), grupo, objetivo), `el texto de ${grupo} de ${objetivo}`);
    assert.equal(silueta.dibujo, undefined, 'El grupo tiene silueta y no debería');
    assert.equal(silueta.texto, texto);
  },
);

Then('su frase es {texto}', (frase: string) => {
  const silueta = presente(escenarioCalibracion(mundo()).ultimaSilueta, 'una silueta de la que hablar');
  assert.equal(presente(silueta.dibujo, 'el dibujo de la silueta').frase, frase);
});

/** Lo que dibuja la silueta, dicho como lo dicen los escenarios. */
const FORMAS: readonly (readonly [string, FormaDeSilueta])[] = [
  ['el hueco entre el relleno y el contorno está vacío', 'contorno_sobresale'],
  ['el relleno llega justo al contorno', 'ajustada'],
  ['el relleno sobresale del contorno', 'relleno_sobresale'],
];

for (const [expresion, forma] of FORMAS) {
  Then(expresion, () => {
    const silueta = presente(escenarioCalibracion(mundo()).ultimaSilueta, 'una silueta de la que hablar');
    assert.equal(presente(silueta.dibujo, 'el dibujo de la silueta').forma, forma);
  });
}
