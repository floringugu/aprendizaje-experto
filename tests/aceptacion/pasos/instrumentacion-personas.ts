import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { filasDeLasDos, verLaPantallaYAbrirLasTarjetas } from '../soporte/calibracion.ts';
import { mundo } from '../soporte/mundo.ts';

// Pasos de INST-4: enseñar una pantalla y abrir una tarjeta solo añaden filas a los dos CSV de calibración.
// Los de las dos personas del escenario (mismos intentos, una sin ver las pantallas) son los de CALI-3.

// Es la misma historia que en CALI-3.2: la primera ve la pantalla y abre todas sus tarjetas, y la otra no las ve.
Given('una vio las pantallas de calibración y abrió todas sus tarjetas y la otra no las vio', () => {
  const actual = mundo();
  actual.preparar(() => {
    verLaPantallaYAbrirLasTarjetas(actual);
  });
});

// «a.csv, b.csv y c.csv» → los tres nombres
function ficherosDe(lista: string): string[] {
  return lista.split(/, | y /);
}

// Un fichero puede quedar vacío en las dos (cambios_ayuda.csv): lo que se exige es que sean iguales, y que
// entre todos haya filas con que compararlas.
Then(/^sus (.+) tienen las mismas filas$/, (lista: string) => {
  const actual = mundo();
  const ficheros = ficherosDe(lista).map((fichero) => ({ fichero, filas: filasDeLasDos(actual, fichero) }));
  for (const { fichero, filas } of ficheros) {
    assert.deepEqual(filas[0], filas[1], `${fichero} de las dos personas no tiene las mismas filas`);
  }
  assert.ok(
    ficheros.some(({ filas }) => (filas[0]?.length ?? 0) > 0),
    'Ninguno de los ficheros tiene filas',
  );
});

Then('{fichero} y {fichero} tienen filas distintas', (primero: string, segundo: string) => {
  const actual = mundo();
  for (const fichero of [primero, segundo]) {
    const [deLaPrimera = [], deLaSegunda = []] = filasDeLasDos(actual, fichero);
    assert.ok(deLaPrimera.length > 0, `${fichero} de quien vio las pantallas no tiene ninguna fila`);
    assert.notDeepEqual(deLaPrimera, deLaSegunda, `${fichero} de las dos personas tiene las mismas filas`);
  }
});
