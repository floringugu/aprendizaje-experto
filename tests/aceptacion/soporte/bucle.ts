import assert from 'node:assert/strict';
import type { ContextoRespuesta } from '../../../src/aplicacion/comun/sesiones.ts';
import { cerrarBucleSemanal, responder, responderItems } from './acciones.ts';
import { presente } from './comprobar.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { comprobarDominado, hacerPruebaDeRetencion, irAlDia } from './rangos.ts';
import { MS_POR_DIA } from './reloj.ts';

// Soporte de los pasos del paso 1 del bucle semanal con exploración y prepreguntas (BUCL-2.4, BUCL-2.7):
// la semana de la persona tiene intentos que el acierto sin ayuda no cuenta y otros que sí.

/**
 * Los contextos de la exploración y de la prepregunta. `ContextoRespuesta` aún no los tiene (los añade la
 * etapa 4): están en «Transferencia y exploración (etapa 3)» de docs/areas/MAST.md.
 */
const EXPLORACION = 'exploracion' as unknown as ContextoRespuesta;
const PREPREGUNTA = 'prepregunta' as unknown as ContextoRespuesta;

/** Problemas de un objetivo nuevo en BUCL-2.4: el de exploración y los 4 que se responden después. */
export const PROBLEMAS_CON_EXPLORACION = 5;

/** La persona falla el problema de exploración de un objetivo: el primer problema que tiene (AYUD-5). */
export function fallarExploracion(mundo: Mundo, objetivo: string): void {
  const problema = mundo
    .contenido()
    .itemsDe(objetivo)
    .find((item) => item.tipo === 'problema');
  responder(mundo, {
    item: presente(problema, `un problema de ${objetivo}`).id,
    correcta: false,
    contexto: EXPLORACION,
  });
}

/** La persona falla las prepreguntas indicadas de un objetivo (AYUD-8). */
export function fallarPrepreguntas(mundo: Mundo, objetivo: string, items: readonly string[]): void {
  for (const item of items) {
    assert.equal(mundo.contenido().item(item).objetivo, objetivo, `${item} no es de ${objetivo}`);
    responder(mundo, { item, correcta: false, contexto: PREPREGUNTA });
  }
}

/**
 * La persona responde en práctica, sin ayuda, `total` ítems del objetivo que todavía no ha respondido (no los
 * de la exploración ni las prepreguntas, que ya tienen un intento) y acierta `aciertos` de ellos.
 */
export function responderIntentosNuevos(
  mundo: Mundo,
  objetivo: string,
  intentos: { readonly aciertos: number; readonly total: number },
): void {
  const nuevos = mundo
    .contenido()
    .itemsDe(objetivo)
    .filter((item) => !mundo.intentos.has(item.id))
    .slice(0, intentos.total);
  assert.equal(
    nuevos.length,
    intentos.total,
    `A ${objetivo} le faltan ítems sin responder para ${String(intentos.total)} intentos`,
  );
  responderItems(mundo, { items: nuevos, aciertos: intentos.aciertos });
}

// --- BUCL-4: los cambios de rango desde el bucle anterior -------------------------------------------
//
// El rango de «entonces» se calcula con los datos hasta la fecha del bucle anterior y no se guarda, así que
// el soporte no escribe ningún rango: deja intentos, dominios y pruebas de retención con sus fechas, como
// MAST-9, y el escenario dice cuándo mira cada rango.

const ACIERTO_DE_BRONCE: Readonly<Record<string, number>> = { 'Bronce I': 0.3, 'Bronce II': 0.55, 'Bronce III': 0.75 };
const ACIERTO_DOMINADO = 0.85;
/** Las pruebas de retención configuradas en los antecedentes de BUCL-4: a 1 y a 4 semanas de dominarlo. */
const DIAS_DE_LA_PRIMERA_PRUEBA = 7;
const DIAS_DE_LA_SEGUNDA_PRUEBA = 28;
/** Diamante en el bucle anterior: dominado hace 5 semanas, con las dos pruebas ya hechas. */
const DIAS_DOMINADO_SI_YA_ERA_DIAMANTE = 35;
/** Oro en el bucle anterior o Diamante hoy: dominado hace 3 semanas, para que la segunda prueba toque hoy. */
const DIAS_DOMINADO_SI_ES_ORO_O_DIAMANTE = 21;
const NIVEL_DE_PLATA = 2;
const NIVEL_DE_ORO = 3;
const NIVEL_DE_DIAMANTE = 4;

/** Un paso de la historia de un objetivo, en su fecha. */
export interface Evento {
  readonly fecha: string;
  readonly aplicar: (mundo: Mundo) => void;
}

function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * MS_POR_DIA).toISOString().slice(0, 'AAAA-MM-DD'.length);
}

/** 0 sin rango, 1 Bronce (con sus tres niveles), 2 Plata, 3 Oro y 4 Diamante. */
function nivelDe(estado: string): number {
  if (estado === 'sin rango') {
    return 0;
  }
  return estado.startsWith('Bronce') ? 1 : ['Plata', 'Oro', 'Diamante'].indexOf(estado) + NIVEL_DE_PLATA;
}

/** «en «Plata»» o «sin rango» → «Plata» o «sin rango». */
export function sinComillas(estado: string): string {
  return estado.replace(/^en «/, '').replace(/»$/, '');
}

/** Cada «O1 estaba en «Plata» y O2 en «Bronce I»» → { O1: 'Plata', O2: 'Bronce I' }. */
export function estadosDeLosObjetivos(texto: string): Readonly<Record<string, string>> {
  const pares = [...texto.matchAll(/(O\d+)(?: (?:estaba|está|sigue))? (sin rango|en «[^»]+»)/g)];
  assert.notEqual(pares.length, 0, `No hay ningún objetivo con su rango en «${texto}»`);
  return Object.fromEntries(pares.map((par) => [par[1] ?? '', sinComillas(par[2] ?? '')]));
}

/** La persona responde los ítems del objetivo con esa fracción de aciertos ese día; recoge lo que le devuelve la aplicación. */
function acertarEl(mundo: Mundo, peticion: { objetivo: string; fecha: string; fraccion: number }): void {
  irAlDia(mundo, peticion.fecha);
  const items = mundo.contenido().itemsDe(peticion.objetivo);
  const aciertos = Math.round(peticion.fraccion * items.length);
  items.forEach((item, posicion) => {
    mundo.bucle.avisos.push(responder(mundo, { item: item.id, correcta: posicion < aciertos }));
  });
  aceptado(mundo.aplicacion().evaluarObjetivo({ dominio: mundo.dominio, objetivo: peticion.objetivo }));
}

/** Deja el objetivo con el acierto de ese estado de Bronce; si quedara dominado, falla aquí y no en el bucle. */
export function acertarComoBronce(mundo: Mundo, peticion: { objetivo: string; fecha: string; estado: string }): void {
  acertarEl(mundo, { ...peticion, fraccion: ACIERTO_DE_BRONCE[peticion.estado] ?? 0 });
  comprobarDominado(mundo, peticion.objetivo, false);
}

export function dominarElDia(mundo: Mundo, peticion: { objetivo: string; fecha: string }): void {
  acertarEl(mundo, { ...peticion, fraccion: ACIERTO_DOMINADO });
  comprobarDominado(mundo, peticion.objetivo, true);
}

/**
 * Lo que hay que hacer para que el objetivo esté en `antes` el día del bucle anterior y en `ahora` el de hoy.
 * Los eventos de Plata, Oro y Diamante se fechan para que su rango dependa de las fechas: sin ninguna prueba
 * hecha es Plata (MAST-9.5), con la primera Oro y con las dos Diamante.
 */
export function eventosDeRango(
  objetivo: string,
  tramo: { antes: string; ahora: string; fechaAntes: string; fechaAhora: string },
): readonly Evento[] {
  const { antes, ahora, fechaAntes, fechaAhora } = tramo;
  const nivelAntes = nivelDe(antes);
  const nivelAhora = nivelDe(ahora);
  const eventos: Evento[] = [];
  const en = (fecha: string, aplicar: (mundo: Mundo) => void): void => {
    eventos.push({ fecha, aplicar });
  };
  if (nivelAntes === 1) {
    en(fechaAntes, (mundo) => {
      acertarComoBronce(mundo, { objetivo, fecha: fechaAntes, estado: antes });
    });
  }
  if (nivelAntes >= NIVEL_DE_PLATA || nivelAhora >= NIVEL_DE_PLATA) {
    const dominado = fechaDeDominio({ nivelAntes, nivelAhora, fechaAntes, fechaAhora });
    en(dominado, (mundo) => {
      dominarElDia(mundo, { objetivo, fecha: dominado });
    });
    for (const fecha of fechasDePruebas({ nivelAntes, nivelAhora, dominado, fechaAntes, fechaAhora })) {
      en(fecha, (mundo) => {
        hacerPruebaDeRetencion(mundo, { objetivo, fecha });
      });
    }
  }
  if (nivelAhora === 1 && ahora !== antes) {
    en(fechaAhora, (mundo) => {
      acertarComoBronce(mundo, { objetivo, fecha: fechaAhora, estado: ahora });
    });
  }
  return eventos;
}

function fechaDeDominio(datos: {
  nivelAntes: number;
  nivelAhora: number;
  fechaAntes: string;
  fechaAhora: string;
}): string {
  if (datos.nivelAntes < NIVEL_DE_PLATA) {
    return datos.fechaAhora;
  }
  if (datos.nivelAntes === NIVEL_DE_DIAMANTE) {
    return sumarDias(datos.fechaAntes, -DIAS_DOMINADO_SI_YA_ERA_DIAMANTE);
  }
  const necesitaTresSemanas = datos.nivelAntes === NIVEL_DE_ORO || datos.nivelAhora === NIVEL_DE_DIAMANTE;
  return necesitaTresSemanas ? sumarDias(datos.fechaAntes, -DIAS_DOMINADO_SI_ES_ORO_O_DIAMANTE) : datos.fechaAntes;
}

function fechasDePruebas(datos: {
  nivelAntes: number;
  nivelAhora: number;
  dominado: string;
  fechaAntes: string;
  fechaAhora: string;
}): readonly string[] {
  const { nivelAntes, nivelAhora, dominado, fechaAntes, fechaAhora } = datos;
  const pruebas: string[] = [];
  if (nivelAntes >= NIVEL_DE_ORO) {
    pruebas.push(sumarDias(dominado, DIAS_DE_LA_PRIMERA_PRUEBA));
  } else if (nivelAhora >= NIVEL_DE_ORO) {
    // Entre los dos bucles: Oro hoy con la prueba de hoy, y Diamante con la primera al día siguiente del bucle anterior.
    pruebas.push(nivelAhora === NIVEL_DE_DIAMANTE ? sumarDias(fechaAntes, 1) : fechaAhora);
  }
  if (nivelAntes === NIVEL_DE_DIAMANTE) {
    pruebas.push(sumarDias(dominado, DIAS_DE_LA_SEGUNDA_PRUEBA));
  } else if (nivelAhora === NIVEL_DE_DIAMANTE) {
    pruebas.push(fechaAhora);
  }
  return pruebas;
}

/**
 * Ejecuta la historia en orden de fechas. Si hubo un bucle anterior, lo cierra el día `fechaAntes`, tras los
 * eventos de ese día o anteriores; `alEmpezarLoNuevo` corre justo después, antes de los eventos de después.
 */
export function ejecutarHistoria(
  mundo: Mundo,
  historia: {
    readonly eventos: readonly Evento[];
    readonly fechaAntes: string;
    readonly conBucle: boolean;
    readonly alEmpezarLoNuevo?: () => void;
  },
): void {
  const ordenados = historia.eventos.toSorted((a, b) => a.fecha.localeCompare(b.fecha));
  const antes = ordenados.filter((evento) => evento.fecha <= historia.fechaAntes);
  const despues = ordenados.filter((evento) => evento.fecha > historia.fechaAntes);
  antes.forEach((evento) => {
    evento.aplicar(mundo);
  });
  if (historia.conBucle) {
    irAlDia(mundo, historia.fechaAntes);
    cerrarBucleSemanal(mundo, 'si son las 8:00 y estoy en casa, hago 5 preguntas de recuperación');
  }
  historia.alEmpezarLoNuevo?.();
  despues.forEach((evento) => {
    evento.aplicar(mundo);
  });
}
