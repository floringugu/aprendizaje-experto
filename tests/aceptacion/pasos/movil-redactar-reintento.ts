import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import { PERSONA_DEL_PC } from '../soporte/escenario-movil.ts';
import { falloLaIa, peticionesDeRedactar } from '../soporte/movil-nube.ts';
import { pedirBorradorDesdeElMovil } from '../soporte/movil-redactar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { PaginasDeUnDocumento } from '../soporte/tipos-de-parametro.ts';

// Pasos de MOVI-9 sobre el máximo de páginas por borrador y el reintento sin resubir.

Then('la app no pide ningún borrador e indica que el máximo es de {int} páginas por borrador', (maximo: number) => {
  const pedido = presente(mundo().movil.redactar.ultimoPedido, 'la respuesta al pedir el borrador');
  assert.ok(!pedido.ok, 'la app pidió el borrador');
  assert.equal(pedido.campo, 'hasta');
  assert.ok(pedido.motivo.includes(String(maximo)), `el rechazo no menciona el máximo de ${String(maximo)}`);
});

Given(
  'que la petición de redactar {trozo} para {texto} tiene un resultado que dice que la IA no pudo hacerla',
  (trozo: PaginasDeUnDocumento, dominio: string) => {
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
