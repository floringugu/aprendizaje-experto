import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { AVISO_NOTA_DE_LA_IA } from '../../../src/aplicacion/comun/aviso-nota-de-la-ia.ts';
import { presente } from '../soporte/comprobar.ts';
import { respuestaPara } from '../soporte/contenido.ts';
import type { AbiertaDePractica } from '../soporte/escenario-recuperacion.ts';
import {
  comprobarIntentoDeAbiertaEnElMovil,
  pedirCorreccionEnElMovil,
  prepararCorreccionEnEspera,
  responderAbiertaEnElMovil,
  resolverCorreccionEnElPc,
} from '../soporte/movil-abiertas.ts';
import type { CorreccionEnEspera } from '../soporte/movil-abiertas.ts';
import { apagarElServicio, arrancarElServicio, peticionesDeCorregir } from '../soporte/movil-nube.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import {
  corregirConNiveles,
  declararAbierta,
  enviarRespuesta,
  sinRespuestaDeLaIa,
} from '../soporte/preguntas-abiertas.ts';
import { itemsPendientes, llegarAlReintento, vuelve } from '../soporte/reintentos.ts';
import { instanteUtc } from '../soporte/reloj.ts';
import { iniciarSesionDePractica, itemsDe } from '../soporte/sesion.ts';

// Pasos de MOVI-3: la corrección de una pregunta abierta llega por la cola, y su intento cuenta cuando llega.

const HORA_DE_LLEGADA = '09:00:00';
const enEsperaPorMundo = new WeakMap<Mundo, CorreccionEnEspera>();
const peticionesAntesDelReintento = new WeakMap<Mundo, number>();

type CabeceraDeAbierta = Pick<AbiertaDePractica, 'id' | 'objetivo' | 'criterio'>;

// --- Antecedentes de MOVI-3 ---
Given(
  'que {abierta_de_practica} con los niveles {niveles_dados}',
  (abierta: CabeceraDeAbierta, niveles: readonly number[]) => {
    const actual = mundo();
    declararAbierta(actual, {
      ...abierta,
      niveles: niveles.map((nivel) => ({ nivel, descriptor: `Descriptor del nivel ${String(nivel)}` })),
    });
    enEsperaPorMundo.set(actual, prepararCorreccionEnEspera(actual));
  },
);

// --- MOVI-3.1: responder una abierta pide su corrección, no registra intento y la sesión sigue ---
Given(
  'que la sesión tiene {item} y después {ids} de {objetivo}',
  (primero: string, siguientes: string[], objetivo: string) => {
    const actual = mundo();
    const esperados = [primero, ...siguientes];
    actual.contenido().dejarSoloItems(objetivo, esperados);
    actual.preparar(() => {
      const sesion = iniciarSesionDePractica(actual, { objetivo });
      assert.deepEqual(
        itemsDe(sesion).map((item) => item.id),
        esperados,
        'el orden inicial de la sesión',
      );
    });
  },
);

Then('el siguiente ítem que se le presenta es {item}', (item: string) => {
  const [siguiente] = itemsPendientes(mundo());
  assert.equal(presente(siguiente, 'el siguiente ítem de la sesión').id, item);
});

function prepararAbiertaRespondidaEnFecha(item: string, fecha: string): void {
  const actual = mundo();
  actual.prepararAsincrono(() => responderAbiertaEnElMovil(actual, item, fecha));
}

// --- MOVI-3.2: al llegar la corrección, el intento cuenta con la fecha de la respuesta ---
Given('que la persona respondió a {item} el {fecha} y declaró su confianza', prepararAbiertaRespondidaEnFecha);

Given('que la petición de corregir {item} está en la cola de la IA', (item: string) => {
  const actual = mundo();
  actual.prepararAsincrono(async () => {
    assert.equal((await peticionesDeCorregir(actual, item)).length, 1, `peticiones de corregir ${item} en la cola`);
  });
});

When(
  'llega el {fecha} su resultado, con los niveles {niveles_dados} en {texto}',
  async (fecha: string, niveles: readonly number[], criterio: string) => {
    const actual = mundo();
    const app = await actual.listoAsincrono();
    actual.reloj.fijar(instanteUtc(fecha, HORA_DE_LLEGADA));
    await resolverCorreccionEnElPc(actual, { criterio, niveles });
    await app.recogerResultados();
  },
);

Then('{item} tiene un acierto registrado en el móvil con la fecha {fecha}', async (item: string, fecha: string) => {
  const actual = mundo();
  await actual.listoAsincrono();
  comprobarIntentoDeAbiertaEnElMovil(actual, { item, correcta: true, fecha });
});

Then('{item} tiene un fallo registrado en el móvil con la fecha {fecha}', async (item: string, fecha: string) => {
  const actual = mundo();
  await actual.listoAsincrono();
  comprobarIntentoDeAbiertaEnElMovil(actual, { item, correcta: false, fecha });
});

// --- MOVI-3.3: si la IA no pudo corregir, la pregunta queda sin intento y la app lo dice ---
Given('que la persona respondió a {item} y declaró su confianza', (item: string) => {
  const actual = mundo();
  actual.prepararAsincrono(() => responderAbiertaEnElMovil(actual, item));
});

When(
  'llega el resultado de la petición de corregir {item}, que dice que la IA no pudo hacerla',
  async (item: string) => {
    const actual = mundo();
    const app = await actual.listoAsincrono();
    sinRespuestaDeLaIa(actual);
    const servicio = await arrancarElServicio(actual);
    await servicio.esperarAReposo();
    await apagarElServicio(actual);
    await app.recogerResultados();
    actual.recuperacion.ultimaAbierta = item;
  },
);

Then('la app le indica que no se ha podido corregir {item}', async (item: string) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  const aviso = app.avisoJuntoA(item);
  assert.ok(aviso !== undefined && /no se ha podido corregir|no pudo/i.test(aviso), `la app no avisa junto a ${item}`);
  assert.equal(
    app.consultarCorreccionDePreguntaAbierta({ dominio: actual.dominio, item }).ok,
    false,
    `${item} tiene corrección pese al fallo de la IA`,
  );
});

// --- MOVI-3.4: una corrección que llega con la app cerrada cuenta al abrirla ---
Given(
  'que la persona respondió a {item} el {fecha}, declaró su confianza y cerró la app',
  prepararAbiertaRespondidaEnFecha,
);

Given(
  'que el servicio del PC dejó en la nube el resultado de {item}, con los niveles {niveles_dados} en {texto}',
  (item: string, niveles: readonly number[], criterio: string) => {
    const actual = mundo();
    actual.prepararAsincrono(async () => {
      assert.equal((await peticionesDeCorregir(actual, item)).length, 1, `la petición de ${item} no estaba en la cola`);
      await resolverCorreccionEnElPc(actual, { criterio, niveles });
    });
  },
);

Then('la persona puede consultar la corrección de {item}, como en RECU-7.9', async (item: string) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  const correccion = aceptado(app.consultarCorreccionDePreguntaAbierta({ dominio: actual.dominio, item }));
  assert.equal(correccion.item, item);
  assert.ok(correccion.criterios.length > 0, 'la corrección no enseña ningún criterio');
  assert.ok(correccion.respuestaDeReferencia.length > 0, 'la corrección no enseña la respuesta de referencia');
  assert.ok(correccion.avisos.includes(AVISO_NOTA_DE_LA_IA), 'falta el aviso de la nota de la IA');
});

// --- MOVI-3.5 y MOVI-3.6: un fallo llegado durante la sesión hace volver la pregunta y el reintento vuelve a la cola ---
When(
  'llega su resultado, con los niveles {niveles_dados} en {texto}, mientras responde a {item}',
  async (niveles: readonly number[], criterio: string, mientras: string) => {
    const actual = mundo();
    const app = await actual.listoAsincrono();
    const contenido = actual.contenido().item(mientras);
    aceptado(app.presentarItem({ dominio: actual.dominio, item: mientras, contexto: 'practica' }));
    aceptado(
      app.responderItem({
        dominio: actual.dominio,
        item: mientras,
        contexto: 'practica',
        respuesta: respuestaPara(contenido, true),
      }),
    );
    presente(enEsperaPorMundo.get(actual), 'la corrección en espera').entregar(criterio, niveles);
    await actual.movil.servicio?.esperarAReposo();
    await app.recogerResultados();
    aceptado(app.declararConfianza({ dominio: actual.dominio, item: mientras, confianza: actual.confianza }));
  },
);

Then('{item} tiene un fallo registrado en el móvil', async (item: string) => {
  const actual = mundo();
  await actual.listoAsincrono();
  comprobarIntentoDeAbiertaEnElMovil(actual, { item, correcta: false });
});

Then('{item} se le presenta otra vez en la misma sesión', (item: string) => {
  assert.ok(vuelve(itemsPendientes(mundo()), item), `${item} no vuelve en la misma sesión`);
});

Given(
  'que la persona falló {item} en su primer intento de la sesión, con la corrección llegada por la cola',
  (item: string) => {
    const actual = mundo();
    const objetivo = actual.contenido().item(item).objetivo;
    actual.contenido().dejarSoloItems(objetivo, [item, 'I1', 'I2', 'I3']);
    actual.prepararAsincrono(async () => {
      const app = actual.aplicacion();
      iniciarSesionDePractica(actual, { objetivo });
      const abierta = presente(actual.recuperacion.abiertas.get(item), `la pregunta abierta ${item}`);
      corregirConNiveles(actual, abierta.criterio, [0, 0, 0]);
      await pedirCorreccionEnElMovil(actual, item);
      await app.recogerResultados();
      llegarAlReintento(actual, item);
      peticionesAntesDelReintento.set(actual, (await peticionesDeCorregir(actual, item)).length);
    });
  },
);

When('se le presenta {item} otra vez y responde de nuevo', async (item: string) => {
  const actual = mundo();
  const abierta = presente(actual.recuperacion.abiertas.get(item), `la pregunta abierta ${item}`);
  corregirConNiveles(actual, abierta.criterio, [2, 2, 2]);
  await enviarRespuesta(actual, { item, contexto: 'reintento', respuesta: 'Segunda respuesta de la persona' });
  await actual.movil.servicio?.esperarAReposo();
});

Then('la cola de la IA tiene una petición nueva de corregir {item}', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const previas = peticionesAntesDelReintento.get(actual) ?? 1;
  assert.ok(
    (await peticionesDeCorregir(actual, item)).length > previas,
    `la cola no recibió una petición nueva de corregir ${item}`,
  );
});
