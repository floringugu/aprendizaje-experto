import assert from 'node:assert/strict';
import type { ObjetivoContenido } from '../../../src/aplicacion/comun/contenido.ts';
import { ejemploPorDefecto } from './contenido.ts';
import { presente } from './comprobar.ts';
import {
  APUNTES,
  aprobadoEnDisco,
  borradorEnDisco,
  entregaDeLaIa,
  fuenteDeLosApuntes,
  objetivoDePrueba,
  redactar,
} from './escenario-material.ts';
import type { PropuestaDeNombreDelBorrador } from './escenario-nombres-iconos.ts';
import type { PeticionALaIa } from './externos.ts';
import { aceptado, mundo } from './mundo.ts';
import type { Mundo } from './mundo.ts';

// Lo que comparten los pasos de MATE-10 (nombre e icono de los objetivos). Los formatos de aquí son provisionales: el
// ticket `mate-iconos-datos` los fija en la aplicación y, si cambian, cambian aquí y en ningún paso.

export const NOMBRE = 'Derivadas';
export const ICONO = 'derivadas';

/** Un objetivo con lo que MATE-10 añade al formato del contenido, que `ObjetivoContenido` aún no declara. */
export type ObjetivoConNombre = ObjetivoContenido & {
  readonly nombre?: string;
  readonly icono?: string;
  readonly iconos_sugeridos?: readonly string[];
};

/** Lo que la IA o la persona dicen de un objetivo: lo que sea `undefined` no se escribe. */
export interface DatosDeNombre {
  readonly nombre?: string | undefined;
  readonly icono?: string | undefined;
  readonly iconos_sugeridos?: readonly string[] | undefined;
}

function sinIndefinidos<T extends object>(objeto: T): T {
  return Object.fromEntries(Object.entries(objeto).filter(([, valor]) => valor !== undefined)) as T;
}

/** El catálogo de iconos que dejaron los antecedentes, tal como lo guarda el parámetro. */
export function catalogoConfigurado(actual: Mundo): unknown {
  return actual.parametros['catalogo_iconos_objetivo']?.valor;
}

// --- Lo que entrega la IA al redactar un borrador (O2) --------------------------------------------------

/** El objetivo O4 que entrega la IA, con el nombre y el icono de siempre salvo lo que diga `datos`. */
export function objetivoEntregado(actual: Mundo, datos: DatosDeNombre): ObjetivoConNombre {
  const objetivo = objetivoDePrueba('O4', fuenteDeLosApuntes(actual.material.frase));
  return sinIndefinidos({ ...objetivo, nombre: NOMBRE, icono: ICONO, ...datos }) as ObjetivoConNombre;
}

/** La IA entrega un borrador con solo ese objetivo y la aplicación lo incorpora. */
export async function entregarObjetivo(datos: DatosDeNombre): Promise<void> {
  const actual = mundo();
  actual.externos.ia.respuesta = entregaDeLaIa(actual, { objetivos: [objetivoEntregado(actual, datos)] });
  await redactar(actual, APUNTES);
}

/** Lo que dice la aplicación de una pieza apartada: lo que le falta o el motivo (formato provisional de `Apartada`). */
export function textoDeApartada(apartada: unknown): string {
  const { falta, motivo } = apartada as { falta?: string; motivo?: string };
  return motivo ?? `le falta el ${presente(falta, 'lo que falta')}`;
}

// --- El borrador y el contenido en el disco -------------------------------------------------------------

/** O4, el objetivo que entrega la IA, tal como está en contenido/borradores/<dominio>.json. */
export function objetivoDelBorrador(actual: Mundo, id = 'O4'): ObjetivoConNombre {
  const encontrado = borradorEnDisco(actual).objetivos.find((candidato) => candidato.id === id);
  return presente(encontrado, `el objetivo ${id} en el borrador`);
}

/** Las propuestas de nombre y de icono que hay en el borrador del disco. */
export function propuestasEnElBorrador(actual: Mundo): readonly PropuestaDeNombreDelBorrador[] {
  const borrador = borradorEnDisco(actual) as {
    readonly propuestas_de_nombre?: readonly PropuestaDeNombreDelBorrador[];
  };
  return borrador.propuestas_de_nombre ?? [];
}

/** El objetivo aprobado que está en contenido/<dominio>.json. */
export function objetivoAprobado(actual: Mundo, id: string): ObjetivoConNombre {
  const encontrado = aprobadoEnDisco(actual).objetivos.find((candidato) => candidato.id === id);
  return presente(encontrado, `el objetivo ${id} en el contenido aprobado`);
}

/** El objetivo del contenido que preparó el escenario, sin lo que MATE-10 añade. */
export function objetivoDelEscenario(actual: Mundo, id: string): ObjetivoContenido {
  return presente(
    actual.contenido().objetivos.find((candidato) => candidato.id === id),
    `el objetivo ${id} del escenario`,
  );
}

/** Copia del objetivo sin el nombre, el icono ni los sugeridos: lo que no debe cambiar al aprobarlos (MATE-10.13). */
export function sinNombreNiIcono(objetivo: ObjetivoConNombre): ObjetivoContenido {
  const propias = new Set(['nombre', 'icono', 'iconos_sugeridos']);
  return Object.fromEntries(
    Object.entries(objetivo).filter(([clave]) => !propias.has(clave)),
  ) as unknown as ObjetivoContenido;
}

// --- Los «Dado» -----------------------------------------------------------------------------------------

/** Deja el objetivo, pendiente, en el borrador del «Dado», y quita del contenido aprobado el de su mismo id. */
export function dejarObjetivoPendiente(actual: Mundo, id: string, datos: DatosDeNombre): void {
  const { material } = actual;
  actual.contenido().objetivos = actual.contenido().objetivos.filter((objetivo) => objetivo.id !== id);
  material.borrador.agregarObjetivo(id);
  // Su ejemplo resuelto lleva un id propio: el E1 de siempre lo usa ya un ejemplo del contenido aprobado.
  material.borrador.fijarEjemplo(id, ejemploPorDefecto(`E${id.slice(1)}0`));
  material.borrador.cambiarObjetivo(id, sinIndefinidos(datos) as Partial<ObjetivoContenido>);
  material.dejarBorrador(actual);
  guardarNombre(actual, datos.nombre, id);
}

/** Cambia los iconos sugeridos de un objetivo pendiente del borrador del «Dado» (MATE-10.6). */
export function sugerirAlPendiente(actual: Mundo, id: string, sugeridos: readonly string[]): void {
  const cambios: Partial<ObjetivoConNombre> = { iconos_sugeridos: sugeridos };
  actual.material.borrador.cambiarObjetivo(id, cambios);
  actual.material.dejarBorrador(actual);
}

/** Deja una propuesta de la IA, para un objetivo ya aprobado, en el borrador del «Dado» (MATE-10.9). */
export function dejarPropuesta(actual: Mundo, propuesta: PropuestaDeNombreDelBorrador): void {
  actual.material.propuestasDeNombre = [...actual.material.propuestasDeNombre, propuesta];
  actual.material.dejarBorrador(actual);
  guardarNombre(actual, propuesta.nombre, propuesta.objetivo);
}

function guardarNombre(actual: Mundo, nombre: string | undefined, objetivo: string): void {
  if (nombre !== undefined) {
    actual.nombresEIconos.idsPorNombre.set(nombre, objetivo);
  }
}

/**
 * Los objetivos aprobados que no tienen nombre ni icono; los demás los tienen, para que la aplicación solo pida los de
 * los escenarios (MATE-10.7). `con` da el nombre y el icono de alguno de los demás.
 */
export function dejarSinNombre(
  actual: Mundo,
  ids: readonly string[],
  con: Readonly<Record<string, DatosDeNombre>> = {},
): void {
  const contenido = actual.contenido();
  contenido.objetivos = contenido.objetivos.map((objetivo) => {
    const nombrado = con[objetivo.id] ?? { nombre: `Nombre de ${objetivo.id}`, icono: 'tema-general' };
    return ids.includes(objetivo.id)
      ? objetivo
      : { ...objetivo, ...(sinIndefinidos(nombrado) as Partial<ObjetivoConNombre>) };
  });
}

/** El objetivo que lleva ese nombre en los «Dado» (MATE-10.17 a 10.19). */
export function objetivoConNombre(actual: Mundo, nombre: string): string {
  return presente(actual.nombresEIconos.idsPorNombre.get(nombre), `ningún objetivo con el nombre «${nombre}»`);
}

// --- Pedir el nombre y el icono de los objetivos aprobados (O3) -----------------------------------------

/** Espera a que la aplicación termine de pedir, un momento: 10.8 deja una petición que la IA no contesta nunca. */
export async function esperarPedido(actual: Mundo): Promise<void> {
  const { pedido } = actual.nombresEIconos;
  if (pedido === undefined) {
    return;
  }
  const resultado = await Promise.race([
    pedido,
    new Promise<undefined>((cumplir) =>
      setTimeout(() => {
        cumplir(undefined);
      }, 100),
    ),
  ]);
  if (resultado?.ok === true) {
    actual.nombresEIconos.apartadas = resultado.valor.apartadas;
  }
}

/** Las peticiones de nombres y de iconos que la aplicación ha hecho a la IA desde `previas`. */
export function peticionesDeNombres(actual: Mundo): readonly PeticionALaIa[] {
  return actual.externos.ia.peticiones
    .slice(actual.nombresEIconos.previas)
    .filter((peticion) => peticion.nombresDe !== undefined);
}

/** Los objetivos de los que ha pedido nombre e icono, en el orden en que los pidió. */
export function objetivosPedidos(actual: Mundo): readonly string[] {
  return peticionesDeNombres(actual).flatMap((peticion) => (peticion.nombresDe ?? []).map((nombre) => nombre.objetivo));
}

/** La IA propone esos datos para cada objetivo que se le pida (O3) y la aplicación los recibe. */
export async function proponer(ids: readonly string[], datos: DatosDeNombre): Promise<void> {
  const actual = mundo();
  actual.externos.ia.respuesta = { objetivos: ids.map((id) => ({ id, ...sinIndefinidos(datos) })) };
  const app = await actual.listoAsincrono();
  const pedido = app.pedirNombresEIconos({ dominio: actual.dominio });
  actual.nombresEIconos.pedido = pedido;
  actual.nombresEIconos.apartadas = aceptado(await pedido).apartadas;
}

/** Una cadena de esa longitud, que no vale como nombre si pasa del máximo (MATE-10.2, 10.5, 10.10). */
export function nombreDeLongitud(caracteres: number): string {
  return 'a'.repeat(caracteres);
}

/** Comprueba el nombre y el icono de lo que los lleve: un objetivo, una propuesta, una pieza o una fila. */
export function comprobarNombreEIcono(
  objetivo: { readonly nombre?: string; readonly icono?: string },
  nombre: string,
  icono: string,
): void {
  assert.equal(objetivo.nombre, nombre);
  assert.equal(objetivo.icono, icono);
}
