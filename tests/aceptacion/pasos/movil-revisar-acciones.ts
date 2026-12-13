import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import {
  abrirRevisionDelMovil,
  piezaDeLaRevisionDelMovil,
  sincronizarYComprobarItemEnElMovil,
} from '../soporte/movil-revisar.ts';
import { mundo } from '../soporte/mundo.ts';

// Pasos de MOVI-10: las acciones que ofrece (o no) la revisión del móvil.

Then(
  'la revisión del borrador de {texto} en el móvil no ofrece aprobar, corregir ni descartar {item}',
  async (dominio: string, item: string) => {
    const { ficha } = await piezaDeLaRevisionDelMovil(mundo(), dominio, item);
    assert.deepEqual(ficha.acciones, []);
  },
);

Then('ofrece {texto}', (accion: string) => {
  assert.equal(accion, 'Deshacer');
  const revision = presente(mundo().movil.revisar.ultimaRevision, 'la revisión abierta en el móvil');
  assert.equal(revision.ofreceDeshacer, true);
});

Given('que la app sincronizó y el material del móvil tiene el ítem {item}', (item: string) => {
  const actual = mundo();
  actual.prepararAsincrono(() => sincronizarYComprobarItemEnElMovil(actual, item));
});

Then('la revisión del borrador de {texto} en el móvil no ofrece {texto}', async (dominio: string, accion: string) => {
  assert.equal(accion, 'Deshacer');
  const revision = await abrirRevisionDelMovil(mundo(), dominio);
  assert.equal(revision.ofreceDeshacer, false);
});
