import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { conAridad } from '../soporte/aridad.ts';
import { presente } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';
import { quitarNombreEIcono } from '../soporte/nombres-objetivos.ts';
import { DONDES, LECTORES_DE_PANTALLAS } from '../soporte/lectores-de-pantallas.ts';
import { comprobarLoQueDice, loQueDiceProgreso } from '../soporte/nombres-pantallas.ts';

// Pasos de PANT-14: toda pantalla nombra el objetivo por su nombre y nunca por su id, y un objetivo sin nombre se nombra por su
// instrucción recortada, con el icono «tema-general». Lo que se comprueba es lo que dicen los casos de uso (`soporte/nombres-pantallas.ts`).

Given('que {objetivo} no tiene nombre, ni icono, ni ninguna propuesta de nombre y de icono', (objetivo: string) => {
  const actual = mundo();
  quitarNombreEIcono(actual, objetivo);
  assert.equal(actual.material.propuestasDeNombre.length, 0, 'Ya hay una propuesta de nombre en el borrador');
});

// --- Lo que dice «Progreso» (PANT-14.2 y 14.3) ----------------------------------------------------------

Then(
  /^(la fila de|la parada y la fila de) (O\d+) dice «([^»]*)», con el icono «([^»]*)»$/u,
  conAridad(4, (...[donde, objetivo, texto, icono]: [string, string, string, string]) => {
    const actual = mundo();
    comprobarLoQueDice(actual, loQueDiceProgreso(actual, { donde, objetivo }), { texto, icono });
  }),
);

// --- Lo que dice cada pantalla (PANT-14.1 y la instrucción de PANT-14.2) -------------------------------

// Los «dónde» se enumeran: un `(.+) dice` también daría con el «no dice» de después.
const DONDE = new RegExp(`^(${DONDES.join('|')})(?: ([IO]\\d+))? dice «([^»]*)»(?:, con el icono «([^»]*)»)?$`, 'u');

Then(
  DONDE,
  conAridad(
    4,
    (...[donde, referencia, texto, icono]: [string, string | null | undefined, string, string | null | undefined]) => {
      const actual = mundo();
      const lector = presente(LECTORES_DE_PANTALLAS[donde], `el lector de «${donde}»`);
      const esperado = icono === undefined || icono === null ? { texto } : { texto, icono };
      comprobarLoQueDice(actual, lector(actual, referencia ?? undefined), esperado);
    },
  ),
);

// --- Lo que no dice ------------------------------------------------------------------------------------

Then('no dice {texto}', (texto: string) => {
  const dicho = presente(mundo().nombresEIconos.dicho, 'lo que dijo la pantalla');
  assert.ok(!dicho.includes(texto), `La pantalla dice «${texto}»`);
});
