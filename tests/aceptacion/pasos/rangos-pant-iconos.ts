import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import { mundo } from '../soporte/mundo.ts';
import { filaConNombreDe, filasConNombre, insigniaEsperada } from '../soporte/rangos-pant.ts';

// Pasos del icono, la insignia y el nombre de cada objetivo en «Progreso» (PANT-11.8 y 11.9). Los de las paradas y las filas
// que no dependen del nombre están en rangos-pant.ts. Lo que se comprueba es lo que dice el caso de uso de «Progreso» de cada
// objetivo (`abrirPantalla`), no el HTML; los campos que lee son provisionales (`soporte/rangos-pant.ts`).

// --- La parada: icono, insignia, nombre y rango (PANT-11.8) ---------------------------------------------

Then(
  /^la parada de (O\d+) lleva el icono «([^»]*)» dentro del círculo y (.+)$/u,
  (objetivo: string, icono: string, insignia: string) => {
    const actual = mundo();
    actual.objetivoEnCurso = objetivo;
    const fila = filaConNombreDe(actual, objetivo);
    assert.equal(fila.icono, icono, `El icono de la parada de ${objetivo}`);
    const esperada = insigniaEsperada(insignia);
    assert.equal(fila.candado, esperada === 'candado', `El candado de la parada de ${objetivo}`);
    assert.deepEqual(fila.insignia, esperada === 'candado' ? undefined : esperada, `La insignia de ${objetivo}`);
  },
);

Then('al lado dice {texto} y {texto}', (nombre: string, rango: string) => {
  const actual = mundo();
  const fila = filaConNombreDe(actual, actual.objetivoEnCurso);
  assert.deepEqual({ nombre: fila.nombre, rango: fila.rango }, { nombre, rango });
});

// --- La lista: tres filas con su icono pequeño delante del nombre (PANT-11.9) --------------------------

Then('la lista tiene tres filas: {textos}, en ese orden', (nombres: string[]) => {
  assert.deepEqual(
    filasConNombre(mundo()).map((fila) => fila.nombre),
    nombres,
  );
});

Then('cada fila lleva el icono de su objetivo delante del nombre: {textos}', (iconos: string[]) => {
  assert.deepEqual(
    filasConNombre(mundo()).map((fila) => fila.icono),
    iconos,
  );
});

/** Todo lo que escribe «Progreso» para una persona: no el id del objetivo, que es un dato interno de la aplicación. */
function textosEscritos(): string[] {
  return filasConNombre(mundo()).flatMap((fila) =>
    [fila.nombre, fila.rango, fila.barra?.texto, fila.proximaPrueba].filter((texto) => texto !== undefined),
  );
}

Then(/^la pantalla no dice «O1», «O2» ni «O3»$/u, () => {
  const escritos = textosEscritos();
  assert.ok(escritos.length > 0, 'La pantalla no escribe nada');
  ['O1', 'O2', 'O3'].forEach((id) => {
    assert.ok(!escritos.some((texto) => texto.includes(id)), `La pantalla dice «${id}»`);
  });
});
