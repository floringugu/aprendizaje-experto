import assert from 'node:assert/strict';
import type {
  EstudioDelExperimento,
  ItemDelExperimento,
  ItemReleido,
  Mitad,
  PruebaDelExperimento,
  ResultadoDelExperimento,
  SeccionDeExperimento,
} from '../../../src/aplicacion/cali/experimento.ts';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import { responder } from './acciones.ts';
import { respuestaPara } from './contenido.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { aPantalla } from './pantalla-abierta.ts';
import { MS_POR_DIA, instanteUtc, soloFecha } from './reloj.ts';

// Soporte del experimento de releer frente a recuperar (CALI-7 a CALI-13). Los «Dado» no llaman a la
// aplicación: anotan en un plan lo que la persona hizo, y un solo `preparar` lo ejecuta al final por etapas
// (como `tarjetas.ts`). Los «Cuando» piden la etapa que les toca con `avanzarHasta`, que no repite ninguna.

export const OBJETIVO = 'O2';
const HORA = '09:00:00';
const FIN_DEL_ESTUDIO_POR_DEFECTO = '2026-03-02';
const MS_POR_SEGUNDO = 1000;
const SEMILLAS_PROBADAS = 50;
const ACIERTOS_POR_DEFECTO = 6;
const CONFIANZA_POR_DEFECTO = 50;
/** Lo que dura el estudio de cada mitad si el escenario no dice nada: la releída nunca dura menos que la recuperada. */
const SEGUNDOS_POR_DEFECTO = 200;

export type Etapa = 'preparado' | 'empezado' | 'estudiado' | 'terminado';
const ORDEN: readonly Etapa[] = ['preparado', 'empezado', 'estudiado', 'terminado'];
export type Pantalla = 'hoy' | 'ajustes';

/** Estrecha `aPantalla` a las dos pantallas de la app que llevan el experimento; falla con cualquier otra. */
export function pantallaDe(nombre: string): Pantalla {
  const pantalla = aPantalla(nombre);
  assert.ok(pantalla === 'hoy' || pantalla === 'ajustes', `La pantalla «${nombre}» no tiene experimento`);
  return pantalla;
}
/** Dónde tiene que estar un ítem: en una mitad concreta o en el experimento, sin importar en cuál. */
type Lugar = Mitad | 'cualquiera';

export interface PorMitad<T> {
  releida: T;
  recuperada: T;
}

/** Lo que la persona hizo con el experimento de un escenario y lo que la aplicación le ha ido devolviendo. */
export class PlanDeExperimento {
  /** Ítems no reservados de O2; sin decirlo, justo los del experimento. */
  noReservados: number | undefined;
  respondidos = 0;
  reservados = 0;
  /** Hubo antes otro experimento terminado, con sus 20 ítems fuera de la elección del siguiente (CALI-8.7). */
  anterior = false;
  /** El día del estudio; sin decirlo, el 2 de marzo o hoy si ya pasó. */
  fecha: string | undefined;
  diasHastaLaPrueba: number | undefined;
  fechaDeLaPrueba: string | undefined;
  readonly aciertos: PorMitad<number> = { releida: ACIERTOS_POR_DEFECTO, recuperada: ACIERTOS_POR_DEFECTO };
  readonly confianza: PorMitad<number> = { releida: CONFIANZA_POR_DEFECTO, recuperada: CONFIANZA_POR_DEFECTO };
  readonly confianzaPorItem = new Map<string, number>();
  readonly segundosDeEstudio: PorMitad<number> = { releida: SEGUNDOS_POR_DEFECTO, recuperada: SEGUNDOS_POR_DEFECTO };
  readonly lugares = new Map<string, Lugar>();
  readonly fallan = new Set<string>();
  respondidosEnLaPrueba: number | undefined;
  cancelar = false;
  pedida: Etapa | undefined;
  alcanzada = -1;
  encolado = false;
  // Lo que devolvió la aplicación.
  items: readonly ItemDelExperimento[] = [];
  estudio: EstudioDelExperimento | undefined;
  prueba: PruebaDelExperimento | undefined;
  resultado: ResultadoDelExperimento | undefined;
  finDelEstudio: string | undefined;
  // Lo último que vio la persona.
  pantalla: Pantalla | undefined;
  releido: ItemReleido | undefined;
  /** Lo que enseñaron las pantallas y las sesiones abiertas, para comprobar que no nombran el experimento (CALI-7.1). */
  readonly vistas: unknown[] = [];
  /** Las filas de cada CSV antes de cancelar (CALI-7.4). */
  filasAntes: Readonly<Record<string, number>> = {};
  /** Los ítems que se reparten sin experimento (CALI-8.4, CALI-8.6) y los repartos que salieron. */
  elegidos: readonly { item: string; tipo: string }[] = [];
  readonly repartos: (readonly ItemDelExperimento[])[] = [];
  /** Los ítems que presentó la última sesión que preparó la aplicación (CALI-9.6). */
  presentados: readonly string[] = [];
  /** Segundos que tardó la persona en el ítem recuperado anterior (CALI-9.5). */
  tardo = 0;
}

const planes = new WeakMap<Mundo, PlanDeExperimento>();

export function plan(mundo: Mundo): PlanDeExperimento {
  const existente = planes.get(mundo);
  if (existente !== undefined) {
    return existente;
  }
  const nuevo = new PlanDeExperimento();
  planes.set(mundo, nuevo);
  return nuevo;
}

/** Hay un resultado de experimento que enseñar: abrir una tarjeta habla de él y no del bucle (CALI-11.9). */
export function hayResultado(mundo: Mundo): boolean {
  return plan(mundo).resultado !== undefined || plan(mundo).pedida === 'terminado';
}

export function itemsPorExperimento(mundo: Mundo): number {
  return 2 * parametroNumerico(mundo.parametros, 'experimento_items_por_mitad');
}

/** Pone la fecha, a las 9:00; el reloj solo avanza. */
export function irAlDia(mundo: Mundo, fecha: string): void {
  const destino = instanteUtc(fecha, HORA);
  if (destino.getTime() > mundo.reloj.ahora().getTime()) {
    mundo.reloj.fijar(destino);
  }
}

export function sumarDias(fecha: string, dias: number): string {
  return soloFecha(new Date(instanteUtc(fecha).getTime() + dias * MS_POR_DIA));
}

/** El día en que la prueba está disponible, o el que dijo el escenario que se hizo. */
export function diaDeLaPrueba(mundo: Mundo): string {
  const datos = plan(mundo);
  const fin = datos.finDelEstudio ?? datos.fecha ?? FIN_DEL_ESTUDIO_POR_DEFECTO;
  const plazo = datos.diasHastaLaPrueba ?? parametroNumerico(mundo.parametros, 'experimento_plazo_prueba_dias');
  return datos.fechaDeLaPrueba ?? sumarDias(fin, plazo);
}

export function seccion(mundo: Mundo, pantalla: Pantalla): SeccionDeExperimento {
  return aceptado(mundo.listo().consultarExperimento({ dominio: mundo.dominio, pantalla }));
}

/** La pantalla que abrió la persona: la que dice el paso con fecha o, si no, la que abrió el paso de PANT. */
export function pantallaAbierta(mundo: Mundo): Pantalla {
  const vista = plan(mundo).pantalla;
  if (vista !== undefined) {
    return vista;
  }
  const abierta = mundo.pantallas.pantalla;
  return abierta?.ok === true && abierta.valor.pantalla === 'hoy' ? 'hoy' : 'ajustes';
}

/** La persona abre esa pantalla de la app del móvil y lee su sección: el paso falla si la pantalla no se abre. */
export function abrirEnLaApp(mundo: Mundo, pantalla: Pantalla): SeccionDeExperimento {
  plan(mundo).pantalla = pantalla;
  return seccion(mundo, pantalla);
}

/** La sección de la pantalla que la persona tiene abierta. */
export function seccionAbierta(mundo: Mundo): SeccionDeExperimento {
  return seccion(mundo, pantallaAbierta(mundo));
}

/** Pide que el escenario llegue, al menos, a esa etapa antes de que la persona haga nada. */
export function pedirEtapa(mundo: Mundo, etapa: Etapa): void {
  const datos = plan(mundo);
  if (datos.pedida === undefined || ORDEN.indexOf(etapa) > ORDEN.indexOf(datos.pedida)) {
    datos.pedida = etapa;
  }
  if (!datos.encolado) {
    datos.encolado = true;
    mundo.preparar(() => {
      if (datos.pedida !== undefined) {
        avanzarHasta(mundo, datos.pedida);
      }
    });
  }
}

/** Lleva el experimento hasta la etapa, sin repetir las ya hechas. */
export function avanzarHasta(mundo: Mundo, etapa: Etapa): void {
  mundo.listo();
  const datos = plan(mundo);
  const destino = ORDEN.indexOf(etapa);
  while (datos.alcanzada < destino) {
    datos.alcanzada += 1;
    const siguiente = ORDEN[datos.alcanzada];
    if (siguiente === 'preparado') {
      prepararContenido(mundo, datos);
    } else if (siguiente === 'empezado') {
      empezar(mundo, datos);
    } else if (siguiente === 'estudiado') {
      estudiar(mundo, datos);
      if (datos.cancelar) {
        aceptado(mundo.aplicacion().cancelarExperimento({ dominio: mundo.dominio }));
      }
    } else if (!datos.cancelar) {
      hacerLaPrueba(mundo, datos);
    }
  }
}

/** O2 con los ítems del escenario: los que nombra, los respondidos y los reservados; el resto, sin ningún intento. */
function prepararContenido(mundo: Mundo, datos: PlanDeExperimento): void {
  const contenido = mundo.contenido();
  const nombrados = new Set([...datos.lugares.keys(), ...datos.fallan, ...datos.confianzaPorItem.keys()]);
  nombrados.forEach((id) => contenido.asegurarItem(id, OBJETIVO));
  const total = (datos.noReservados ?? itemsPorExperimento(mundo)) + (datos.anterior ? itemsPorExperimento(mundo) : 0);
  contenido.agregarItems(OBJETIVO, Math.max(0, total - contenido.itemsDe(OBJETIVO).length));
  contenido.agregarItems(OBJETIVO, Math.max(0, datos.reservados - contenido.reservados(OBJETIVO).length), {
    reservado: true,
  });
  contenido
    .itemsDe(OBJETIVO)
    .filter((item) => !nombrados.has(item.id))
    .slice(0, datos.respondidos)
    .forEach((item) => {
      responder(mundo, { item: item.id, correcta: true });
    });
}

function cumpleLoPedido(datos: PlanDeExperimento, items: readonly ItemDelExperimento[]): boolean {
  return [...datos.lugares].every(([id, lugar]) => {
    const encontrado = items.find((candidato) => candidato.item === id);
    return encontrado !== undefined && (lugar === 'cualquiera' || encontrado.mitad === lugar);
  });
}

/** Empieza el experimento con la primera semilla que deja cada ítem nombrado donde dice el escenario. */
function empezar(mundo: Mundo, datos: PlanDeExperimento): void {
  irAlDia(mundo, datos.fecha ?? FIN_DEL_ESTUDIO_POR_DEFECTO);
  const app = mundo.aplicacion();
  for (let semilla = 1; semilla <= SEMILLAS_PROBADAS; semilla += 1) {
    const items = aceptado(app.empezarExperimento({ dominio: mundo.dominio, objetivo: OBJETIVO, semilla }));
    if (cumpleLoPedido(datos, items)) {
      datos.items = items;
      return;
    }
    aceptado(app.cancelarExperimento({ dominio: mundo.dominio }));
  }
  throw new Error(`Ninguna de las ${String(SEMILLAS_PROBADAS)} semillas deja los ítems en su mitad`);
}

/** Reparte `total` ms entre `partes` presentaciones, sin perder ninguno. */
function repartir(total: number, partes: number): number[] {
  return Array.from(
    { length: partes },
    (_, posicion) => Math.floor(total / partes) + (posicion < total % partes ? 1 : 0),
  );
}

/** La persona estudia una presentación del estudio, en la que pasa `ms`: recuperada, la responde; releída, la lee. */
export function estudiarPresentacion(mundo: Mundo, peticion: { item: string; mitad: Mitad; ms: number }): void {
  if (peticion.mitad === 'recuperada') {
    recuperar(mundo, { item: peticion.item, ms: peticion.ms });
    return;
  }
  const app = mundo.aplicacion();
  const visto = aceptado(app.verItemReleido({ dominio: mundo.dominio, item: peticion.item }));
  mundo.reloj.avanzarMs(Math.max(peticion.ms, visto.esperaMinima * MS_POR_SEGUNDO));
  aceptado(app.pasarAlSiguiente({ dominio: mundo.dominio }));
}

/** La persona estudia las dos mitades, presentación a presentación, en una sola sesión. */
function estudiar(mundo: Mundo, datos: PlanDeExperimento): void {
  const estudio = aceptado(mundo.aplicacion().consultarEstudio({ dominio: mundo.dominio }));
  datos.estudio = estudio;
  const repartoDe = (mitad: Mitad): number[] =>
    repartir(
      datos.segundosDeEstudio[mitad] * MS_POR_SEGUNDO,
      estudio.presentaciones.filter((presentacion) => presentacion.mitad === mitad).length,
    );
  const tiempos: PorMitad<number[]> = { releida: repartoDe('releida'), recuperada: repartoDe('recuperada') };
  for (const { item, mitad } of estudio.presentaciones) {
    estudiarPresentacion(mundo, { item, mitad, ms: tiempos[mitad].shift() ?? 0 });
  }
  datos.finDelEstudio = soloFecha(mundo.reloj.ahora());
}

/** Presenta un ítem de la mitad recuperada, deja pasar `ms` y lo responde acertando, con su confianza. */
export function recuperar(mundo: Mundo, peticion: { item: string; ms: number }): void {
  const app = mundo.aplicacion();
  const comun = { dominio: mundo.dominio, item: peticion.item, contexto: 'experimento_estudio' as const };
  mundo.presentado = aceptado(app.presentarItem(comun));
  mundo.reloj.avanzarMs(peticion.ms);
  const item = mundo.contenido().item(peticion.item);
  aceptado(app.responderItem({ ...comun, respuesta: respuestaPara(item, true) }));
  aceptado(app.declararConfianza({ dominio: mundo.dominio, item: peticion.item, confianza: mundo.confianza }));
}

/** La confianza que la persona declaró en la prueba en ese ítem. */
export function confianzaEnLaPrueba(mundo: Mundo, item: string): number {
  const datos = plan(mundo);
  const mitad = datos.items.find((candidato) => candidato.item === item)?.mitad ?? 'releida';
  return datos.confianzaPorItem.get(item) ?? datos.confianza[mitad];
}

/** Los ítems que se fallan en la prueba: los que dice el escenario y, hasta completar, los últimos de cada mitad. */
function itemsQueFallan(datos: PlanDeExperimento): ReadonlySet<string> {
  const fallan = new Set<string>();
  for (const mitad of ['releida', 'recuperada'] as const) {
    const deLaMitad = datos.items.filter((candidato) => candidato.mitad === mitad).map((candidato) => candidato.item);
    const obligados = deLaMitad.filter((item) => datos.fallan.has(item));
    const faltan = deLaMitad.length - datos.aciertos[mitad] - obligados.length;
    assert.ok(faltan >= 0, `No caben los ítems que fallan en la mitad ${mitad}`);
    const libres = deLaMitad.filter((item) => !datos.fallan.has(item));
    [...obligados, ...libres.slice(libres.length - faltan)].forEach((item) => fallan.add(item));
  }
  return fallan;
}

/** El día de la prueba, la persona la hace entera (o hasta `respondidosEnLaPrueba` ítems) y mira el resultado. */
function hacerLaPrueba(mundo: Mundo, datos: PlanDeExperimento): void {
  irAlDia(mundo, diaDeLaPrueba(mundo));
  const app = mundo.aplicacion();
  const prueba = aceptado(app.iniciarPrueba({ dominio: mundo.dominio }));
  datos.prueba = prueba;
  const fallan = itemsQueFallan(datos);
  for (const id of prueba.items.slice(0, datos.respondidosEnLaPrueba ?? prueba.items.length)) {
    responderEnLaPrueba(mundo, { item: id, correcta: !fallan.has(id), confianza: confianzaEnLaPrueba(mundo, id) });
  }
  datos.resultado = aceptado(app.consultarExperimento({ dominio: mundo.dominio, pantalla: 'ajustes' })).resultado;
}

/** Presenta un ítem de la prueba, lo responde y declara su confianza. */
export function responderEnLaPrueba(
  mundo: Mundo,
  peticion: { item: string; correcta: boolean; confianza: number },
): void {
  const app = mundo.aplicacion();
  const comun = { dominio: mundo.dominio, item: peticion.item, contexto: 'experimento_prueba' as const };
  mundo.presentado = aceptado(app.presentarItem(comun));
  const item = mundo.contenido().item(peticion.item);
  aceptado(app.responderItem({ ...comun, respuesta: respuestaPara(item, peticion.correcta) }));
  mundo.feedback = aceptado(
    app.declararConfianza({ dominio: mundo.dominio, item: peticion.item, confianza: peticion.confianza }),
  );
}
