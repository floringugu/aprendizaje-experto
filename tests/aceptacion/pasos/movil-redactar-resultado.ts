import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import { PERSONA_DEL_PC } from '../soporte/escenario-movil.ts';
import { falloLaIa, peticionesDeRedactar } from '../soporte/movil-nube.ts';
import { estadoRedactar, pedirBorradorDesdeElMovil } from '../soporte/movil-redactar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { paginasConHuecos } from '../soporte/pdf.ts';
import type { Trozo } from '../soporte/tipos-de-parametro.ts';
import type { RangoDePaginas } from './movil-redactar.ts';

// Pasos de MOVI-9 sobre lo que queda en el PC y en la app tras pedir el borrador: páginas redactadas, máximo de páginas,
// reintento sin resubir y páginas sin texto.

function redactadoEnElPc(actual: Mundo, dominio: string, documento: string): string | undefined {
  const pc = actual.aplicacion(PERSONA_DEL_PC);
  const caso: unknown = Reflect.get(pc, 'documentosDeMaterial');
  assert.equal(typeof caso, 'function', 'el PC no ofrece documentosDeMaterial');
  const resultado = aceptado(
    Reflect.apply(caso as (...argumentos: unknown[]) => unknown, pc, [{ dominio }]) as ReturnType<
      typeof pc.listarMaterial
    >,
  ) as unknown as readonly { readonly documento: string; readonly redactado?: string }[];
  return presente(
    resultado.find((fila) => fila.documento === documento),
    `la fila de «${documento}» en el material del PC`,
  ).redactado;
}

Then(
  'el material de {texto} del PC tiene redactadas de {texto} las páginas {rango_de_paginas}',
  (dominio: string, documento: string, rango: RangoDePaginas) => {
    assert.equal(redactadoEnElPc(mundo(), dominio, documento), `${String(rango.desde)}–${String(rango.hasta)}`);
  },
);

Then('la app no pide ningún borrador e indica que el máximo es de {int} páginas por borrador', (maximo: number) => {
  const pedido = presente(estadoRedactar(mundo()).ultimoPedido, 'la respuesta al pedir el borrador');
  if (!pedido.ok) {
    assert.ok(pedido.motivo.includes(String(maximo)), `el rechazo no menciona el máximo de ${String(maximo)}`);
    return;
  }
  assert.deepEqual(pedido.valor, { pedido: false, aviso: 'maximo_de_paginas', maximo });
});

Given(
  'que la petición de redactar {trozo} para {texto} tiene un resultado que dice que la IA no pudo hacerla',
  (trozo: Trozo, dominio: string) => {
    const actual = mundo();
    actual.prepararAsincrono(async () => {
      actual.externos.iaConfigurada = false;
      await pedirBorradorDesdeElMovil(actual, trozo, dominio);
      actual.externos.iaConfigurada = true;
      const peticion = presente((await peticionesDeRedactar(actual, trozo.documento))[0], 'la petición fallida');
      assert.ok(falloLaIa(peticion), 'la petición inicial no falló en la IA');
    });
  },
);

Given('que el PC añadió {texto} al material de {texto} al hacer esa petición', (documento: string, dominio: string) => {
  const actual = mundo();
  actual.preparar(() => {
    const lista = aceptado(actual.aplicacion(PERSONA_DEL_PC).listarMaterial({ dominio }));
    assert.ok(lista.includes(documento), `el PC no había añadido «${documento}»`);
  });
});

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
    const pdf = presente(estadoRedactar(mundo()).pdf, `el PDF «${documento}»`);
    assert.equal(pdf.nombre, documento);
    pdf.paginas = paginasConHuecos(pdf.totalPaginas, [primera, segunda]);
  },
);

Then('la app enseña junto a {texto} el aviso {texto}, como en MATE-1.7', async (documento: string, aviso: string) => {
  const app = await mundo().listoAsincrono();
  const mostrado = presente(app.avisoJuntoA(documento), `el aviso junto a «${documento}»`);
  assert.ok(mostrado.includes(aviso), `el aviso «${mostrado}» no incluye «${aviso}»`);
});
