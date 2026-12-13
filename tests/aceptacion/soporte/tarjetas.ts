import assert from 'node:assert/strict';
import type { EstadoDeTarjeta } from '../../../src/aplicacion/bucl/bucle.ts';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import type { ContextoRespuesta } from '../../../src/aplicacion/comun/sesiones.ts';
import { cerrarBucleSemanal, responder } from './acciones.ts';
import { presente } from './comprobar.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { instanteUtc } from './reloj.ts';

// Soporte de las tarjetas de la prueba de retención (CALI-5 y CALI-6). Los «Dado» no responden nada: van
// anotando en un plan lo que la persona hizo con cada ítem, y un solo `preparar` lo ejecuta al final, en
// orden: responder, dominar el objetivo, el bucle anterior y la prueba de retención.

const HORA = '09:00:00';
const DOMINADO_EL = '2026-03-02';
const DIAS_POR_SEMANA = 7;
const MS_POR_DIA = 86_400_000;
/** Por encima de la confianza alta configurada (80): el ítem se da por seguro. */
const CONFIANZA_SEGURA = 95;
/** Por debajo de ella: el ítem no se da por seguro. */
const CONFIANZA_BAJA = 50;
export const INTENCION_DE_PRUEBA = 'si son las 9:00 y estoy en la mesa, repaso 10 ítems';

/** Cómo llaman las tarjetas a los dos estados (CALI-5). */
export const ETIQUETAS: Readonly<Record<EstadoDeTarjeta, string>> = {
  sigue_en_pie: 'sigue en pie',
  fallada_en_la_prueba: 'fallada en la prueba',
};

/** Una respuesta anterior a la prueba, con la confianza que declaró. */
interface Intento {
  readonly contexto: ContextoRespuesta;
  readonly confianza: number;
}

/** Un ítem de una prueba de retención: lo que la persona hizo con él antes y si lo acierta en la prueba. */
interface ItemDePlan {
  /** El que dice el escenario («I1»), o `undefined` si el ítem es uno cualquiera de los que cuenta. */
  readonly nombre: string | undefined;
  readonly previos: Intento[];
  readonly reservado: boolean;
  readonly seguro: boolean;
  acierta: boolean;
  /** El `id` real en el contenido, cuando el plan se ha ejecutado. */
  id: string | undefined;
}

/** La prueba de retención de un objetivo: qué ítems incluye y qué se espera de ellos. */
class PlanDePrueba {
  readonly items: ItemDePlan[] = [];
  /** Hasta cuántas tarjetas hay que llegar con ítems seguros acertados, para que se enseñen (CALI-5.6). */
  tarjetasMinimas = false;
  /** Con datos suficientes para la silueta de los ítems practicados (CALI-4.5). */
  conSilueta = false;

  readonly objetivo: string;
  readonly semana: number;

  constructor(objetivo: string, semana: number) {
    this.objetivo = objetivo;
    this.semana = semana;
  }

  /** La fecha de la prueba: el objetivo se domina el 2 de marzo y la prueba es a las `semana` semanas. */
  get fecha(): string {
    return new Date(instanteUtc(DOMINADO_EL).getTime() + this.semana * DIAS_POR_SEMANA * MS_POR_DIA)
      .toISOString()
      .slice(0, 10);
  }
}

/** Lo que recuerdan los pasos de las tarjetas entre un «Dado» y un «Entonces». */
class EscenarioDeTarjetas {
  readonly planes: PlanDePrueba[] = [];
  encolado = false;
}

const escenarios = new WeakMap<Mundo, EscenarioDeTarjetas>();

function escenario(mundo: Mundo): EscenarioDeTarjetas {
  const existente = escenarios.get(mundo);
  if (existente !== undefined) {
    return existente;
  }
  const nuevo = new EscenarioDeTarjetas();
  escenarios.set(mundo, nuevo);
  return nuevo;
}

/** La persona hizo, desde el último bucle, la prueba de retención de la semana indicada de estos objetivos. */
export function hacerLaPrueba(mundo: Mundo, peticion: { objetivos: readonly string[]; semana: number }): void {
  const estado = escenario(mundo);
  for (const objetivo of peticion.objetivos) {
    estado.planes.push(new PlanDePrueba(objetivo, peticion.semana));
  }
  if (estado.encolado) {
    return;
  }
  estado.encolado = true;
  mundo.diagnosticoPrevio = false;
  mundo.prepararAntes(() => {
    mundo.reloj.fijar(instanteUtc(DOMINADO_EL, HORA));
    mundo.terminarDiagnosticoSinItems();
  });
  mundo.preparar(() => {
    ejecutarLosPlanes(mundo, estado.planes);
  });
}

/** La persona hizo alguna prueba de retención en el escenario: «acertó N de ellos» habla de sus ítems (CALI-6.3). */
export function hayPruebasDeRetencion(mundo: Mundo): boolean {
  return escenario(mundo).planes.length > 0;
}

function ultimoPlan(mundo: Mundo): PlanDePrueba {
  return presente(escenario(mundo).planes.at(-1), 'una prueba de retención hecha: falta el «Dado» que la cuenta');
}

function planDe(mundo: Mundo, objetivo: string): PlanDePrueba {
  return presente(
    escenario(mundo).planes.find((plan) => plan.objetivo === objetivo),
    `la prueba de retención de ${objetivo}`,
  );
}

/** Todas las pruebas incluyen `seguros` ítems dados por seguros y `otros` con menos confianza. */
export function incluirItems(mundo: Mundo, cantidad: { seguros: number; otros: number; desde: number }): void {
  assert.ok(
    CONFIANZA_SEGURA >= cantidad.desde && CONFIANZA_BAJA < cantidad.desde,
    'La confianza de los ítems no encaja',
  );
  for (const plan of escenario(mundo).planes) {
    for (let numero = 0; numero < cantidad.seguros; numero += 1) {
      plan.items.push(itemCualquiera(true));
    }
    for (let numero = 0; numero < cantidad.otros; numero += 1) {
      plan.items.push(itemCualquiera(false));
    }
  }
}

/** Un ítem sin nombre, respondido en práctica con una confianza que lo da por seguro o no. */
function itemCualquiera(seguro: boolean): ItemDePlan {
  const confianza = seguro ? CONFIANZA_SEGURA : CONFIANZA_BAJA;
  return itemDePlan(undefined, { seguro, previos: [{ contexto: 'practica', confianza }] });
}

function itemDePlan(
  nombre: string | undefined,
  datos: { seguro: boolean; previos: Intento[]; reservado?: boolean },
): ItemDePlan {
  return { nombre, reservado: false, ...datos, acierta: true, id: undefined };
}

/** Un ítem con nombre que la persona respondió con estos intentos antes de la prueba (la última del plan). */
export function intentosPrevios(mundo: Mundo, peticion: { item: string; previos: readonly Intento[] }): void {
  const confianzaFinal = peticion.previos.at(-1)?.confianza ?? 0;
  ultimoPlan(mundo).items.push(
    itemDePlan(peticion.item, {
      seguro: confianzaFinal >= CONFIANZA_SEGURA,
      previos: [...peticion.previos],
    }),
  );
}

/** Un ítem con nombre, reservado de la prueba, que se responde en ella con esta confianza. */
export function reservadoDeLaPrueba(mundo: Mundo, peticion: { item: string; confianza: number }): void {
  ultimoPlan(mundo).items.push(
    itemDePlan(peticion.item, {
      seguro: false,
      reservado: true,
      previos: [{ contexto: 'retencion', confianza: peticion.confianza }],
    }),
  );
}

/**
 * En cada prueba, `aciertos` de los ítems del grupo de `total` ítems se aciertan y el resto se falla; sin
 * `total`, el grupo es el de los ítems dados por seguros.
 */
export function acertar(mundo: Mundo, grupo: { aciertos: number; total?: number }): void {
  for (const plan of escenario(mundo).planes) {
    const items = plan.items.filter((item) => !item.reservado);
    const seguros = items.filter((item) => item.seguro);
    const otros = items.filter((item) => !item.seguro);
    const delGrupo =
      grupo.total === undefined ? seguros : [seguros, otros].find((lista) => lista.length === grupo.total);
    presente(delGrupo, `un grupo de ${String(grupo.total)} ítems en la prueba de ${plan.objetivo}`).forEach(
      (item, posicion) => {
        item.acierta = posicion < grupo.aciertos;
      },
    );
  }
}

/** El ítem con nombre de la prueba de `objetivo` tiene una tarjeta en ese estado: es seguro y se acierta o no. */
export function conTarjeta(mundo: Mundo, peticion: { item: string; objetivo: string; estado: EstadoDeTarjeta }): void {
  const plan =
    escenario(mundo).planes.find((candidato) => candidato.objetivo === peticion.objetivo) ??
    crearPlan(mundo, peticion.objetivo);
  const item = itemDePlan(peticion.item, {
    seguro: true,
    previos: [{ contexto: 'practica', confianza: CONFIANZA_SEGURA }],
  });
  item.acierta = peticion.estado === 'sigue_en_pie';
  plan.items.push(item);
  plan.tarjetasMinimas = true;
}

function crearPlan(mundo: Mundo, objetivo: string): PlanDePrueba {
  hacerLaPrueba(mundo, { objetivos: [objetivo], semana: 4 });
  return planDe(mundo, objetivo);
}

/** El objetivo tiene tantos ítems practicados como pide el mínimo de las pantallas: hay silueta. */
export function conDatosParaLaSilueta(mundo: Mundo, objetivo: string): void {
  planDe(mundo, objetivo).conSilueta = true;
}

/** Hace que haya siluetas y tarjetas por enseñar en O1: una prueba de la semana 4 con tarjetas y silueta. */
export function conSiluetasYTarjetas(mundo: Mundo): void {
  const plan = crearPlan(mundo, 'O1');
  plan.tarjetasMinimas = true;
  plan.conSilueta = true;
}

function nuevoId(mundo: Mundo, objetivo: string): string {
  const contenido = mundo.contenido();
  const antes = contenido.items.length;
  contenido.agregarItems(objetivo, 1);
  return presente(contenido.items[antes], `el ítem nuevo de ${objetivo}`).id;
}

/** Crea en el contenido los ítems del plan, con `id` real: primero los que tienen nombre, para que nadie se lo quite. */
function crearLosItems(mundo: Mundo, plan: PlanDePrueba): void {
  const contenido = mundo.contenido();
  for (const item of plan.items.filter((candidato) => candidato.nombre !== undefined)) {
    item.id = contenido.asegurarItem(presente(item.nombre, 'el nombre del ítem'), plan.objetivo).id;
  }
  for (const item of plan.items.filter((candidato) => candidato.nombre === undefined)) {
    item.id = nuevoId(mundo, plan.objetivo);
  }
  for (const item of plan.items) {
    const id = presente(item.id, 'el id del ítem');
    if (item.reservado) {
      contenido.reservar(id);
    }
    if (item.previos.some((previo) => previo.contexto === 'exploracion')) {
      contenido.cambiarItem(id, { tipo: 'problema' });
    }
  }
}

/** Añade los ítems seguros y acertados, y los ítems con poca confianza, que faltan para llegar al mínimo de las pantallas. */
function completarElPlan(mundo: Mundo, plan: PlanDePrueba): void {
  const minimo = parametroNumerico(mundo.parametros, 'minimo_items_calibracion_visual');
  const practicados = (): number => plan.items.filter((item) => !item.reservado).length;
  if (plan.tarjetasMinimas) {
    while (plan.items.filter((item) => item.seguro && !item.reservado).length < minimo) {
      plan.items.push(itemCualquiera(true));
    }
  }
  while (plan.conSilueta && practicados() < minimo) {
    plan.items.push(itemCualquiera(false));
  }
}

function diaAntes(fecha: string): string {
  return new Date(instanteUtc(fecha).getTime() - MS_POR_DIA).toISOString().slice(0, 10);
}

function ejecutarLosPlanes(mundo: Mundo, planes: readonly PlanDePrueba[]): void {
  for (const plan of planes) {
    completarElPlan(mundo, plan);
    crearLosItems(mundo, plan);
    for (const item of plan.items.filter((candidato) => !candidato.reservado)) {
      for (const previo of item.previos) {
        responder(mundo, { item: presente(item.id, 'el id del ítem'), correcta: true, ...previo });
      }
      // Una exploración o una prepregunta no es intento del ítem: sin uno de práctica el objetivo no se domina y la
      // prueba de retención no se acepta. La confianza es baja, para que el ítem no cuente como seguro.
      if (!item.previos.some((previo) => previo.contexto === 'practica')) {
        responder(mundo, {
          item: presente(item.id, 'el id del ítem'),
          correcta: true,
          contexto: 'practica',
          confianza: CONFIANZA_BAJA,
        });
      }
    }
    aceptado(mundo.aplicacion().evaluarObjetivo({ dominio: mundo.dominio, objetivo: plan.objetivo }));
  }
  const fecha = presente(planes[0], 'una prueba de retención').fecha;
  mundo.reloj.fijar(instanteUtc(diaAntes(fecha), HORA));
  cerrarBucleSemanal(mundo, INTENCION_DE_PRUEBA);
  mundo.reloj.fijar(instanteUtc(fecha, HORA));
  for (const plan of planes) {
    mundo.sesion = aceptado(
      mundo.aplicacion().iniciarSesion({ dominio: mundo.dominio, tipo: 'retencion', objetivo: plan.objetivo }),
    );
    for (const item of plan.items) {
      const id = presente(item.id, 'el id del ítem');
      const confianza = item.reservado ? item.previos[0]?.confianza : undefined;
      responder(mundo, { item: id, correcta: item.acierta, contexto: 'retencion', confianza });
    }
  }
}

/** Los ítems de la prueba de `objetivo` (o de la última prueba) que se dan por seguros, o los que no. */
export function itemsDelPlan(mundo: Mundo, seguros: boolean): readonly string[] {
  return ultimoPlan(mundo)
    .items.filter((item) => item.seguro === seguros && !item.reservado)
    .map((item) => presente(item.id, 'el id del ítem'));
}

/** La confianza que declaró el ítem en su último intento antes de la prueba. */
export function confianzaPrevia(mundo: Mundo, item: string): number {
  const encontrado = escenario(mundo)
    .planes.flatMap((plan) => plan.items)
    .find((candidato) => candidato.id === item);
  return presente(encontrado?.previos.at(-1), `lo que respondió la persona en ${item}`).confianza;
}
