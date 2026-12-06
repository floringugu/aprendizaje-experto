import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import {
  ajustes,
  anotarPersonales,
  coloresGuardados,
  esperarRechazo,
  guardarTemaAceptado,
  opcion,
  personales,
  temaDeFabrica,
  ultimoNombre,
} from '../soporte/acciones-de-temas.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';

// Pasos de borrar y renombrar temas personales y del tope de temas (PANT-8). Qué tema se borra o se renombra lo dice el feature,
// o el último con el que trabajó la persona.

// --- Borrar -----------------------------------------------------------------------------------------

/** Borra un tema personal desde Ajustes y recuerda cuántos había y qué modo estaba elegido. */
function borrar(nombre: string): void {
  const temas = mundo().temas;
  mundo().listo();
  temas.modoAntes = ajustes().preferencias.tema;
  anotarPersonales();
  const resultado = mundo().listo().borrarTemaPersonal({ nombre });
  temas.ultimo = resultado;
  aceptado(resultado);
}

When('borra {texto} desde Ajustes', borrar);

When('borra uno y guarda un tema personal nuevo', () => {
  const [primero] = personales();
  borrar(primero?.nombre ?? 'ningún tema personal que borrar');
  guardarTemaAceptado('Tema nuevo', temaDeFabrica('Mar'));
});

Then('{texto} ya no está en el selector de tema', (nombre: string) => {
  assert.equal(
    personales().find((tema) => tema.nombre === nombre),
    undefined,
    `«${nombre}» sigue en el selector de tema`,
  );
});

Then('{texto} sigue con sus colores', (nombre: string) => {
  assert.deepEqual(opcion(nombre).colores, coloresGuardados(nombre));
});

Then('el modo no cambia', () => {
  assert.equal(ajustes().preferencias.tema, mundo().temas.modoAntes);
});

// --- Renombrar --------------------------------------------------------------------------------------

/** Pide renombrar un tema personal; si la aplicación acepta, ese pasa a ser el tema con el que se trabaja. */
function renombrar(nombre: string, nuevoNombre: string): void {
  const temas = mundo().temas;
  const resultado = mundo().listo().renombrarTemaPersonal({ nombre, nuevoNombre });
  temas.ultimo = resultado;
  if (resultado.ok) {
    temas.ultimoNombre = nuevoNombre;
  }
}

When('lo renombra a {texto}', (nuevoNombre: string) => {
  mundo().listo();
  renombrar(ultimoNombre(), nuevoNombre);
  assert.equal(mundo().temas.ultimo?.ok, true, `La aplicación no renombró el tema a «${nuevoNombre}»`);
});

When('renombra {texto} a {texto}', renombrar);

When('lo renombra dejando el nombre vacío', () => {
  mundo().listo();
  renombrar(ultimoNombre(), '');
});

Then('{texto} aparece en el selector de tema y {texto} ya no', (nuevo: string, viejo: string) => {
  assert.equal(opcion(nuevo).personal, true);
  assert.equal(
    personales().find((tema) => tema.nombre === viejo),
    undefined,
    `«${viejo}» sigue en el selector de tema`,
  );
});

Then('{texto} tiene los mismos colores que tenía {texto}, en claro y en oscuro', (nuevo: string, viejo: string) => {
  assert.deepEqual(opcion(nuevo).colores, coloresGuardados(viejo));
});

Then('{texto} conserva su nombre', (nombre: string) => {
  assert.equal(opcion(nombre).personal, true);
});

// --- Los temas base y el tope de temas --------------------------------------------------------------

Then(/^no puede borrar ni renombrar («.+»)$/u, (lista: string) => {
  const app = mundo().listo();
  const nombres = [...lista.matchAll(/«([^»]*)»/gu)].map((texto) => texto[1] ?? '');
  assert.equal(nombres.length, 4);
  nombres.forEach((nombre) => {
    const base = opcion(nombre);
    assert.deepEqual(
      [base.puedeBorrarse, base.puedeRenombrarse],
      [false, false],
      `Ajustes deja tocar el tema «${nombre}»`,
    );
    const alBorrar = app.borrarTemaPersonal({ nombre });
    const alRenombrar = app.renombrarTemaPersonal({ nombre, nuevoNombre: `${nombre} con otro nombre` });
    assert.deepEqual(
      [
        alBorrar.ok,
        alBorrar.ok ? undefined : alBorrar.causa,
        alRenombrar.ok,
        alRenombrar.ok ? undefined : alRenombrar.causa,
      ],
      [false, 'tema_base', false, 'tema_base'],
    );
  });
});

Then('la aplicación dice que ya tiene el máximo de temas personales y que borre alguno', () => {
  esperarRechazo('maximo_de_temas');
});

function hayTemasPersonales(cuantos: number): void {
  assert.equal(personales().length, cuantos);
}

Then('sigue habiendo {int} temas personales', hayTemasPersonales);

Then('hay {int} temas personales', hayTemasPersonales);
