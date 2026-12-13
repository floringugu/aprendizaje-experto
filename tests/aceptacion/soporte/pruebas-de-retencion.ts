import type { ItemContenido } from '../../../src/aplicacion/comun/contenido.ts';
import { parametroListaNumerica } from '../../../src/aplicacion/comun/parametros.ts';
import type { ParametroAjustable } from '../../../src/aplicacion/comun/puertos.ts';
import type { Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import { responder } from './acciones.ts';
import { asignacionesDe } from './asignaciones.ts';
import { CONTEXTO_PREVIO } from './ayuda.ts';
import { esCasiIgual, esperarCasiIgual, presente } from './comprobar.ts';
import { ejemploPorDefecto } from './contenido.ts';
import type { TotalesDeUnValor } from './escenario-planificador.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import {
  PARAMETROS_AJUSTABLES,
  fijarValorDeConfiguracion,
  horizonteDe,
  valorDeConfiguracion,
  valoresComparados,
} from './parametros-ajustables.ts';
import { MS_POR_DIA } from './reloj.ts';
import { itemsDe } from './sesion.ts';
import { actualDe, elegirHorizonteDelDominio, forzarValor, horizonteDelDominio } from './valores-de-la-persona.ts';

// Cómo se da a un valor de un parámetro sus pruebas de retención (PLAN-7): se crean objetivos nuevos, a cada uno le toca ese valor
// (el sorteo se fuerza), la persona los practica por primera vez y, una semana después, hace su primera prueba de retención
// diferida con el acierto que pide el escenario. Es el camino de verdad: no se escribe nada en el estado de la aplicación.

const MINUTO_MS = 60_000;
const HORA_MS = 60 * MINUTO_MS;
const DIAS_POR_SEMANA = 7;
/** Los ítems de cada prueba, para que un acierto del 75 % o del 95 % se pueda dar con diez pruebas. */
const ITEMS_POR_PRUEBA = 2;
const TEXTO_DE_LA_AUTOEXPLICACION = 'Porque hace falta cumplir lo que dice la instrucción.';

/** Lo que tiene un objetivo que se crea para dar pruebas a un valor. */
interface FormaDeObjetivo {
  readonly problemas: number;
  readonly hechos: number;
  readonly reservados: number;
  readonly ejemplo: boolean;
}

/** Lo que el escenario pide para un valor de un parámetro. */
interface PeticionDeAnotacion {
  readonly parametro: ParametroAjustable;
  readonly valor: number;
  /** Las pruebas que tiene ese valor en total; si ya tenía algunas, se añaden las que faltan. */
  readonly pruebas: number;
  /** El acierto de los ítems que mide el parámetro en el total de las pruebas, de 0 a 1. */
  readonly acierto: number;
  /** Los ítems de cada prueba (dos si no se dice); el ritmo de la ayuda usa un reservado por prueba. */
  readonly itemsPorPrueba?: number;
  /** El acierto, de 0 a 1, de esos mismos ítems cuando se practicaron por primera vez (PLAN-5.5). */
  readonly aciertoDePractica?: number;
  /** Cada objetivo tiene ítems de todos los tipos y solo acierta los que mide el parámetro (PLAN-7.9). */
  readonly todosLosTipos?: boolean;
}

/** Pruebas que se añaden a un valor: cuántas, cuántos ítems tiene cada una y cuántos de los que mide el parámetro se aciertan. */
interface PruebasNuevas {
  readonly parametro: ParametroAjustable;
  readonly valor: number;
  readonly pruebas: number;
  readonly itemsPorPrueba: number;
  readonly aciertos: number;
  readonly aciertoDePractica?: number | undefined;
  readonly todosLosTipos?: boolean | undefined;
}

function numeroNuevo(mundo: Mundo): number {
  const numero = mundo.planificador.numeroSiguiente;
  mundo.planificador.numeroSiguiente += 1;
  return numero;
}

function formaDe(lote: PruebasNuevas): FormaDeObjetivo {
  if (lote.todosLosTipos === true) {
    return { problemas: 1, hechos: 1, reservados: 1, ejemplo: true };
  }
  if (lote.parametro === 'pasos_retirados_por_ajuste') {
    return { problemas: 0, hechos: 1, reservados: 1, ejemplo: true };
  }
  return lote.parametro === 'retencion_objetivo_fsrs'
    ? { problemas: 0, hechos: lote.itemsPorPrueba, reservados: 0, ejemplo: false }
    : { problemas: lote.itemsPorPrueba, hechos: 0, reservados: 0, ejemplo: false };
}

/** Si el ítem es de los que mide el parámetro en una prueba de retención (PLAN-7, introducción de la regla). */
function loMide(parametro: ParametroAjustable, item: ItemContenido): boolean {
  if (parametro === 'pasos_retirados_por_ajuste') {
    return item.reservado === true;
  }
  const tipo = parametro === 'retencion_objetivo_fsrs' ? 'hecho' : 'problema';
  return item.tipo === tipo && item.reservado !== true;
}

/**
 * Crea al principio de la ruta un objetivo con esa forma, que no estorba a O1, O2 y O3. Devuelve su id. Los ítems se llaman
 * Y (problemas), X (hechos) y Z (reservados) y un número.
 */
export function crearObjetivo(mundo: Mundo, forma: FormaDeObjetivo): string {
  const contenido = mundo.contenido();
  const numero = numeroNuevo(mundo);
  const id = `O${String(numero)}`;
  contenido.objetivos = [
    {
      id,
      instruccion: `Instrucción de ${id}`,
      ejemplos_resueltos: forma.ejemplo ? [ejemploPorDefecto(`E${String(numero)}`)] : [],
    },
    ...contenido.objetivos,
  ];
  const nuevos = [
    ...Array.from({ length: forma.problemas }, () => ({ prefijo: 'Y', tipo: 'problema' as const })),
    ...Array.from({ length: forma.hechos }, () => ({ prefijo: 'X', tipo: 'hecho' as const })),
    ...Array.from({ length: forma.reservados }, () => ({ prefijo: 'Z', tipo: 'hecho' as const, reservado: true })),
  ];
  for (const { prefijo, ...datos } of nuevos) {
    contenido.agregarItem({ ...datos, id: `${prefijo}${String(numeroNuevo(mundo))}`, objetivo: id });
  }
  return id;
}

interface PeticionDePractica {
  readonly objetivo: string;
  readonly persona?: number;
  /** Los ítems que se fallan al responderlos por primera vez; después se vuelven a responder, bien. */
  readonly fallar?: ReadonlySet<string>;
}

/** Responde lo que presenta la sesión, con el contexto de cada elemento, y escribe la autoexplicación si se la piden. */
function responderLaSesion(mundo: Mundo, practica: Required<PeticionDePractica>, sesion: Sesion): readonly string[] {
  const { objetivo, persona, fallar } = practica;
  const respondidos: string[] = [];
  for (const elemento of sesion.elementos) {
    if (elemento.tipo === 'autoexplicacion') {
      const texto = TEXTO_DE_LA_AUTOEXPLICACION;
      aceptado(mundo.aplicacion(persona).escribirAutoexplicacion({ dominio: mundo.dominio, objetivo, texto }));
    } else if (elemento.tipo === 'item' && elemento.reintento !== true) {
      const { id } = elemento.item;
      const contexto = elemento.previo === undefined ? 'practica' : CONTEXTO_PREVIO[elemento.previo];
      responder(mundo, { item: id, correcta: !fallar.has(id), contexto, persona });
      respondidos.push(id);
    }
  }
  return respondidos;
}

/**
 * La persona practica el objetivo por primera vez y lo domina: empieza la sesión, responde lo que presenta (la exploración y las
 * prepreguntas, con su contexto), escribe la autoexplicación si se la piden y responde, como práctica, lo que la sesión no
 * presentó. Los ítems de `fallar` se fallan primero y se corrigen al final, para que el objetivo quede dominado.
 */
export function practicarPorPrimeraVez(mundo: Mundo, peticion: PeticionDePractica): void {
  const practica = { persona: 0, fallar: new Set<string>(), ...peticion };
  const { objetivo, persona, fallar } = practica;
  mundo.listo();
  const app = mundo.aplicacion(persona);
  const sesion = aceptado(app.iniciarSesion({ dominio: mundo.dominio, tipo: 'practica', objetivo }));
  mundo.sesion = sesion;
  const respondidos = responderLaSesion(mundo, practica, sesion);
  // Una sesión que ya terminó no es lo que se mira: se ignora el resultado.
  app.terminarSesion({ dominio: mundo.dominio });
  const sinResponder = mundo
    .contenido()
    .itemsDe(objetivo)
    .map(({ id }) => id)
    .filter((id) => !respondidos.includes(id));
  for (const id of sinResponder) {
    responder(mundo, { item: id, correcta: !fallar.has(id), contexto: 'practica', persona });
  }
  for (const id of [...respondidos, ...sinResponder].filter((fallado) => fallar.has(fallado))) {
    responder(mundo, { item: id, correcta: true, contexto: 'practica', persona });
  }
  aceptado(app.evaluarObjetivo({ dominio: mundo.dominio, objetivo }));
}

interface PeticionDePrueba {
  readonly objetivo: string;
  readonly parametro: ParametroAjustable;
  /** Cuántos de los ítems que mide el parámetro se aciertan; el resto se falla. */
  readonly aciertos: number;
  /** Si se aciertan los ítems que el parámetro no mide. */
  readonly otrosBien: boolean;
}

/**
 * La persona hace la primera prueba de retención del objetivo. Primero responde los ítems que acierta y al final los que falla,
 * para que el objetivo no pierda el dominio a mitad de la prueba.
 */
function responderPruebaDeRetencion(mundo: Mundo, peticion: PeticionDePrueba): void {
  const sesion = aceptado(
    mundo.listo().iniciarSesion({ dominio: mundo.dominio, tipo: 'retencion', objetivo: peticion.objetivo }),
  );
  mundo.sesion = sesion;
  let aciertosQueQuedan = peticion.aciertos;
  const respuestas = itemsDe(sesion).map((presentado) => {
    if (!loMide(peticion.parametro, mundo.contenido().item(presentado.id))) {
      return { item: presentado.id, correcta: peticion.otrosBien };
    }
    const correcta = aciertosQueQuedan > 0;
    aciertosQueQuedan -= correcta ? 1 : 0;
    return { item: presentado.id, correcta };
  });
  respuestas.sort((una, otra) => Number(otra.correcta) - Number(una.correcta));
  for (const respuesta of respuestas) {
    responder(mundo, { ...respuesta, contexto: 'retencion' });
  }
}

/** Falla el paso si la aplicación no asignó al objetivo ese valor del parámetro al practicarlo por primera vez. */
function comprobarAsignacion(
  mundo: Mundo,
  peticion: { objetivo: string; parametro: ParametroAjustable; valor: number },
): void {
  const asignado = asignacionesDe(mundo, { objetivo: peticion.objetivo });
  esperarCasiIgual(
    asignado[peticion.parametro],
    peticion.valor,
    `${peticion.parametro} asignado a ${peticion.objetivo}`,
  );
}

/** A cada objetivo le toca el valor que se prueba; en los demás parámetros, el valor actual de la persona. */
function forzarLosValores(
  mundo: Mundo,
  peticion: { objetivo: string; parametro: ParametroAjustable; valor: number },
): void {
  for (const parametro of PARAMETROS_AJUSTABLES) {
    const valor = parametro === peticion.parametro ? peticion.valor : actualDe(mundo, parametro);
    forzarValor(mundo, { objetivo: peticion.objetivo, parametro, valor });
  }
}

/** Los ítems de los objetivos que mide el parámetro, en el orden en que se practican, y cuántos son. */
function medidosDe(mundo: Mundo, lote: PruebasNuevas, objetivos: readonly string[]): readonly string[] {
  return objetivos.flatMap((objetivo) =>
    mundo
      .contenido()
      .itemsDe(objetivo)
      .concat(mundo.contenido().reservados(objetivo))
      .filter((item) => loMide(lote.parametro, item))
      .map((item) => item.id),
  );
}

function hacerLote(mundo: Mundo, lote: PruebasNuevas): void {
  const creados = Array.from({ length: lote.pruebas }, () => crearObjetivo(mundo, formaDe(lote)));
  const contenido = mundo.contenido();
  // Lo que se crea queda al principio de la ruta, del último al primero: se practica en el orden de la ruta.
  const ruta = contenido.objetivos.map(({ id }) => id).filter((id) => creados.includes(id));
  const medidos = medidosDe(mundo, lote, ruta);
  const correctasEnLaPractica = Math.round((lote.aciertoDePractica ?? 1) * medidos.length);
  const fallar = new Set(medidos.slice(correctasEnLaPractica));
  for (const objetivo of ruta) {
    forzarLosValores(mundo, { objetivo, parametro: lote.parametro, valor: lote.valor });
    practicarPorPrimeraVez(mundo, { objetivo, fallar });
    comprobarAsignacion(mundo, { objetivo, parametro: lote.parametro, valor: lote.valor });
    mundo.reloj.avanzarMs(MINUTO_MS);
  }
  const semanas = presente(
    parametroListaNumerica(mundo.parametros, 'retencion_diferida_semanas')[0],
    'la primera semana de retención diferida',
  );
  mundo.reloj.avanzarMs(semanas * DIAS_POR_SEMANA * MS_POR_DIA + HORA_MS);
  let aciertosQueQuedan = lote.aciertos;
  for (const objetivo of ruta) {
    const aciertos = Math.min(medidosDe(mundo, lote, [objetivo]).length, aciertosQueQuedan);
    aciertosQueQuedan -= aciertos;
    responderPruebaDeRetencion(mundo, {
      objetivo,
      parametro: lote.parametro,
      aciertos,
      otrosBien: lote.todosLosTipos !== true,
    });
  }
}

/**
 * Hace que el parámetro tenga ese valor entre los que se comparan aunque no sea de los que ofrece ahora el sorteo: mientras no
 * se mueva, el valor actual es el de la configuración, y se cambia solo mientras se practica.
 */
function conElValorOfrecido(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; valor: number },
  accion: () => void,
): void {
  const { parametro, valor } = peticion;
  const ofrecidos = valoresComparados(mundo, { parametro, actual: actualDe(mundo, parametro) });
  if (ofrecidos.some((ofrecido) => esCasiIgual(ofrecido, valor))) {
    accion();
    return;
  }
  if (mundo.planificador.movidos.has(parametro)) {
    throw new Error(
      `${String(valor)} no está entre los valores que se comparan de ${parametro}: ${ofrecidos.join(', ')}`,
    );
  }
  const deLaConfiguracion = valorDeConfiguracion(mundo, parametro);
  fijarValorDeConfiguracion(mundo, { parametro, valor });
  accion();
  fijarValorDeConfiguracion(mundo, { parametro, valor: deLaConfiguracion });
}

/** La fracción es la de un horizonte: el dominio tiene el de ese parámetro mientras se practica, y luego vuelve al suyo. */
function conElHorizonte(mundo: Mundo, parametro: ParametroAjustable, accion: () => void): void {
  const horizonte = horizonteDe(parametro);
  const anterior = horizonteDelDominio(mundo);
  if (horizonte === undefined || horizonte === anterior) {
    accion();
    return;
  }
  elegirHorizonteDelDominio(mundo, horizonte);
  accion();
  elegirHorizonteDelDominio(mundo, anterior);
}

/**
 * Añade pruebas al valor: crea los objetivos, los practica y hace sus pruebas de retención (cuatro semanas después queda la
 * segunda, sin hacer). Anota en el escenario lo que lleva el valor, para que `anotarPruebas` no lo repita.
 */
function agregarPruebas(mundo: Mundo, nuevas: PruebasNuevas): void {
  const { parametro, valor } = nuevas;
  const clave = `${parametro}/${String(valor)}`;
  const previo = mundo.planificador.anotado.get(clave) ?? { pruebas: 0, items: 0, aciertos: 0 };
  conElHorizonte(mundo, parametro, () => {
    conElValorOfrecido(mundo, { parametro, valor }, () => {
      hacerLote(mundo, nuevas);
    });
  });
  mundo.planificador.anotado.set(clave, {
    pruebas: previo.pruebas + nuevas.pruebas,
    items: previo.items + nuevas.pruebas * nuevas.itemsPorPrueba,
    aciertos: previo.aciertos + nuevas.aciertos,
  });
}

/** Lo que lleva anotado un valor de un parámetro: nada si el escenario no le ha dado pruebas. */
export function anotadoDe(mundo: Mundo, peticion: { parametro: ParametroAjustable; valor: number }): TotalesDeUnValor {
  const clave = `${peticion.parametro}/${String(peticion.valor)}`;
  return mundo.planificador.anotado.get(clave) ?? { pruebas: 0, items: 0, aciertos: 0 };
}

/**
 * El valor tiene `pruebas` pruebas de retención en total, con ese acierto de los ítems que mide su parámetro. Añade las que
 * faltan sobre lo que ya anotó: los totales se llevan por valor, y no se pueden quitar pruebas ni acertar o fallar de más.
 */
export function anotarPruebas(mundo: Mundo, peticion: PeticionDeAnotacion): void {
  const { parametro, valor } = peticion;
  const previo = anotadoDe(mundo, { parametro, valor });
  const itemsPorPrueba = parametro === 'pasos_retirados_por_ajuste' ? 1 : (peticion.itemsPorPrueba ?? ITEMS_POR_PRUEBA);
  const pruebas = peticion.pruebas - previo.pruebas;
  const aciertos = Math.round(peticion.acierto * (previo.items + pruebas * itemsPorPrueba)) - previo.aciertos;
  if (pruebas < 0 || aciertos < 0 || aciertos > pruebas * itemsPorPrueba) {
    throw new Error(
      `${parametro} con ${String(valor)} ya tiene ${String(previo.pruebas)} pruebas y ${String(previo.aciertos)} de ${String(previo.items)} aciertos: no se puede llegar a ${String(peticion.pruebas)} pruebas con un acierto de ${String(peticion.acierto)}`,
    );
  }
  if (pruebas > 0) {
    agregarPruebas(mundo, { ...peticion, pruebas, itemsPorPrueba, aciertos });
  }
}
