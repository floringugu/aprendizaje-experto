import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { APUNTES } from '../soporte/escenario-material.ts';
import { abrirRevisionDelMovil } from '../soporte/movil-revisar.ts';
import { mundo } from '../soporte/mundo.ts';

// Pasos de MOVI-10.12: los avisos de los problemas reservados en la revisión del móvil.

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
  const estado = mundo().movil.revisar;
  estado.itemsDelBorrador = estado.itemsDelBorrador.map((pendiente) =>
    pendiente.id === item ? { ...pendiente, tipo: 'problema', categoria, reservado: true } : pendiente,
  );
});

Then('bajo {objetivo} ya no ve ningún aviso de problemas reservados', async (objetivo: string) => {
  const actual = mundo();
  const revision = await abrirRevisionDelMovil(actual, actual.dominio);
  assert.deepEqual(
    revision.avisos.filter((aviso) => 'objetivo' in aviso && aviso.objetivo === objetivo),
    [],
  );
});
