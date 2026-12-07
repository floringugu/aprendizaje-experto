import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import { conAridad } from '../soporte/aridad.ts';
import { presente } from '../soporte/comprobar.ts';
import { aprobadoEnDisco, comoEnDisco } from '../soporte/escenario-material.ts';
import { catalogoDeLaTabla } from '../soporte/escenario-nombres-iconos.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import {
  catalogoConfigurado,
  comprobarNombreEIcono,
  entregarObjetivo,
  esperarPedido,
  nombreDeLongitud,
  objetivoAprobado,
  objetivoDelBorrador,
  objetivoDelEscenario,
  objetivosPedidos,
  peticionesDeNombres,
  sinNombreNiIcono,
  objetivoEntregado,
  textoDeApartada,
} from '../soporte/nombres-iconos.ts';
import type { DatosDeNombre } from '../soporte/nombres-iconos.ts';
import { abrirPantalla } from '../soporte/pantalla-abierta.ts';
import { entregar } from './redaccion-rechazos.ts';

// Pasos de la regla MATE-10: el nombre y el icono de los objetivos, de la IA al contenido aprobado. Los de la revisión
// «Nombres e iconos», la rejilla y el aviso de Material están en `material-nombres-iconos-revision.ts`.

// --- Antecedentes ---------------------------------------------------------------------------------------

Given('que la longitud máxima configurada del nombre de un objetivo es de {int} caracteres', (maximo: number) => {
  const actual = mundo();
  actual.establecerParametro('longitud_maxima_nombre_objetivo', maximo);
  actual.nombresEIconos.enUso = true;
});

Given('que el catálogo de iconos configurado tiene estos ámbitos, en este orden:', (tabla: DataTable) => {
  mundo().establecerParametro('catalogo_iconos_objetivo', catalogoDeLaTabla(tabla.hashes()));
});

// --- MATE-10.1, 10.2, 10.15, 10.16: lo que entrega la IA al redactar un borrador ------------------------

When(
  'la IA configurada entrega un borrador con un objetivo con el nombre {texto} y el icono {texto}',
  async (nombre: string, icono: string) => {
    await entregarObjetivo({ nombre, icono });
  },
);

When(
  'la IA configurada entrega un borrador con un objetivo con el nombre {texto}, el icono {texto} y los iconos sugeridos {textos}',
  async (nombre: string, icono: string, sugeridos: string[]) => {
    await entregarObjetivo({ nombre, icono, iconos_sugeridos: sugeridos });
  },
);

When(
  'la IA configurada entrega un borrador con un objetivo con el nombre {texto}, el icono {texto} y ningún icono sugerido',
  async (nombre: string, icono: string) => {
    await entregarObjetivo({ nombre, icono, iconos_sugeridos: [] });
  },
);

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';

/** Lo que cambia de O4 en cada objetivo que no vale (MATE-10.2), según lo escribe el escenario. */
const DATOS_QUE_NO_VALEN: readonly (readonly [RegExp, (...partes: string[]) => DatosDeNombre])[] = [
  [/^sin nombre$/, () => ({ nombre: undefined })],
  [/^sin icono$/, () => ({ icono: undefined })],
  [/^con el nombre «([^»]*)»$/, (nombre = '') => ({ nombre })],
  [/^con un nombre de (\d+) caracteres$/, (largo = '0') => ({ nombre: nombreDeLongitud(Number(largo)) })],
  [/^con el icono «([^»]*)»$/, (icono = '') => ({ icono })],
  [/^con un icono que es un SVG$/, () => ({ icono: SVG })],
];

function datosQueNoValen(variante: string): DatosDeNombre {
  for (const [forma, datos] of DATOS_QUE_NO_VALEN) {
    const partes = forma.exec(variante);
    if (partes !== null) {
      return datos(...partes.slice(1));
    }
  }
  throw new Error(`Ningún objetivo «${variante}»`);
}

When(
  /^la IA configurada entrega un borrador con un ítem de O1 completo y un objetivo (sin nombre|sin icono|con el nombre «[^»]*»|con un nombre de \d+ caracteres|con el icono «[^»]*»|con un icono que es un SVG)$/,
  async (variante: string) => {
    await entregar({ objetivos: [objetivoEntregado(mundo(), datosQueNoValen(variante))] });
  },
);

Then(
  /^la aplicación indica que ha apartado (\d+) pieza porque (le falta el nombre|le falta el icono|su nombre pasa de \d+ caracteres|su icono no está en el catálogo)$/,
  (cantidad: string, motivo: string) => {
    const redactado = aceptado(presente(mundo().material.redaccion, 'ningún borrador redactado'));
    assert.deepEqual(redactado.apartadas.map(textoDeApartada), Array<string>(Number(cantidad)).fill(motivo));
  },
);

Then(
  'contenido\\/borradores\\/ficticio.json tiene ese objetivo con el nombre {texto} y el icono {texto}',
  (nombre: string, icono: string) => {
    comprobarNombreEIcono(objetivoDelBorrador(mundo()), nombre, icono);
  },
);

Then(
  'contenido\\/borradores\\/ficticio.json tiene ese objetivo con el icono {texto} y los iconos sugeridos {textos}, en ese orden',
  (icono: string, sugeridos: string[]) => {
    const actual = mundo();
    // Los sugeridos salen del catálogo que la IA recibió con la petición (MATE-10.3, 10.15).
    const ultima = presente(actual.externos.ia.peticiones.at(-1), 'ninguna petición a la IA');
    assert.deepEqual(ultima.catalogoDeIconos, catalogoConfigurado(actual));
    const objetivo = objetivoDelBorrador(actual);
    assert.equal(objetivo.icono, icono);
    assert.deepEqual(objetivo.iconos_sugeridos, sugeridos);
  },
);

// --- MATE-10.3: la petición lleva el catálogo -----------------------------------------------------------

Then('la petición a la IA lleva el catálogo de iconos configurado, con el id y el tema de cada icono', () => {
  const actual = mundo();
  const ultima = presente(actual.externos.ia.peticiones.at(-1), 'ninguna petición a la IA');
  assert.deepEqual(ultima.catalogoDeIconos, catalogoConfigurado(actual));
});

// --- MATE-10.6 y 10.13: el contenido aprobado -----------------------------------------------------------

Then(
  'contenido\\/ficticio.json tiene {objetivo} con el nombre {texto} y el icono {texto}',
  (objetivo: string, nombre: string, icono: string) => {
    comprobarNombreEIcono(objetivoAprobado(mundo(), objetivo), nombre, icono);
  },
);

Then(
  'contenido\\/ficticio.json tiene {objetivo} con el nombre {texto} y el icono {texto}, y {objetivo} con el nombre {texto} y el icono {texto}',
  conAridad(
    6,
    (...[uno, nombre, icono, otro, nombreDelOtro, iconoDelOtro]: [string, string, string, string, string, string]) => {
      const actual = mundo();
      comprobarNombreEIcono(objetivoAprobado(actual, uno), nombre, icono);
      comprobarNombreEIcono(objetivoAprobado(actual, otro), nombreDelOtro, iconoDelOtro);
    },
  ),
);

function sinSugeridosEnElAprobado(ids: readonly string[]): void {
  ids.forEach((id) => {
    assert.equal(objetivoAprobado(mundo(), id).iconos_sugeridos, undefined, `${id} lleva iconos sugeridos`);
  });
}

Then('{ids} no tiene iconos sugeridos en contenido\\/ficticio.json', sinSugeridosEnElAprobado);
Then('{ids} no tienen iconos sugeridos en contenido\\/ficticio.json', sinSugeridosEnElAprobado);

Then(
  /^la instrucción, los ejemplos resueltos y los ítems de (O\d+) y de (O\d+) no cambian$/,
  (uno: string, otro: string) => {
    const actual = mundo();
    [uno, otro].forEach((id) => {
      assert.deepEqual(sinNombreNiIcono(objetivoAprobado(actual, id)), comoEnDisco(objetivoDelEscenario(actual, id)));
      const enDisco = aprobadoEnDisco(actual).items.filter((item) => item.objetivo === id);
      assert.deepEqual(enDisco, comoEnDisco(actual.contenido().itemsDe(id)));
    });
  },
);

// --- MATE-10.7, 10.8, 10.10, 10.14: abrir una pantalla del dominio y lo que se pide a la IA --------------

When('la persona abre una sesión de práctica de {texto}', (dominio: string) => {
  abrirPantalla(mundo(), { nombre: 'Sesión de práctica', dominio });
});

When('la persona vuelve a abrir la pantalla {texto} del dominio {texto}', (nombre: string, dominio: string) => {
  const actual = mundo();
  actual.nombresEIconos.previas = actual.externos.ia.peticiones.length;
  abrirPantalla(actual, { nombre, dominio });
});

Then(
  'la aplicación pide a la IA configurada el nombre y el icono de {ids}, y de ningún otro objetivo',
  async (ids: string[]) => {
    const actual = mundo();
    await esperarPedido(actual);
    assert.deepEqual([...objetivosPedidos(actual)].sort(), [...ids].sort());
  },
);

Then('la aplicación pide a la IA configurada el nombre y el icono de {ids}', async (ids: string[]) => {
  const actual = mundo();
  await esperarPedido(actual);
  ids.forEach((id) => {
    assert.ok(objetivosPedidos(actual).includes(id), `La aplicación no pidió el nombre y el icono de ${id}`);
  });
});

Then('la aplicación no pide a la IA el nombre ni el icono de {objetivo}', async (objetivo: string) => {
  const actual = mundo();
  await esperarPedido(actual);
  assert.ok(!objetivosPedidos(actual).includes(objetivo), `La aplicación pidió el nombre y el icono de ${objetivo}`);
});

Then('la aplicación no pide nada a ninguna IA', async () => {
  const actual = mundo();
  await esperarPedido(actual);
  assert.equal(actual.externos.ia.peticiones.length, 0);
});

Then(
  /^la petición lleva la instrucción de (O\d+) y la de (O\d+), y el catálogo de iconos configurado$/,
  (uno: string, otro: string) => {
    const actual = mundo();
    const peticiones = peticionesDeNombres(actual);
    assert.ok(peticiones.length > 0, 'La aplicación no pidió ningún nombre');
    const pedidos = peticiones.flatMap((peticion) => peticion.nombresDe ?? []);
    [uno, otro].forEach((id) => {
      assert.deepEqual(
        pedidos.find((pedido) => pedido.objetivo === id)?.instruccion,
        objetivoDelEscenario(actual, id).instruccion,
      );
    });
    peticiones.forEach((peticion) => {
      assert.deepEqual(peticion.catalogoDeIconos, catalogoConfigurado(actual));
    });
  },
);

Then('la petición no lleva ningún documento del material', () => {
  const peticiones = peticionesDeNombres(mundo());
  assert.ok(peticiones.length > 0, 'La aplicación no pidió ningún nombre');
  peticiones.forEach((peticion) => {
    assert.deepEqual(
      Object.keys(peticion).filter((campo) => ['documento', 'pdf', 'texto'].includes(campo)),
      [],
    );
  });
});
