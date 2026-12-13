import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  ESTADO_CON_ERROR,
  ESTADO_EN_CURSO,
  ESTADO_HECHA,
  ESTADO_PENDIENTE,
  MOTIVO_TIPO_DESCONOCIDO,
  TIPO_CORREGIR,
} from '../../../src/aplicacion/movil/rutas.ts';
import { presente } from '../soporte/comprobar.ts';
import {
  comprobarAvisoJuntoA,
  pedirCorreccionEnElMovil,
  peticionDeCorregirHecha,
  prepararAbiertaDeMovil,
} from '../soporte/movil-abiertas.ts';
import {
  dejarPeticionEnLaNube,
  esperaEnLaCola,
  falloLaIa,
  peticionesDeCorregir,
  peticionesDeLaNube,
} from '../soporte/movil-nube.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { enunciadoDeAbierta, sinRespuestaDeLaIa, vecesCorregida } from '../soporte/preguntas-abiertas.ts';
import { soloFecha } from '../soporte/reloj.ts';

// Pasos de MOVI-2: las peticiones a la IA esperan en la cola de la nube hasta que el servicio del PC las hace.

const ID_PETICION_DESCONOCIDA = 'peticion-desconocida';
const MS_ENTRE_PETICIONES = 1000;
const correccionesPrevias = new WeakMap<Mundo, number>();

// --- Antecedentes de MOVI-2 ---
Given('que {objetivo} tiene las preguntas abiertas {ids}', (objetivo: string, ids: string[]) => {
  const actual = mundo();
  ids.forEach((id) => {
    prepararAbiertaDeMovil(actual, id, objetivo);
  });
});

// --- MOVI-2.1: con el PC apagado, la petición espera en la cola y la app lo dice ---
When('la app pide a la IA que corrija {item}', async (item: string) => {
  await pedirCorreccionEnElMovil(mundo(), item);
});

Then('la petición de corregir {item} está/sigue en la cola( de la IA), sin resultado', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const peticiones = await peticionesDeCorregir(actual, item);
  assert.equal(peticiones.length, 1, `peticiones de corregir ${item} en la cola`);
  assert.ok(
    esperaEnLaCola(presente(peticiones[0], `la petición de ${item}`)),
    `la petición de ${item} ya tiene resultado`,
  );
});

Then('la app dice {texto} junto a {item}', async (aviso: string, item: string) => {
  await comprobarAvisoJuntoA(mundo(), item, aviso);
});

Then('la app dice {texto} junto a {texto}', async (aviso: string, documento: string) => {
  await comprobarAvisoJuntoA(mundo(), documento, aviso);
});

// --- MOVI-2.2: al arrancar, el servicio hace las peticiones de la más antigua a la más nueva ---
Given('que la app pidió a la IA que corrigiera {item} y después {item}', (primero: string, segundo: string) => {
  const actual = mundo();
  actual.prepararAsincrono(async () => {
    await pedirCorreccionEnElMovil(actual, primero);
    actual.reloj.avanzarMs(MS_ENTRE_PETICIONES);
    await pedirCorreccionEnElMovil(actual, segundo);
  });
});

Then(
  'el servicio pide a la IA del PC la corrección de {item} y después la de {item}',
  (primero: string, segundo: string) => {
    const actual = mundo();
    const preguntas = actual.externos.iaDeExamenes.peticionesDeCorreccion.map((peticion) => peticion.pregunta);
    const indicePrimero = preguntas.indexOf(enunciadoDeAbierta(actual, primero));
    const indiceSegundo = preguntas.indexOf(enunciadoDeAbierta(actual, segundo));
    assert.ok(indicePrimero >= 0, `el servicio no pidió a la IA la corrección de ${primero}`);
    assert.ok(indiceSegundo >= 0, `el servicio no pidió a la IA la corrección de ${segundo}`);
    assert.ok(indicePrimero < indiceSegundo, `el servicio no corrigió ${primero} antes que ${segundo}`);
  },
);

Then(
  'las peticiones de {item} y de {item} tienen cada una su resultado en la nube',
  async (primero: string, segundo: string) => {
    const actual = mundo();
    await actual.prepararPendientes();
    await peticionDeCorregirHecha(actual, primero);
    await peticionDeCorregirHecha(actual, segundo);
  },
);

Then('la app tiene el resultado de {item} y el de {item}', async (primero: string, segundo: string) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  await app.recogerResultados();
  [primero, segundo].forEach((item) => {
    aceptado(app.consultarCorreccionDePreguntaAbierta({ dominio: actual.dominio, item }));
  });
});

// --- MOVI-2.3 y MOVI-2.4: con el servicio en marcha y al volver la conexión ---
Then('el servicio pide a la IA del PC la corrección de {item}', (item: string) => {
  assert.ok(vecesCorregida(mundo(), item) > 0, `el servicio no pidió a la IA la corrección de ${item}`);
});

Then('la petición de corregir {item} tiene su resultado en la nube', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  await peticionDeCorregirHecha(actual, item);
});

Then('la cola de la IA tiene una sola petición de corregir {item}', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  assert.equal((await peticionesDeCorregir(actual, item)).length, 1, `peticiones de corregir ${item} en la cola`);
});

// --- MOVI-2.5 y MOVI-2.6: peticiones a medias y peticiones ya hechas ---
Given(
  'que el servicio del PC empezó la corrección de {item} y se apagó antes de dejar su resultado',
  (item: string) => {
    const actual = mundo();
    actual.prepararAsincrono(async () => {
      await actual.externos.iaDeExamenes.corregirRespuesta({
        pregunta: enunciadoDeAbierta(actual, item),
        rubrica: [],
        respuestaDeReferencia: '',
        ejemplosPorNivel: [],
        respuesta: 'Respuesta de la persona',
      });
      correccionesPrevias.set(actual, vecesCorregida(actual, item));
      await dejarPeticionEnLaNube(actual, {
        id: `en-curso-${item}`,
        tipo: TIPO_CORREGIR,
        estado: ESTADO_EN_CURSO,
        campos: {
          dominio: actual.dominio,
          item,
          respuesta: 'Respuesta de la persona',
          confianza: actual.confianza,
          respondida: soloFecha(actual.reloj.ahora()),
        },
      });
    });
  },
);

Then('el servicio pide a la IA del PC la corrección de {item} otra vez', (item: string) => {
  const actual = mundo();
  const previas = correccionesPrevias.get(actual) ?? 0;
  assert.ok(vecesCorregida(actual, item) > previas, `el servicio no volvió a pedir a la IA la corrección de ${item}`);
});

Then('la petición de corregir {item} tiene un solo resultado', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  await peticionDeCorregirHecha(actual, item);
});

Given('que la petición de corregir {item} ya tiene su resultado en la nube', (item: string) => {
  const actual = mundo();
  actual.prepararAsincrono(() =>
    dejarPeticionEnLaNube(actual, {
      id: `hecha-${item}`,
      tipo: TIPO_CORREGIR,
      estado: ESTADO_HECHA,
      campos: {
        dominio: actual.dominio,
        item,
        respuesta: 'Respuesta de la persona',
        confianza: actual.confianza,
        respondida: soloFecha(actual.reloj.ahora()),
      },
      resultado: { pasadas: [] },
    }),
  );
});

Then('el servicio no pide a la IA del PC la corrección de {item}', (item: string) => {
  assert.equal(vecesCorregida(mundo(), item), 0, `el servicio pidió otra vez la corrección de ${item}`);
});

// --- MOVI-2.7, MOVI-2.8 y MOVI-2.9: fallo de la IA, tipo desconocido y ningún puerto abierto ---
Given('que la IA del PC no responde', () => {
  const actual = mundo();
  sinRespuestaDeLaIa(actual);
  actual.externos.iaConfigurada = false;
});

Then('la petición de corregir {item} tiene un resultado que dice que la IA no pudo hacerla', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const peticiones = await peticionesDeCorregir(actual, item);
  assert.equal(peticiones.length, 1, `peticiones de corregir ${item}`);
  assert.ok(
    falloLaIa(presente(peticiones[0], `la petición de ${item}`)),
    `el resultado no dice que la IA no pudo hacerla`,
  );
});

Then('la petición de corregir {item} ya no espera en la cola', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const peticion = presente((await peticionesDeCorregir(actual, item))[0], `la petición de ${item}`);
  assert.equal(esperaEnLaCola(peticion), false, `la petición de ${item} sigue esperando en la cola`);
});

Then('la petición de corregir {item} sigue en la nube, con su resultado', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const peticiones = await peticionesDeCorregir(actual, item);
  assert.equal(peticiones.length, 1, `la petición de ${item} no sigue en la nube`);
  assert.ok(peticiones[0]?.resultado !== undefined, `la petición de ${item} no tiene resultado en la nube`);
});

When('llega a la cola una petición del tipo {texto}', async (tipo: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  await dejarPeticionEnLaNube(actual, {
    id: ID_PETICION_DESCONOCIDA,
    tipo,
    estado: ESTADO_PENDIENTE,
    campos: {},
  });
  await actual.movil.servicio?.esperarAReposo();
});

Then('la petición tiene un resultado que dice que su tipo no existe', async () => {
  const actual = mundo();
  await actual.prepararPendientes();
  const peticion = presente(
    (await peticionesDeLaNube(actual)).find((candidata) => candidata.id === ID_PETICION_DESCONOCIDA),
    'la petición de tipo desconocido',
  );
  assert.equal(peticion.estado, ESTADO_CON_ERROR, 'la petición de tipo desconocido no quedó con error');
  assert.equal(peticion.resultado?.['motivo'], MOTIVO_TIPO_DESCONOCIDO, 'el motivo del resultado');
});

Then('el servicio del PC no escucha en ningún puerto', () => {
  const servicio = presente(mundo().movil.servicio, 'el servicio del PC');
  assert.equal('puerto' in servicio || 'escuchar' in servicio, false, 'el servicio del PC expone un puerto');
});
