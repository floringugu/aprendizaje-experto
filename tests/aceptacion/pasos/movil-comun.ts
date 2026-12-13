import assert from 'node:assert/strict';
import { Before, Given, Then, When } from '@cucumber/cucumber';
import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import { peticionesDeLaNube, publicarElMaterial, servicioDe } from '../soporte/movil-nube.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';

// Lo común de los pasos de MOVI (la app del móvil): quién es cada app, la cuenta, el material del móvil, el servicio del PC, la
// conexión y abrir la app. La persona 0 es el móvil y el PC es la persona 1 (`soporte/escenario-movil.ts`). Cada área de MOVI
// (cola, sincronizar, avisos, redactar, revisar y reglas) tiene su fichero `movil-<tema>.ts`.

Before({ tags: '@MOVI' }, function (this: Mundo) {
  this.movil.activo = true;
  this.pantallas.persistente = true;
});

/** Los contenidos aprobados del PC en este momento, para que el móvil los recoja como estaban. */
function materialDelPc(actual: Mundo): ReadonlyMap<string, ContenidoDominio> {
  return new Map([...actual.contenidos].map(([dominio, contenido]) => [dominio, contenido.toContenido()]));
}

// --- la cuenta y el material del móvil ---
Given('que la app entró con la cuenta del dueño', function () {
  // El móvil entra con la cuenta del dueño al abrirse: no hace falta preparar nada más.
});

Given('que la app entró con la cuenta del dueño y nunca ha recogido material', function (this: Mundo) {
  this.diagnosticoPrevio = false;
  this.movil.quitarElMaterial([...this.contenidos.keys()]);
});

Given('que la app acaba de entrar con la cuenta del dueño en un móvil sin progreso', function (this: Mundo) {
  this.diagnosticoPrevio = false;
});

Given('que el móvil no tiene material', function (this: Mundo) {
  this.diagnosticoPrevio = false;
  this.movil.quitarElMaterial([...this.contenidos.keys()]);
});

Given('que la app recogió el material de {texto}', function (this: Mundo) {
  this.preparar(() => {
    this.movil.congelarElMaterial(materialDelPc(this));
  });
});

Given('que la app recogió el material de {texto} y tiene el progreso de la persona', function (this: Mundo) {
  this.preparar(() => {
    this.movil.congelarElMaterial(materialDelPc(this));
  });
});

// --- el servicio del PC ---
Given('que el servicio del PC está apagado', function () {
  // El servicio no está en marcha hasta que un paso lo arranca: lo que llegue a la cola espera.
});

Given('que el servicio del PC está apagado y la web del PC está en marcha', function () {
  // «PC apagado» es solo el servicio: la web del PC no interviene en la nube.
});

Given('que el servicio del PC está en marcha', function (this: Mundo) {
  this.prepararAsincrono(() => servicioDe(this).arrancar());
});

Given('que el servicio del PC publicó el material de {texto}', function (this: Mundo, dominio: string) {
  this.prepararAsincrono(() => publicarElMaterial(this, dominio));
});

Given('que el servicio del PC publicó el material de {texto} y después se apagó', function (this: Mundo, dominio: string) {
  this.prepararAsincrono(() => publicarElMaterial(this, dominio));
});

When('el servicio del PC arranca', async function (this: Mundo) {
  await this.listoAsincrono();
  const servicio = servicioDe(this);
  await servicio.arrancar();
  await servicio.esperarAReposo();
});

Then('el servicio del PC no pide nada a la IA del PC', function (this: Mundo) {
  assert.equal(this.externos.iaDeExamenes.peticionesDeCorreccion.length, 0, 'el servicio pidió una corrección a la IA');
  assert.equal(this.externos.ia.peticiones.length, 0, 'el servicio pidió una redacción a la IA');
});

// --- la conexión con la nube ---
Given('que no hay conexión con la nube', function (this: Mundo) {
  this.preparar(() => {
    this.movil.clienteDelMovil.desconectar();
  });
});

Given('que hay conexión con la nube', function (this: Mundo) {
  this.preparar(() => {
    this.movil.clienteDelMovil.conectar();
  });
});

When('vuelve la conexión', async function (this: Mundo) {
  const app = await this.listoAsincrono();
  this.movil.clienteDelMovil.conectar();
  await app.alVolverLaConexion();
  await this.movil.servicio?.esperarAReposo();
});

// --- abrir la app ---
async function abrirLaAppDelMovil(actual: Mundo): Promise<void> {
  await actual.listoAsincrono();
  await actual.reabrirElMovil().alAbrirLaApp();
}

When('abre la app', async function () {
  await abrirLaAppDelMovil(mundo());
});

When('la persona abre la app', async function () {
  await abrirLaAppDelMovil(mundo());
});

When('se cierra la app y se abre otra vez', async function (this: Mundo) {
  await this.listoAsincrono();
  this.reabrirElMovil();
});

// --- lo común de la cola y la nube ---
Then('la cola de la IA no tiene ninguna petición', async function (this: Mundo) {
  await this.listoAsincrono();
  assert.deepEqual(await peticionesDeLaNube(this), [], 'la cola de la IA tiene peticiones');
});

Then('la nube no tiene ningún trozo de {texto}', async function (this: Mundo) {
  await this.listoAsincrono();
  assert.deepEqual(await this.movil.vista.trozos(), [], 'la nube tiene trozos de PDF');
});
