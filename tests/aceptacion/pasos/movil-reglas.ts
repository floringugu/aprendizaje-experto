import assert from 'node:assert/strict';
import { After, Before, Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import {
  ESTADO_HECHA,
  ESTADO_PENDIENTE,
  TIPO_CORREGIR,
  UID_DEL_DUENO,
  VERSION_DE_LA_COPIA,
  rutaDelManifiestoDeLaCopia,
  rutaDeUnTrozoDeUnaPeticion,
  rutaDelMaterial,
  rutaDeUnaPeticion,
} from '../../../src/aplicacion/movil/rutas.ts';
import { presente } from '../soporte/comprobar.ts';
import { intentosEnLaCopia } from '../soporte/copia-del-progreso.ts';
import { itemDePrueba } from '../soporte/escenario-material.ts';
import { pedirCorreccionEnElMovil, prepararAbiertaDeMovil } from '../soporte/movil-abiertas.ts';
import {
  dejarPeticionEnLaNube,
  documentoDelMaterial,
  leerCopiaDeLaNube,
  materialDeLaNube,
  peticionesDeCorregir,
  prepararCopiaEnLaNube,
} from '../soporte/movil-nube.ts';
import { practicarEnElMovil } from '../soporte/movil-practica.ts';
import { NubeDelEmulador } from '../soporte/movil-reglas-nube.ts';
import {
  abrirLasReglas,
  baseDeDatosDe,
  cerrarLasReglas,
  esRechazoDeLasReglas,
  intentar,
  sesionDeLasReglas,
  vistaDelEmulador,
} from '../soporte/movil-reglas.ts';
import type { Cuenta, Firestore } from '../soporte/movil-reglas.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { soloFecha } from '../soporte/reloj.ts';

// Pasos de MOVI-1: las reglas de seguridad de la nube (`firebase/firestore.rules`), probadas contra el emulador de Firestore.
// También viven aquí los pasos de la copia de la nube y del material que comparten MOVI-1 y MOVI-5.

const ID_PETICION_I8 = 'peticion-i8';

const CUENTAS: Readonly<Record<string, Cuenta>> = {
  'una app que no ha entrado en la nube': 'ninguna',
  'una app que entró con otra cuenta': 'otra',
  'la app': 'dueno',
};

defineParameterType({
  name: 'quien_en_la_nube',
  regexp: /una app que no ha entrado en la nube|una app que entró con otra cuenta|la app/,
  transformer: (quien: string): Cuenta => presente(CUENTAS[quien], `quién es «${quien}»`),
});

// Admite comillas anidadas, como «subir un trozo de «libro.pdf»» en el esquema de MOVI-1.1.
defineParameterType({
  name: 'intento_en_la_nube',
  regexp: /«((?:[^«»]|«[^«»]*»)+)»/,
  transformer: (accion: string) => accion,
});

Before({ tags: '@MOVI-1' }, function (this: Mundo) {
  this.prepararAsincrono(async () => {
    const sesion = await abrirLasReglas(this);
    this.movil.vista = vistaDelEmulador(sesion.entorno);
    this.movil.nubeDelMovil = new NubeDelEmulador(baseDeDatosDe(sesion.entorno, 'dueno'));
  });
});

After({ tags: '@MOVI-1' }, async function (this: Mundo) {
  await cerrarLasReglas(this);
});

async function ejecutarAccionContraLasReglas(actual: Mundo, db: Firestore, accion: string): Promise<void> {
  if (accion === 'leer la copia del progreso') {
    await db.doc(rutaDelManifiestoDeLaCopia(UID_DEL_DUENO)).get();
    return;
  }
  if (accion === 'mandar su copia del progreso') {
    await db.doc(rutaDelManifiestoDeLaCopia(UID_DEL_DUENO)).set({ version: VERSION_DE_LA_COPIA, trozos: 0 });
    return;
  }
  if (accion === 'leer el material') {
    await db.doc(rutaDelMaterial(UID_DEL_DUENO, actual.dominio)).get();
    return;
  }
  if (accion === 'pedir a la IA que corrija I8') {
    await db.doc(rutaDeUnaPeticion(UID_DEL_DUENO, ID_PETICION_I8)).set({
      tipo: TIPO_CORREGIR,
      estado: ESTADO_PENDIENTE,
      creada: actual.reloj.ahora().getTime(),
      campos: { dominio: actual.dominio, item: 'I8', respuesta: 'Respuesta', confianza: actual.confianza },
    });
    return;
  }
  if (accion === 'subir un trozo de «libro.pdf»') {
    await db
      .doc(rutaDeUnTrozoDeUnaPeticion(UID_DEL_DUENO, 'peticion-libro', 0))
      .set({ bytes: new Uint8Array([1, 2, 3]) });
    return;
  }
  await ejecutarEscrituraProhibidaAlDueno(actual, db, accion);
}

async function ejecutarEscrituraProhibidaAlDueno(actual: Mundo, db: Firestore, accion: string): Promise<void> {
  if (accion === 'añadir el ítem I99 de O1 al material') {
    const base = actual.contenido().toContenido();
    const conI99 = { ...base, items: [...base.items, itemDePrueba('I99', 'O1')] };
    await db.doc(rutaDelMaterial(UID_DEL_DUENO, actual.dominio)).set({ ...documentoDelMaterial(conI99) });
    return;
  }
  if (accion === 'escribir el resultado de la petición de I8') {
    await db.doc(rutaDeUnaPeticion(UID_DEL_DUENO, ID_PETICION_I8)).update({ resultado: { corregida: true } });
    return;
  }
  if (accion === 'marcar como hecha la petición de I8') {
    await db.doc(rutaDeUnaPeticion(UID_DEL_DUENO, ID_PETICION_I8)).update({ estado: ESTADO_HECHA });
    return;
  }
  throw new Error(`Acción contra las reglas no reconocida: «${accion}»`);
}

// --- la copia del progreso en la nube (compartida con MOVI-5) ---
Given(
  'que la copia del progreso de la nube tiene {int} intentos de {objetivo}',
  (cantidad: number, objetivo: string) => {
    prepararCopiaEnLaNube(mundo(), cantidad, objetivo);
  },
);

async function comprobarIntentosEnLaCopiaDeLaNube(cantidad: number, objetivo: string): Promise<void> {
  const actual = mundo();
  await actual.prepararPendientes();
  const copia = presente(await leerCopiaDeLaNube(actual), 'la copia del progreso de la nube');
  assert.equal(intentosEnLaCopia(copia, actual.dominio, objetivo), cantidad, `intentos de ${objetivo} en la nube`);
}

Then('la copia del progreso de la nube tiene {int} intentos de {objetivo}', comprobarIntentosEnLaCopiaDeLaNube);
Then('la copia del progreso de la nube sigue teniendo {int} intentos de {objetivo}', comprobarIntentosEnLaNube);

function comprobarIntentosEnLaNube(cantidad: number, objetivo: string): Promise<void> {
  return comprobarIntentosEnLaCopiaDeLaNube(cantidad, objetivo);
}

// --- MOVI-1.1 y MOVI-1.3: intentos que las reglas rechazan ---
Given('que la petición de corregir {item} está en la cola de la IA, sin resultado', (item: string) => {
  const actual = mundo();
  actual.prepararAsincrono(() =>
    dejarPeticionEnLaNube(actual, {
      id: ID_PETICION_I8,
      tipo: TIPO_CORREGIR,
      estado: ESTADO_PENDIENTE,
      campos: {
        dominio: actual.dominio,
        item,
        respuesta: 'Respuesta de la persona',
        confianza: actual.confianza,
        respondida: soloFecha(actual.reloj.ahora()),
      },
    }),
  );
});

When('{quien_en_la_nube} intenta {intento_en_la_nube}', async (cuenta: Cuenta, accion: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const sesion = sesionDeLasReglas(actual);
  const db = baseDeDatosDe(sesion.entorno, cuenta);
  await intentar(sesion, () => ejecutarAccionContraLasReglas(actual, db, accion));
});

Then('la nube no se lo permite', () => {
  const rechazo = sesionDeLasReglas(mundo()).ultimoIntento;
  assert.ok(rechazo !== undefined, 'no se ha hecho ningún intento contra las reglas de la nube');
  assert.ok(rechazo !== null && esRechazoDeLasReglas(rechazo), 'la nube dejó pasar un intento prohibido');
});

Then('el material de la nube no tiene el ítem {item}', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const material = presente(await materialDeLaNube(actual), 'el material publicado en la nube');
  assert.ok(!material.items.some((candidato) => candidato.id === item), `el material de la nube tiene ${item}`);
});

Then('la petición de corregir {item} está en la cola de la IA', async (item: string) => {
  const actual = mundo();
  await actual.prepararPendientes();
  const peticiones = await peticionesDeCorregir(actual, item);
  assert.equal(peticiones.length, 1, `peticiones de corregir ${item} en la cola`);
});

// --- MOVI-1.2: con la cuenta del dueño, la app manda su copia y sus peticiones y lee el material ---
When(
  'la app manda su copia del progreso con {int} intentos de {objetivo}',
  async (cantidad: number, objetivo: string) => {
    const actual = mundo();
    prepararAbiertaDeMovil(actual, 'I8', objetivo);
    await actual.prepararPendientes();
    practicarEnElMovil(actual, { cantidad, objetivo });
    await actual.aplicacion().sincronizar();
  },
);

When('pide a la IA que corrija {item}', async (item: string) => {
  await pedirCorreccionEnElMovil(mundo(), item);
});

Then(/^(?:la app|el móvil) tiene el material de «([^»]*)»$/, async (dominio: string) => {
  const app = await mundo().listoAsincrono();
  assert.ok(
    app.consultarMaterialDelMovil().some((material) => material.dominio === dominio),
    `el móvil no tiene el material de «${dominio}»`,
  );
});
