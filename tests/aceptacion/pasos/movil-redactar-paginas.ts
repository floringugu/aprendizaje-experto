import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import { PERSONA_DEL_PC } from '../soporte/escenario-movil.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { paginasConHuecos } from '../soporte/pdf.ts';
import type { RangoDePaginas } from '../soporte/tipos-de-parametro.ts';

// Pasos de MOVI-9 sobre las páginas: lo redactado en el PC, las páginas sin texto y el aviso de la app.

function redactadoEnElPc(actual: Mundo, dominio: string, documento: string): string | undefined {
  const filas = aceptado(actual.aplicacion(PERSONA_DEL_PC).documentosDeMaterial({ dominio }));
  return presente(
    filas.find((fila) => fila.documento === documento),
    `la fila de «${documento}» en el material del PC`,
  ).redactado;
}

Then(
  'el material de {texto} del PC tiene redactadas de {texto} las páginas {rango_de_paginas}',
  (dominio: string, documento: string, rango: RangoDePaginas) => {
    assert.equal(redactadoEnElPc(mundo(), dominio, documento), `${String(rango.desde)}–${String(rango.hasta)}`);
  },
);

Given(
  'que el material de {texto} del PC no tiene redactada ninguna página de {texto}',
  (dominio: string, documento: string) => {
    const actual = mundo();
    actual.preparar(() => {
      assert.equal(redactadoEnElPc(actual, dominio, documento), undefined);
    });
  },
);

Given(
  'que las páginas {int} y {int} de {texto} no tienen texto',
  (primera: number, segunda: number, documento: string) => {
    const pdf = presente(mundo().movil.redactar.pdf, `el PDF «${documento}»`);
    assert.equal(pdf.nombre, documento);
    pdf.paginas = paginasConHuecos(pdf.totalPaginas, [primera, segunda]);
  },
);

Then('la app enseña junto a {texto} el aviso {texto}, como en MATE-1.7', async (documento: string, aviso: string) => {
  const app = await mundo().listoAsincrono();
  const mostrado = presente(app.avisoJuntoA(documento), `el aviso junto a «${documento}»`);
  assert.ok(mostrado.includes(aviso), `el aviso «${mostrado}» no incluye «${aviso}»`);
});
