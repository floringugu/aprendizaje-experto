import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { conAridad } from '../soporte/aridad.ts';
import { presente } from '../soporte/comprobar.ts';
import type { PropuestaDeNombreDelBorrador } from '../soporte/escenario-nombres-iconos.ts';
import { mundo } from '../soporte/mundo.ts';
import {
  comprobarNombreEIcono,
  ICONO,
  NOMBRE,
  dejarObjetivoPendiente,
  dejarPropuesta,
  dejarSinNombre,
  esperarPedido,
  nombreDeLongitud,
  propuestasEnElBorrador,
  proponer,
  sugerirAlPendiente,
} from '../soporte/nombres-iconos.ts';

// Pasos de MATE-10 sobre el borrador: los «Dado» de objetivos pendientes y propuestas, y lo que propone la IA
// para un objetivo aprobado. Los demás están en `material-nombres-iconos.ts`.

// --- Los «Dado»: objetivos pendientes y propuestas en el borrador, y objetivos aprobados sin nombre ------

Given(
  'que contenido\\/borradores\\/ficticio.json tiene el objetivo {objetivo}, pendiente, con el nombre {texto} y el icono {texto}',
  (objetivo: string, nombre: string, icono: string) => {
    dejarObjetivoPendiente(mundo(), objetivo, { nombre, icono });
  },
);

Given(
  'que contenido\\/borradores\\/ficticio.json tiene el objetivo {objetivo}, pendiente, con el nombre {texto}, el icono {texto} y los iconos sugeridos {textos}',
  conAridad(4, (...[objetivo, nombre, icono, sugeridos]: [string, string, string, string[]]) => {
    dejarObjetivoPendiente(mundo(), objetivo, { nombre, icono, iconos_sugeridos: sugeridos });
  }),
);

Given('que {objetivo} tiene en el borrador los iconos sugeridos {textos}', (objetivo: string, sugeridos: string[]) => {
  sugerirAlPendiente(mundo(), objetivo, sugeridos);
});

Given(
  'que contenido\\/borradores\\/ficticio.json tiene una propuesta de nombre y de icono de {objetivo}, con el nombre {texto} y el icono {texto}',
  (objetivo: string, nombre: string, icono: string) => {
    dejarPropuesta(mundo(), { objetivo, nombre, icono });
  },
);

Given(
  'que contenido\\/borradores\\/ficticio.json tiene una propuesta de nombre y de icono de {objetivo}, con el nombre {texto}, el icono {texto} y los iconos sugeridos {textos}',
  conAridad(4, (...[objetivo, nombre, icono, sugeridos]: [string, string, string, string[]]) => {
    dejarPropuesta(mundo(), { objetivo, nombre, icono, iconos_sugeridos: sugeridos });
  }),
);

Given(
  'que contenido\\/borradores\\/ficticio.json tiene una propuesta de nombre y de icono de {objetivo}, con el nombre {texto} y el icono {texto}, y otra de {objetivo}, con el nombre {texto} y el icono {texto}',
  conAridad(
    6,
    (...[uno, nombre, icono, otro, nombreDelOtro, iconoDelOtro]: [string, string, string, string, string, string]) => {
      dejarPropuesta(mundo(), { objetivo: uno, nombre, icono });
      dejarPropuesta(mundo(), { objetivo: otro, nombre: nombreDelOtro, icono: iconoDelOtro });
    },
  ),
);

Given(
  'que contenido\\/borradores\\/ficticio.json tiene una propuesta de nombre y de icono de {objetivo}, pendiente',
  (objetivo: string) => {
    dejarPropuesta(mundo(), { objetivo, nombre: NOMBRE, icono: ICONO });
  },
);

Given('que contenido\\/ficticio.json tiene {ids} sin nombre ni icono', (ids: string[]) => {
  dejarSinNombre(mundo(), ids);
});

Given(
  'que contenido\\/ficticio.json tiene {objetivo} con el nombre {texto} y el icono {texto}, y {ids} sin nombre ni icono',
  conAridad(4, (...[objetivo, nombre, icono, ids]: [string, string, string, string[]]) => {
    dejarSinNombre(mundo(), ids, { [objetivo]: { nombre, icono } });
  }),
);

Given('que la instrucción de {ids} es {texto}', (ids: string[], instruccion: string) => {
  const actual = mundo();
  ids.forEach((id) => {
    actual.contenido().cambiarObjetivo(id, { instruccion });
  });
});

Given(
  'que la aplicación ya ha pedido a la IA el nombre y el icono de {objetivo} y aún no tiene la respuesta',
  (objetivo: string) => {
    const actual = mundo();
    assert.ok(
      actual.contenido().objetivos.some((candidato) => candidato.id === objetivo),
      `Ningún objetivo ${objetivo}`,
    );
    actual.externos.ia.respuestaSegun = () => new Promise(() => undefined);
    actual.nombresEIconos.previas = 1;
    actual.preparar(() => {
      const pedido = actual.aplicacion().pedirNombresEIconos({ dominio: actual.dominio });
      pedido.catch(() => undefined);
      actual.nombresEIconos.pedido = pedido;
    });
  },
);

// --- MATE-10.9, 10.10, 10.20: lo que propone la IA para un objetivo aprobado ----------------------------

When(
  'la IA configurada propone para {ids} el nombre {texto} y el icono {texto}',
  async (ids: string[], nombre: string, icono: string) => {
    await proponer(ids, { nombre, icono });
  },
);

When(
  'la IA configurada propone para {ids} el nombre {texto}, el icono {texto} y los iconos sugeridos {textos}',
  conAridad(4, async (...[ids, nombre, icono, sugeridos]: [string[], string, string, string[]]) => {
    await proponer(ids, { nombre, icono, iconos_sugeridos: sugeridos });
  }),
);

When(
  'la IA configurada propone para {ids} un nombre de {int} caracteres y el icono {texto}',
  async (ids: string[], largo: number, icono: string) => {
    await proponer(ids, { nombre: nombreDeLongitud(largo), icono });
  },
);

function propuestaDelBorrador(objetivo: string): PropuestaDeNombreDelBorrador {
  const encontrada = propuestasEnElBorrador(mundo()).find((propuesta) => propuesta.objetivo === objetivo);
  return presente(encontrada, `una propuesta de nombre y de icono de ${objetivo} en el borrador`);
}

Then(
  'contenido\\/borradores\\/ficticio.json tiene una propuesta de nombre y de icono de {objetivo}, con el nombre {texto} y el icono {texto}',
  (objetivo: string, nombre: string, icono: string) => {
    comprobarNombreEIcono(propuestaDelBorrador(objetivo), nombre, icono);
  },
);

Then(
  'contenido\\/borradores\\/ficticio.json tiene una propuesta de nombre y de icono de {objetivo}, con el icono {texto} y los iconos sugeridos {textos}, en ese orden',
  (objetivo: string, icono: string, sugeridos: string[]) => {
    const propuesta = propuestaDelBorrador(objetivo);
    assert.equal(propuesta.icono, icono);
    assert.deepEqual(propuesta.iconos_sugeridos, sugeridos);
  },
);

Then(
  'contenido\\/borradores\\/ficticio.json no tiene ninguna propuesta de nombre y de icono de {objetivo}',
  (objetivo: string) => {
    assert.ok(
      !propuestasEnElBorrador(mundo()).some((propuesta) => propuesta.objetivo === objetivo),
      `El borrador tiene una propuesta de ${objetivo}`,
    );
  },
);

Then('contenido\\/borradores\\/ficticio.json no tiene ninguna propuesta de nombre y de icono', () => {
  assert.deepEqual(propuestasEnElBorrador(mundo()), []);
});

Then(
  /^la aplicación indica que ha apartado la propuesta de (O\d+) porque (su nombre pasa de \d+ caracteres|su icono no está en el catálogo)$/,
  async (objetivo: string, motivo: string) => {
    await esperarPedido(mundo());
    const apartadas = mundo().nombresEIconos.apartadas.filter((apartada) => apartada.objetivo === objetivo);
    assert.deepEqual(
      apartadas.map((apartada) => apartada.motivo),
      [motivo],
    );
  },
);

Then('la aplicación no indica que haya apartado la propuesta de {objetivo}', async (objetivo: string) => {
  await esperarPedido(mundo());
  assert.ok(
    !mundo().nombresEIconos.apartadas.some((apartada) => apartada.objetivo === objetivo),
    `La aplicación apartó la propuesta de ${objetivo}`,
  );
});
