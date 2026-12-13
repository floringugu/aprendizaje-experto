import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { aprobadoEnDisco } from '../soporte/escenario-material.ts';
import { apagarElServicio, arrancarElServicio } from '../soporte/movil-nube.ts';
import { decidirRevisionEnElMovil } from '../soporte/movil-revisar.ts';
import { mundo } from '../soporte/mundo.ts';

// Pasos de MOVI-10: el servicio del PC aplica una aprobación una sola vez aunque se apague antes de dejar su resultado.

Given(
  'que el servicio del PC aplicó la aprobación de {item} que pidió el móvil y se apagó antes de dejar su resultado',
  (item: string) => {
    const actual = mundo();
    actual.prepararAsincrono(async () => {
      await decidirRevisionEnElMovil(actual, { tipo: 'aprobar', pieza: item });
      actual.movil.clienteDelServicio.cortarTras(0);
      const servicio = await arrancarElServicio(actual);
      await servicio.esperarAReposo();
      await apagarElServicio(actual);
      actual.movil.clienteDelServicio.perderLoNoEnviadoYReconectar();
      actual.movil.servicio = undefined;
    });
  },
);

Then('contenido\\/ficticio.json tiene {item} una sola vez', (item: string) => {
  const apariciones = aprobadoEnDisco(mundo()).items.filter((candidato) => candidato.id === item);
  assert.equal(apariciones.length, 1, `apariciones de ${item} en contenido/ficticio.json`);
});
