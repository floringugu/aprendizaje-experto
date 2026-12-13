import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import { RESULTADO_SIN_CONEXION, RESULTADO_TERMINO } from '../../../src/aplicacion/movil/movil.ts';
import type { EstadoDeSincronizacion, MaterialDelMovil } from '../../../src/aplicacion/movil/movil.ts';
import { aFase, dominarObjetivo, progresoCompleto, responder } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { dominadoEnLaCopia, faseEnLaCopia, intentosEnLaCopia, repasoEnLaCopia } from '../soporte/copia-del-progreso.ts';
import { fuenteDeLosApuntes, itemDePrueba, objetivoDePrueba } from '../soporte/escenario-material.ts';
import { PERSONA_DEL_PC } from '../soporte/escenario-movil.ts';
import { leerCopiaDeLaNube, materialDeLaNube, publicarElMaterial, servicioDe } from '../soporte/movil-nube.ts';
import { intentosEnElMovil, practicarEnElMovil } from '../soporte/movil-practica.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { MS_POR_DIA, instanteUtc } from '../soporte/reloj.ts';

// Pasos de MOVI-5: sincronizar sube a la nube la copia del progreso y baja el material que publicó el PC.

const HORA_DE_SINCRONIZAR = '09:00:00';
const estadoVistoEnPantalla = new WeakMap<Mundo, EstadoDeSincronizacion | undefined>();
const ultimoResultadoDeSincronizar = new WeakMap<Mundo, EstadoDeSincronizacion>();

function evaluarODominarEnElMovil(actual: Mundo, objetivo: string): void {
  const faltan = actual
    .contenido()
    .itemsDe(objetivo)
    .some((item) => !actual.intentos.has(item.id));
  if (faltan) {
    dominarObjetivo(actual, objetivo);
    return;
  }
  aceptado(actual.aplicacion().evaluarObjetivo({ dominio: actual.dominio, objetivo }));
}

async function materialDelDominioEnElMovil(actual: Mundo): Promise<MaterialDelMovil> {
  const app = await actual.listoAsincrono();
  return presente(
    app.consultarMaterialDelMovil().find((material) => material.dominio === actual.dominio),
    `el material de «${actual.dominio}» en el móvil`,
  );
}

async function materialPublicado(actual: Mundo): Promise<ContenidoDominio> {
  await actual.prepararPendientes();
  return presente(await materialDeLaNube(actual), 'el material publicado en la nube');
}

function materialActualDelPc(actual: Mundo): ReadonlyMap<string, ContenidoDominio> {
  return new Map([...actual.contenidos].map(([dominio, contenido]) => [dominio, contenido.toContenido()]));
}

function anadirObjetivoAlPc(actual: Mundo, objetivo: string, items: readonly string[]): void {
  const contenido = actual.contenido();
  contenido.agregarObjetivo(objetivo);
  items.forEach((item) => {
    contenido.agregarItem({ id: item, objetivo });
  });
}

// --- MOVI-5.1 y MOVI-5.2: la copia de la nube pasa a ser la del móvil, e idempotencia ---
Given(
  /^que la persona respondió (\d+) ítems de (O\d+) en el móvil (?:y declaró su confianza en cada uno|sin sincronizar)$/,
  (cantidadTexto: string, objetivo: string) => {
    const actual = mundo();
    const cantidad = Number(cantidadTexto);
    actual.contenido().asegurarItemsPorObjetivo(cantidad);
    actual.preparar(() => {
      practicarEnElMovil(actual, { cantidad, objetivo });
    });
  },
);

Given('que {ids} están dominados y la fase es {texto} en el móvil', (objetivos: string[], fase: string) => {
  const actual = mundo();
  actual.preparar(() => {
    objetivos.forEach((objetivo) => {
      evaluarODominarEnElMovil(actual, objetivo);
    });
    aceptado(actual.aplicacion().evaluarFase({ dominio: actual.dominio }));
    assert.equal(progresoCompleto(actual).fase, aFase(fase));
  });
});

Given(
  'que hay un repaso de {item} de {objetivo} programado para el {fecha} en el móvil',
  (item: string, objetivo: string, fecha: string) => {
    const actual = mundo();
    actual.contenido().asegurarItem(item, objetivo);
    const diaAnterior = new Date(instanteUtc(fecha, HORA_DE_SINCRONIZAR).getTime() - MS_POR_DIA);
    actual.prepararAntes(() => {
      actual.establecerParametro('planificador_algoritmo', { principal: 'sm2', alternativa: 'fsrs' });
      actual.reloj.fijar(diaAnterior);
    });
    actual.preparar(() => {
      if (!actual.intentos.has(item)) {
        responder(actual, { item, correcta: true });
      }
    });
  },
);

Given('que la app sincronizó', () => {
  const actual = mundo();
  actual.prepararAsincrono(async () => {
    await actual.aplicacion().sincronizar();
  });
});

async function sincronizarEnElMovil(): Promise<void> {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  ultimoResultadoDeSincronizar.set(actual, await app.sincronizar());
}

When('la app sincroniza', sincronizarEnElMovil);
When('la app sincroniza otra vez sin que la persona haya practicado', sincronizarEnElMovil);
When('la persona sincroniza a mano', sincronizarEnElMovil);

Then(
  'en la copia del progreso de la nube, {ids} están dominados y la fase es {texto}',
  async (objetivos: string[], fase: string) => {
    const actual = mundo();
    await actual.prepararPendientes();
    const copia = presente(await leerCopiaDeLaNube(actual), 'la copia del progreso de la nube');
    objetivos.forEach((objetivo) => {
      assert.equal(dominadoEnLaCopia(copia, actual.dominio, objetivo), true, `${objetivo} no está dominado en la nube`);
    });
    assert.equal(faseEnLaCopia(copia, actual.dominio), aFase(fase), 'la fase en la copia de la nube');
  },
);

Then(
  'en la copia del progreso de la nube, el repaso de {item} de {objetivo} está programado para el {fecha}',
  async (item: string, objetivo: string, fecha: string) => {
    const actual = mundo();
    await actual.prepararPendientes();
    assert.equal(actual.contenido().item(item).objetivo, objetivo, `${item} no pertenece a ${objetivo}`);
    const copia = presente(await leerCopiaDeLaNube(actual), 'la copia del progreso de la nube');
    assert.equal(repasoEnLaCopia(copia, actual.dominio, item), fecha, `el repaso de ${item} en la copia de la nube`);
  },
);

Then(
  /^el móvil (?:tiene|sigue teniendo) (\d+) intentos de (O\d+)$/,
  async (cantidadTexto: string, objetivo: string) => {
    const actual = mundo();
    await actual.listoAsincrono();
    const intentos = intentosEnElMovil(actual).filter((fila) => fila['objetivo'] === objetivo);
    assert.equal(intentos.length, Number(cantidadTexto), `intentos de ${objetivo} en el móvil`);
  },
);

// --- MOVI-5.3 y MOVI-5.4: recoger el material publicado sin tocar el progreso, y excluir borradores ---
Given(
  'que desde la última sincronización el PC publicó el objetivo {objetivo} con los ítems {ids}',
  (objetivo: string, items: string[]) => {
    const actual = mundo();
    actual.prepararAsincrono(async () => {
      actual.movil.congelarElMaterial(materialActualDelPc(actual));
      anadirObjetivoAlPc(actual, objetivo, items);
      await publicarElMaterial(actual, actual.dominio);
    });
  },
);

Then('el móvil tiene el objetivo {objetivo} con los ítems {ids}', async (objetivo: string, items: string[]) => {
  const dominio = await materialDelDominioEnElMovil(mundo());
  const encontrado = presente(
    dominio.objetivos.find((candidato) => candidato.id === objetivo),
    `el objetivo ${objetivo} en el material del móvil`,
  );
  assert.deepEqual([...encontrado.items].sort(), [...items].sort(), `los ítems de ${objetivo} en el móvil`);
});

Given(
  'que contenido\\/borradores\\/ficticio.json tiene, sin aprobar, el objetivo {objetivo} y el ítem {item} de {objetivo}',
  (nuevoObjetivo: string, item: string, deObjetivo: string) => {
    const actual = mundo();
    const fuente = fuenteDeLosApuntes('Texto del borrador');
    actual.material.borrador.objetivos = [
      ...actual.material.borrador.objetivos,
      objetivoDePrueba(nuevoObjetivo, fuente),
    ];
    actual.material.agregarAlBorrador(actual, itemDePrueba(item, deObjetivo, fuente));
  },
);

Then(
  'el material de la nube no tiene el objetivo {objetivo} ni el ítem {item}',
  async (objetivo: string, item: string) => {
    const material = await materialPublicado(mundo());
    assert.ok(!material.objetivos.some((candidato) => candidato.id === objetivo), `la nube tiene ${objetivo}`);
    assert.ok(!material.items.some((candidato) => candidato.id === item), `la nube tiene ${item}`);
  },
);

Then(
  'el material del móvil no tiene el objetivo {objetivo} ni el ítem {item}',
  async (objetivo: string, item: string) => {
    const dominio = await materialDelDominioEnElMovil(mundo());
    assert.ok(!dominio.objetivos.some((candidato) => candidato.id === objetivo), `el móvil tiene ${objetivo}`);
    assert.ok(!dominio.objetivos.some((candidato) => candidato.items.includes(item)), `el móvil tiene ${item}`);
  },
);

// --- MOVI-5.5, 5.7 y 5.8: cortes de conexión y sincronización sin conexión ---
When('la app sincroniza y la conexión se corta antes de terminar', async () => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  actual.movil.clienteDelMovil.cortarTras(0);
  ultimoResultadoDeSincronizar.set(actual, await app.sincronizar());
});

Then(
  'al volver la conexión, la copia del progreso de la nube tiene {int} intentos de {objetivo}',
  async (cantidad: number, objetivo: string) => {
    const actual = mundo();
    const app = await actual.listoAsincrono();
    actual.movil.clienteDelMovil.conectar();
    await app.alVolverLaConexion();
    const copia = presente(await leerCopiaDeLaNube(actual), 'la copia del progreso de la nube');
    assert.equal(intentosEnLaCopia(copia, actual.dominio, objetivo), cantidad);
  },
);

Then('la app dice que la copia se subirá cuando haya conexión', () => {
  const estado = presente(ultimoResultadoDeSincronizar.get(mundo()), 'el resultado de sincronizar');
  assert.equal(estado.resultado, RESULTADO_SIN_CONEXION);
});

Then('la persona puede abrir la sesión de repasos', async () => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  aceptado(app.iniciarSesion({ dominio: actual.dominio, tipo: 'repaso' }));
});

Given(
  'que la persona sincronizó a mano sin conexión con {int} intentos de {objetivo} en el móvil',
  (cantidad: number, objetivo: string) => {
    const actual = mundo();
    actual.contenido().asegurarItemsPorObjetivo(cantidad);
    actual.prepararAsincrono(async () => {
      practicarEnElMovil(actual, { cantidad, objetivo });
      actual.movil.clienteDelMovil.desconectar();
      await actual.aplicacion().sincronizar();
    });
  },
);

// --- MOVI-5.10, 5.11 y 5.12: publicación del material por el PC y pantalla de sincronizar ---
When(
  'la persona aprueba en el PC el objetivo {objetivo} con los ítems {ids}',
  async (objetivo: string, items: string[]) => {
    const actual = mundo();
    const fuente = fuenteDeLosApuntes('Texto aprobado en el PC');
    actual.material.borrador.objetivos = [...actual.material.borrador.objetivos, objetivoDePrueba(objetivo, fuente)];
    items.forEach((item) => {
      actual.material.agregarAlBorrador(actual, itemDePrueba(item, objetivo, fuente));
    });
    await actual.prepararPendientes();
    const pc = actual.aplicacion(PERSONA_DEL_PC);
    [objetivo, ...items].forEach((pieza) => {
      aceptado(pc.aprobarPieza({ dominio: actual.dominio, pieza }));
    });
    await servicioDe(actual).alCambiarElMaterial();
  },
);

Then(
  'el material de la nube tiene el objetivo {objetivo} con los ítems {ids}',
  async (objetivo: string, items: string[]) => {
    const material = await materialPublicado(mundo());
    assert.ok(
      material.objetivos.some((candidato) => candidato.id === objetivo),
      `falta ${objetivo} en la nube`,
    );
    const delObjetivo = material.items.filter((item) => item.objetivo === objetivo).map((item) => item.id);
    assert.deepEqual(delObjetivo.sort(), [...items].sort(), `los ítems de ${objetivo} en la nube`);
  },
);

Given(
  'que contenido\\/ficticio.json tiene el objetivo {objetivo}, que el material de la nube no tiene',
  (objetivo: string) => {
    const actual = mundo();
    actual.prepararAsincrono(async () => {
      await publicarElMaterial(actual, actual.dominio);
      anadirObjetivoAlPc(actual, objetivo, []);
    });
  },
);

Then('el material de la nube tiene el objetivo {objetivo}', async (objetivo: string) => {
  const material = await materialPublicado(mundo());
  assert.ok(
    material.objetivos.some((candidato) => candidato.id === objetivo),
    `falta ${objetivo} en la nube`,
  );
});

Given('que la última sincronización fue el {fecha} y su resultado fue {texto}', (fecha: string, resultado: string) => {
  const actual = mundo();
  assert.ok(
    resultado === RESULTADO_TERMINO || resultado === RESULTADO_SIN_CONEXION,
    `resultado de sincronización no reconocido: «${resultado}»`,
  );
  actual.prepararAsincrono(async () => {
    actual.reloj.fijar(instanteUtc(fecha, HORA_DE_SINCRONIZAR));
    if (resultado === RESULTADO_SIN_CONEXION) {
      actual.movil.clienteDelMovil.desconectar();
    } else {
      actual.movil.clienteDelMovil.conectar();
    }
    await actual.aplicacion().sincronizar();
  });
});

When('la persona abre la pantalla de sincronizar', async () => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  estadoVistoEnPantalla.set(actual, app.consultarSincronizacion());
});

Then('ve que la última sincronización fue el {fecha}', (fecha: string) => {
  const estado = presente(estadoVistoEnPantalla.get(mundo()), 'la pantalla de sincronizar');
  assert.equal(estado.fecha, fecha);
});

Then('ve el resultado {texto}', (resultado: string) => {
  const estado = presente(estadoVistoEnPantalla.get(mundo()), 'la pantalla de sincronizar');
  assert.equal(estado.resultado, resultado);
});
