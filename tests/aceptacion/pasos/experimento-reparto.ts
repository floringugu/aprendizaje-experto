import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ItemDelExperimento, Mitad } from '../../../src/aplicacion/cali/experimento.ts';
import { presente } from '../soporte/comprobar.ts';
import { OBJETIVO, pedirEtapa, plan } from '../soporte/experimento.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';

// Pasos de CALI-8.4, CALI-8.6 y CALI-8.7: cómo reparte la aplicación los ítems entre las dos mitades y qué ítems no
// entran. Lo que devuelve `repartirItems` se guarda en `plan.repartos`, y los «Entonces» leen el último.

const MITADES: readonly Mitad[] = ['releida', 'recuperada'];
const TIPOS_DE_ITEM = ['hecho', 'problema'] as const;

function aTipo(texto: string): (typeof TIPOS_DE_ITEM)[number] {
  return presente(
    TIPOS_DE_ITEM.find((candidato) => candidato === texto),
    `ningún tipo de ítem llamado «${texto}»`,
  );
}

function ultimoReparto(): readonly ItemDelExperimento[] {
  return presente(plan(mundo()).repartos.at(-1), 'el reparto de los ítems');
}

function deLaMitad(reparto: readonly ItemDelExperimento[], mitad: Mitad): string[] {
  return reparto.filter((item) => item.mitad === mitad).map((item) => item.item);
}

/** Crea los ítems de O2 de cada tipo y los apunta como los elegidos para el experimento. */
function elegirItems(tipos: readonly (readonly [number, string])[]): void {
  const contenido = mundo().contenido();
  tipos.forEach(([cantidad, tipo]) => {
    contenido.agregarItems(OBJETIVO, cantidad, { tipo: aTipo(tipo) });
  });
  plan(mundo()).elegidos = contenido.itemsDe(OBJETIVO).map((item) => ({ item: item.id, tipo: item.tipo }));
}

Given(
  'que los 20 ítems elegidos de O2 son {int} de tipo «hecho» y {int} de tipo «problema»',
  (hechos: number, problemas: number) => {
    elegirItems([
      [hechos, 'hecho'],
      [problemas, 'problema'],
    ]);
  },
);

Given('los mismos {int} ítems elegidos de O2', (total: number) => {
  elegirItems([[total, 'hecho']]);
});

/** La aplicación reparte los ítems elegidos, una vez por semilla. */
function repartirConSemillas(semillas: readonly number[]): void {
  const actual = mundo();
  const items = plan(actual).elegidos;
  actual.listo();
  semillas.forEach((semilla) => {
    plan(actual).repartos.push(aceptado(actual.aplicacion().repartirItems({ items, semilla })));
  });
}

When('la aplicación los reparte en la mitad releída y la mitad recuperada', () => {
  repartirConSemillas([1]);
});

When('la aplicación los reparte dos veces, con el azar fijado de dos maneras distintas', () => {
  repartirConSemillas([1, 2]);
});

Then('cada mitad tiene {int} ítems y ningún ítem está en las dos', (porMitad: number) => {
  const reparto = ultimoReparto();
  MITADES.forEach((mitad) => {
    assert.equal(deLaMitad(reparto, mitad).length, porMitad, `La mitad ${mitad} no tiene ${String(porMitad)} ítems`);
  });
  const ids = reparto.map((item) => item.item);
  assert.equal(new Set(ids).size, ids.length, 'Hay ítems en las dos mitades');
  const elegidos = plan(mundo()).elegidos.map((elegido) => elegido.item);
  assert.deepEqual([...ids].sort(), elegidos.sort(), 'El reparto no tiene los ítems elegidos');
});

/** Entre las dos mitades, los ítems del tipo se diferencian en `maximo` como máximo. */
function seDiferencianEn(maximo: number, tipo: string): void {
  const reparto = ultimoReparto();
  const delTipo = plan(mundo())
    .elegidos.filter((elegido) => elegido.tipo === tipo)
    .map((elegido) => elegido.item);
  const [releida = 0, recuperada = 0] = MITADES.map(
    (mitad) => deLaMitad(reparto, mitad).filter((id) => delTipo.includes(id)).length,
  );
  assert.ok(
    Math.abs(releida - recuperada) <= maximo,
    `Las mitades se diferencian en más de ${String(maximo)} ítems de tipo ${tipo}: ${String(releida)} y ${String(recuperada)}`,
  );
}

Then('las dos mitades se diferencian en {int} ítems de tipo {texto} como máximo', seDiferencianEn);

Then('en {int} ítems de tipo {texto} como máximo', seDiferencianEn);

Then('la mitad releída no es la misma en los dos repartos', () => {
  const repartos = plan(mundo()).repartos;
  assert.equal(repartos.length, 2, 'No hay dos repartos');
  const [primero, segundo] = repartos.map((reparto) => deLaMitad(reparto, 'releida').sort().join(','));
  assert.notEqual(primero, segundo, 'Con dos semillas distintas sale la misma mitad releída');
});

// CALI-8.7: el «Cuando» es el de `experimento.ts`.

Given('que {item} de O2 se presentó en el estudio de un experimento anterior', (item: string) => {
  const datos = plan(mundo());
  datos.lugares.set(item, 'cualquiera');
  datos.anterior = true;
  pedirEtapa(mundo(), 'terminado');
});

Then('{item} no está entre los ítems del experimento', (item: string) => {
  assert.ok(!ultimoReparto().some((elegido) => elegido.item === item), `${item} está en el experimento`);
});
