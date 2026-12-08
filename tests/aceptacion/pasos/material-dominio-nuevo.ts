import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Fuente } from '../../../src/aplicacion/comun/contenido.ts';
import { presente } from '../soporte/comprobar.ts';
import {
  aprobadoEnDisco,
  borradorEnDisco,
  idsDeLaRevision,
  prepararApuntes,
  rutaDelContenido,
} from '../soporte/escenario-material.ts';
import { hoyAbierto } from '../soporte/pantalla-abierta.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { PaginaCitada } from '../soporte/tipos-de-parametro.ts';

// Pasos del primer borrador de un dominio sin nada aprobado (MATE-2.18): no hay contenido/<dominio>.json,
// la IA redacta un objetivo, la persona lo aprueba y el dominio sale en Hoy.

/** El objetivo que entrega la IA en MATE-2.1 cuando redacta «un objetivo». */
const OBJETIVO_REDACTADO = 'O4';

Given(
  'que el dominio {texto} no tiene contenido\\/nuevo.json y su material incluye {pagina_citada}',
  (dominio: string, citada: PaginaCitada) => {
    const actual = mundo();
    // El dominio no tiene contenido aprobado: no se crea en `contenidos`, que es lo que da `contenido/<dominio>.json`.
    assert.equal(actual.contenidos.has(dominio), false, `El escenario ya tiene contenido aprobado de «${dominio}»`);
    actual.dominio = dominio;
    // Sin objetivos aprobados no hay diagnóstico que hacer (abrir el dominio para estudiarlo se rechaza).
    actual.diagnosticoPrevio = false;
    prepararApuntes(actual, dominio, citada);
  },
);

function tieneElObjetivoConLaFuente(
  objetivos: readonly { readonly id: string; readonly fuente?: Fuente }[],
  fuente: Fuente,
) {
  return objetivos.some((objetivo) => objetivo.id === OBJETIVO_REDACTADO && isDeepStrictEqual(objetivo.fuente, fuente));
}

Then('contenido\\/borradores\\/nuevo.json tiene el objetivo con la fuente {fuente}', (fuente: Fuente) => {
  const actual = mundo();
  aceptado(presente(actual.material.redaccion, 'ningún borrador redactado'));
  assert.ok(
    tieneElObjetivoConLaFuente(borradorEnDisco(actual).objetivos, fuente),
    'El borrador no tiene el objetivo con esa fuente',
  );
});

Then('contenido\\/nuevo.json no existe', () => {
  const actual = mundo();
  assert.equal(actual.externos.ficheros.leer(rutaDelContenido(actual)), undefined, 'contenido/nuevo.json existe');
});

Then('la revisión enseña el objetivo, pendiente', () => {
  const revision = presente(mundo().material.revision, 'la revisión del material');
  assert.ok(idsDeLaRevision(revision).includes(OBJETIVO_REDACTADO), `${OBJETIVO_REDACTADO} no está en la revisión`);
});

When('la persona aprueba el objetivo', () => {
  const actual = mundo();
  aceptado(actual.aplicacion().aprobarPieza({ dominio: actual.dominio, pieza: OBJETIVO_REDACTADO }));
});

Then('contenido\\/nuevo.json tiene el objetivo con la fuente {fuente}', (fuente: Fuente) => {
  assert.ok(
    tieneElObjetivoConLaFuente(aprobadoEnDisco(mundo()).objetivos, fuente),
    'El contenido aprobado no tiene el objetivo con esa fuente',
  );
});

function dominiosEnHoy(): readonly string[] {
  return hoyAbierto(mundo()).dominios.map(({ dominio }) => dominio);
}

Then('Hoy enseña el dominio {texto}', (dominio: string) => {
  assert.ok(dominiosEnHoy().includes(dominio), `Hoy no enseña el dominio «${dominio}»`);
});

Then('Hoy no enseña el dominio {texto}', (dominio: string) => {
  assert.ok(!dominiosEnHoy().includes(dominio), `Hoy enseña el dominio «${dominio}»`);
});
