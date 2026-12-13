import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import { aprobadoEnDisco } from '../soporte/escenario-material.ts';
import { servicioDe } from '../soporte/movil-nube.ts';
import {
  APUNTES,
  abrirRevisionDelMovil,
  decidirRevisionEnElMovil,
  estadoRevisar,
  sincronizarYComprobarItemEnElMovil,
} from '../soporte/movil-revisar.ts';
import { mundo } from '../soporte/mundo.ts';

// Pasos de MOVI-10 (continuación): los avisos de los problemas reservados, la idempotencia del servicio y lo que ofrece la revisión.

// --- MOVI-10.12 a 10.15: avisos de reservados, idempotencia del servicio y acciones que ofrece la revisión ---
Given('que {categoria} es de un grupo de parecidas', (categoria: string) => {
  mundo()
    .contenido()
    .fijarCategorias([{ id: categoria, descripcion: `Descripción de ${categoria}`, grupo_parecidas: 'G1' }]);
});

Given(
  'que contenido\\/ficticio.json tenía en {objetivo} un problema de {categoria}, sin reservar, cuando el PC redactó {texto}',
  (objetivo: string, categoria: string, documento: string) => {
    assert.equal(documento, APUNTES);
    mundo().contenido().agregarItem({ id: 'I1', objetivo, tipo: 'problema', categoria, reservado: false });
  },
);

Given('que {item} es un problema de {categoria}, marcado como reservado', (item: string, categoria: string) => {
  const estado = estadoRevisar(mundo());
  estado.itemsDelBorrador = estado.itemsDelBorrador.map((pendiente) =>
    pendiente.id === item ? { ...pendiente, tipo: 'problema', categoria, reservado: true } : pendiente,
  );
});

Then('bajo {objetivo} ya no ve ningún aviso de problemas reservados', async (objetivo: string) => {
  const actual = mundo();
  const revision = await abrirRevisionDelMovil(actual, actual.dominio);
  assert.deepEqual(
    revision.avisos.filter((aviso) => aviso.objetivo === objetivo),
    [],
  );
});

Given(
  'que el servicio del PC aplicó la aprobación de {item} que pidió el móvil y se apagó antes de dejar su resultado',
  (item: string) => {
    const actual = mundo();
    actual.prepararAsincrono(async () => {
      await decidirRevisionEnElMovil(actual, { decision: 'aprobar', item });
      const servicio = servicioDe(actual);
      actual.movil.clienteDelServicio.cortarTras(0);
      await servicio.arrancar();
      await servicio.esperarAReposo();
      await servicio.apagar();
      actual.movil.clienteDelServicio.perderLoNoEnviadoYReconectar();
      actual.movil.servicio = undefined;
    });
  },
);

Then('contenido\\/ficticio.json tiene {item} una sola vez', (item: string) => {
  const apariciones = aprobadoEnDisco(mundo()).items.filter((candidato) => candidato.id === item);
  assert.equal(apariciones.length, 1, `apariciones de ${item} en contenido/ficticio.json`);
});

Then(
  'la revisión del borrador de {texto} en el móvil no ofrece aprobar, corregir ni descartar {item}',
  async (dominio: string, item: string) => {
    const revision = await abrirRevisionDelMovil(mundo(), dominio);
    const pieza = presente(
      revision.piezas.find((candidata) => candidata.id === item),
      `${item} en la revisión`,
    );
    const prohibidas = pieza.acciones.filter((accion) => ['aprobar', 'corregir', 'descartar'].includes(accion));
    assert.deepEqual(prohibidas, []);
  },
);

Then('ofrece {texto}', (accion: string) => {
  assert.equal(accion, 'Deshacer');
  const revision = presente(estadoRevisar(mundo()).ultimaRevision, 'la revisión abierta en el móvil');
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
