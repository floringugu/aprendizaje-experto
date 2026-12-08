import assert from 'node:assert/strict';
import type { CasosDeClaudeCode } from '../../../src/aplicacion/mate/claude-code.ts';
import type {
  CategoriaContenido,
  ContenidoDominio,
  EjemploResueltoContenido,
  Fuente,
  ItemContenido,
  ObjetivoContenido,
  TareaContenido,
} from '../../../src/aplicacion/comun/contenido.ts';
import type {
  BorradorDominio,
  CasosDeMaterial,
  EjemploDeObjetivoAprobado,
} from '../../../src/aplicacion/mate/material.ts';
import type { Aplicacion } from '../../../src/aplicacion/comun/aplicacion.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';
import type { Revision } from '../../../src/aplicacion/mate/revision.ts';
import { BorradorContenido, criterioPorDefecto, ejemploPorDefecto } from './contenido.ts';
import type { ItemDePrueba } from './contenido.ts';
import type { Descarga } from './descarga.ts';
import { paginasNumeradas, prepararDocumento } from './documentos-de-prueba.ts';
import type { PropuestaDeNombreDelBorrador } from './escenario-nombres-iconos.ts';
import type { Externos } from './externos.ts';
import { pdfDePrueba } from './pdf.ts';
import type { PaginaCitada } from './tipos-de-parametro.ts';

// Estado y utilidades de los escenarios de MATE: el borrador que ya estaba en el disco, el PDF de los
// apuntes y lo que la persona vio en la revisión, en «Ver fuente» y en Ajustes.

export type { AvisoDeReservados } from '../../../src/aplicacion/mate/avisos-de-reservados.ts';
export type { Revision } from '../../../src/aplicacion/mate/revision.ts';

type Aceptado<T> = Extract<T, { readonly ok: true }> extends { readonly valor: infer V } ? V : never;
export type FuenteAbierta = Aceptado<ReturnType<CasosDeMaterial['verFuente']>>;
export type BorradorRedactado = Aceptado<Awaited<ReturnType<CasosDeMaterial['redactarBorrador']>>>;
export type InicioSesionEnCurso = Aceptado<Awaited<ReturnType<CasosDeClaudeCode['consultarInicioSesion']>>>;
/**
 * Una categoría del borrador, con la fuente que el formato del contenido aún no declara (MATE-2.1). Se
 * añade por intersección: si el formato la declara, el tipo sigue valiendo.
 */
export type CategoriaDelBorrador = CategoriaContenido & { readonly fuente?: Fuente };
export type Pieza =
  ObjetivoContenido | EjemploResueltoContenido | ItemContenido | TareaContenido | CategoriaDelBorrador;

/**
 * Lo que usan estas utilidades del mundo del escenario. Se declara aquí en vez de importar `Mundo`
 * porque mundo.ts importa este fichero, y las capas no admiten ciclos.
 */
interface Escenario {
  readonly dominio: string;
  readonly externos: Externos;
  readonly material: EscenarioMaterial;
  aplicacion(): Aplicacion;
  preparar(accion: () => void): void;
  prepararAsincrono(accion: () => Promise<void>): void;
}

export const APUNTES = 'apuntes.pdf';
/** La página de los apuntes que citan los escenarios; las demás son de relleno. */
export const PAGINA_CITADA = 12;

/** Lo que se ve del material en los escenarios de MATE, entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioMaterial {
  /** La frase de la página citada que dice el «Dado» de los antecedentes. */
  frase = '';
  /** Cómo se escribe esa frase en el PDF, línea a línea (MATE-3.3, MATE-3.4). */
  lineasDeLaFrase: readonly string[] = [];
  /** Lo que tenía contenido/borradores/<dominio>.json antes de que la persona hiciera nada. */
  readonly borrador: BorradorContenido;
  /** Los ejemplos resueltos del borrador para objetivos ya aprobados, que van aparte. */
  ejemplosSueltos: readonly EjemploDeObjetivoAprobado[] = [];
  /** Las propuestas de nombre y de icono para objetivos ya aprobados, que van aparte de las piezas (MATE-10.9). */
  propuestasDeNombre: readonly PropuestaDeNombreDelBorrador[] = [];
  /** La frase que decía la página web cuando la persona la añadió (MATE-1.5). */
  fraseWeb = '';
  /** El último material que intentó añadir la persona, aceptado o no. */
  ultimoMaterial = '';
  /** Las páginas de un PDF, PPTX o DOCX cuando el escenario dice cuáles tienen texto (MATE-1.6 a 1.8). */
  readonly paginasDe = new Map<string, readonly (readonly string[])[]>();
  /** El ítem que redactó la IA a partir de una página web (MATE-2.16). */
  itemRedactado = '';
  /** Lo que respondió la aplicación al pedirle un borrador (MATE-2). */
  redaccion: Resultado<BorradorRedactado> | undefined;
  /** El documento y las páginas que la persona pidió en la última redacción por trozos (MATE-2.20). */
  trozoPedido: { readonly documento: string; readonly desde: number; readonly hasta: number } | undefined;
  /** El navegador de la persona no ejecuta JavaScript: lo que pide el escenario ha de valer igual (MATE-2.33). */
  sinJavaScript = false;
  /** El objetivo del que la persona pidió más problemas reservados antes de que la IA entregara nada (MATE-2.11). */
  reservadosDe: string | undefined;
  revision: Revision | undefined;
  fuenteAbierta: FuenteAbierta | undefined;
  inicioSesion: InicioSesionEnCurso | undefined;
  /** Los ids que se le presentaron a la persona en la última sesión, o las tareas que pidió (MATE-6). */
  vistos: readonly string[] = [];
  /** Lo que descargó la persona y de qué forma (MATE-9). */
  descarga: Descarga | undefined;
  /** El ítem de cuya respuesta o tarjeta habló el último paso, para el «lleva el feedback…» de MATE-9.15. */
  itemEnCurso = '';
  /** El código o el token que no debe aparecer en ningún sitio (MATE-8.6, MATE-8.7). */
  secreto = '';
  /** Lo que escribió el proceso en la consola mientras se capturaba (MATE-8.6, MATE-8.7). */
  readonly consola: string[] = [];
  private borradorEnCola = false;

  constructor(dominio: string) {
    this.borrador = new BorradorContenido(dominio);
    this.borrador.fijarObjetivos([]);
  }

  /** El borrador del «Dado», con el formato de contenido/borradores/<dominio>.json. */
  borradorInicial(): BorradorDominio {
    const sueltos = this.ejemplosSueltos.length === 0 ? {} : { ejemplos_resueltos: this.ejemplosSueltos };
    const propuestas = this.propuestasDeNombre.length === 0 ? {} : { propuestas_de_nombre: this.propuestasDeNombre };
    return { ...this.borrador.toContenido(), ...sueltos, ...propuestas };
  }

  /** Añade un ítem pendiente al borrador del «Dado» y lo deja en el disco antes de que la persona haga nada. */
  agregarAlBorrador(actual: Escenario, item: ItemDePrueba): void {
    this.borrador.agregarItem(item);
    this.dejarBorrador(actual);
  }

  /** Una pieza del borrador del «Dado», tal como estaba antes de que la persona hiciera nada. */
  piezaInicial(id: string): Pieza {
    return pieza(this.borradorInicial(), id);
  }

  /**
   * Deja el borrador del «Dado» en el disco antes de que la persona haga nada. Se pone en cola una sola
   * vez y se escribe al final de la preparación, con todo lo que hayan añadido los «Dado».
   */
  dejarBorrador(actual: Escenario): void {
    if (this.borradorEnCola) {
      return;
    }
    this.borradorEnCola = true;
    actual.preparar(() => {
      actual.externos.ficheros.dejar(rutaDelBorrador(actual), JSON.stringify(this.borradorInicial(), null, 2));
    });
  }

  /** Las páginas de los apuntes: once de relleno y la citada, con la frase partida como diga el escenario. */
  paginasDeLosApuntes(): string[][] {
    const relleno = Array.from({ length: PAGINA_CITADA - 1 }, (_, posicion) => {
      const numero = String(posicion + 1);
      return [`Página ${numero}.`, `Texto de relleno de la página ${numero}.`];
    });
    const citada = [
      `Página ${String(PAGINA_CITADA)}.`,
      'Esta página trata de una regla del dominio.',
      ...this.lineasDeLaFrase,
      'Después viene la regla R3.',
    ];
    return [...relleno, citada];
  }
}

export function rutaDelBorrador(actual: Escenario): string {
  return `contenido/borradores/${actual.dominio}.json`;
}

export function rutaDelContenido(actual: Escenario): string {
  return `contenido/${actual.dominio}.json`;
}

/** contenido/borradores/<dominio>.json tal como está ahora; si no existe, un borrador vacío. */
export function borradorEnDisco(actual: Escenario): BorradorDominio {
  const leido = actual.externos.ficheros.leerJson(rutaDelBorrador(actual));
  return leido === undefined
    ? { dominio: actual.dominio, objetivos: [], categorias: [], items: [], tareas: [] }
    : (leido as BorradorDominio);
}

/** contenido/<dominio>.json tal como está ahora (el de los «Dado», si la aplicación no lo ha escrito). */
export function aprobadoEnDisco(actual: Escenario): ContenidoDominio {
  return actual.externos.ficheros.leerJson(rutaDelContenido(actual)) as ContenidoDominio;
}

/** Todas las piezas, también los ejemplos de dentro de los objetivos y los que van aparte. */
export function piezasDe(contenido: BorradorDominio): readonly Pieza[] {
  return [
    ...contenido.objetivos.flatMap((objetivo) => [objetivo, ...objetivo.ejemplos_resueltos]),
    ...(contenido.ejemplos_resueltos ?? []),
    ...contenido.categorias,
    ...contenido.items,
    ...contenido.tareas,
  ];
}

export function idsDe(contenido: BorradorDominio): readonly string[] {
  return piezasDe(contenido).map((encontrada) => encontrada.id);
}

export function pieza(contenido: BorradorDominio, id: string): Pieza {
  const encontrada = piezasDe(contenido).find((candidata) => candidata.id === id);
  assert.ok(encontrada !== undefined, `No hay ninguna pieza ${id}`);
  return encontrada;
}

/** Cada tramo seguido de espacios, tabuladores y saltos de línea, como un solo espacio (MATE-3). */
export function unEspacio(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim();
}

/** El fragmento se ve dentro del texto entero de la página citada, y no de otra (MATE-4.3, MATE-7.2). */
export function comprobarHoja(actual: Escenario, hoja: FuenteAbierta, fragmento: string): void {
  assert.equal(hoja.documento, APUNTES);
  assert.equal(hoja.fragmento, fragmento);
  const pagina = actual.material.paginasDeLosApuntes()[PAGINA_CITADA - 1] ?? [];
  assert.ok(unEspacio(hoja.texto).includes(unEspacio(pagina.join('\n'))), 'La hoja no trae el texto de la página');
  assert.ok(!hoja.texto.includes(`Página ${String(PAGINA_CITADA - 1)}.`), 'La hoja trae texto de otra página');
}

/** La fuente con la que el borrador del «Dado» cita la página de los apuntes. */
export function fuenteDeLosApuntes(fragmento: string): Fuente {
  return { documento: APUNTES, lugar: `página ${String(PAGINA_CITADA)}`, fragmento };
}

/** Un ítem con los valores por defecto del contenido de prueba y, si se indica, su fuente. */
export function itemDePrueba(id: string, objetivo: string, fuente?: Fuente): ItemDePrueba {
  const item = new BorradorContenido('').agregarItem({ id, objetivo });
  return fuente === undefined ? item : { ...item, fuente };
}

/** Los ids de las piezas que se ven en la revisión, de todos los grupos. */
export function idsDeLaRevision(revision: Revision): readonly string[] {
  return revision.grupos.flatMap((grupo) => grupo.piezas.map((pendiente) => pendiente.id));
}

/** Una pieza de contenido/borradores/<dominio>.json tal como está ahora, o `undefined` si no está. */
export function piezaEnElBorrador(actual: Escenario, id: string): Pieza | undefined {
  return piezasDe(borradorEnDisco(actual)).find((candidata) => candidata.id === id);
}

/** Un ítem de contenido/<dominio>.json tal como está ahora, o `undefined` si no está. */
export function itemAprobado(actual: Escenario, id: string): ItemContenido | undefined {
  return aprobadoEnDisco(actual).items.find((candidato) => candidato.id === id);
}

/** El valor tal como queda al guardarlo en JSON (sin las propiedades `undefined`), para compararlo con el disco. */
export function comoEnDisco(valor: unknown): unknown {
  return JSON.parse(JSON.stringify(valor));
}

/** Copia del objeto sin una de sus propiedades: una pieza a la que le falta algo (MATE-2.3, MATE-4.8). */
export function sinPropiedad(objeto: object, propiedad: string): object {
  return Object.fromEntries(Object.entries(objeto).filter(([clave]) => clave !== propiedad));
}

/** Los nombres de los ficheros y las URL del material del dominio. */
export function listaDeMaterial(actual: Escenario, dominio = actual.dominio): readonly string[] {
  const lista = actual.aplicacion().listarMaterial({ dominio });
  assert.ok(lista.ok, 'La aplicación no da la lista de material');
  return lista.valor;
}

/** Un objetivo nuevo, con nombre e icono (MATE-10.1), y un ejemplo resuelto dentro, los dos con su fuente. */
export function objetivoDePrueba(
  id: string,
  fuente: Fuente,
): ObjetivoContenido & { readonly nombre: string; readonly icono: string } {
  return {
    id,
    nombre: `Nombre de ${id}`,
    icono: 'tema-general',
    instruccion: `Instrucción de ${id}`,
    ejemplos_resueltos: [{ ...ejemploPorDefecto(`E${id.slice(1)}`), fuente }],
    fuente,
  };
}

/** Un ejemplo resuelto para un objetivo ya aprobado, que en el borrador va aparte. */
export function ejemploDePrueba(id: string, objetivo: string, fuente: Fuente): EjemploDeObjetivoAprobado {
  return { ...ejemploPorDefecto(id), objetivo, fuente };
}

/** Una tarea con la rúbrica por defecto y su fuente. */
export function tareaDePrueba(id: string, fuente: Fuente): TareaContenido {
  return { id, enunciado: `Enunciado de ${id}`, rubrica: [criterioPorDefecto('Planteamiento')], fuente };
}

/** Una categoría con su descripción y su fuente. */
export function categoriaDePrueba(id: string, fuente: Fuente): CategoriaDelBorrador {
  return { id, descripcion: `Descripción de ${id}`, fuente };
}

/** Lo que entrega la IA: el formato del contenido, con solo las piezas indicadas (MATE-2). */
export function entregaDeLaIa(actual: Escenario, piezas: Partial<Record<keyof BorradorDominio, unknown>>): unknown {
  return { dominio: actual.dominio, objetivos: [], categorias: [], items: [], tareas: [], ...piezas };
}

/** Pide el borrador de un documento y deja lo que responde la aplicación para los pasos «Entonces». */
export async function redactar(actual: Escenario, documento: string): Promise<void> {
  actual.material.redaccion = await actual.aplicacion().redactarBorrador({ dominio: actual.dominio, documento });
}

/** Pide más problemas reservados de un objetivo y deja lo que responde la aplicación para los «Entonces» (MATE-2.10). */
export async function pedirMasReservados(actual: Escenario, objetivo: string, documento: string): Promise<void> {
  actual.material.redaccion = await actual
    .aplicacion()
    .pedirMasReservados({ dominio: actual.dominio, objetivo, documento });
}

/** Deja una página web con esa frase y la añade al material antes de que la persona haga nada (MATE-1.5, MATE-2.15). */
export function prepararPaginaAnadida(
  actual: Escenario,
  pagina: { readonly dominio: string; readonly url: string; readonly frase: string },
): void {
  const { dominio, url, frase } = pagina;
  actual.material.ultimoMaterial = url;
  actual.material.fraseWeb = frase;
  actual.prepararAsincrono(async () => {
    actual.externos.web.publicar(url, frase);
    const resultado = await actual.aplicacion().anadirMaterial({ dominio, url });
    assert.ok(resultado.ok, `La aplicación no añadió ${url}`);
  });
}

/** Las marcas que la revisión le pone a la pieza (MATE-3). */
export function marcasEnLaRevision(revision: Revision, id: string): readonly string[] {
  const piezas = revision.grupos.flatMap((grupo) => grupo.piezas);
  const encontrada = piezas.find((candidata) => candidata.id === id);
  assert.ok(encontrada !== undefined, `${id} no está en la revisión`);
  return encontrada.marcas;
}

/** Si la revisión dice que la pieza es reservada (MATE-4.12). */
export function reservadoEnLaRevision(revision: Revision, item: string): boolean {
  const piezas = revision.grupos.flatMap((grupo) => grupo.piezas);
  const pieza = piezas.find((candidata) => candidata.id === item);
  assert.ok(pieza !== undefined, `${item} no está en la revisión`);
  return pieza.reservado;
}

/**
 * Deja en la preparación que los apuntes de prueba entren en el material de `dominio`, con la frase de la
 * página citada tal como la dice el «Dado» (MATE antecedentes).
 */
export function prepararApuntes(actual: Escenario, dominio: string, citada: PaginaCitada): void {
  if (citada.documento !== APUNTES) {
    // Otro documento (un PPTX, un DOCX, un PDF de una URL): doce páginas, y la citada dice la frase (MATE-2.22).
    prepararDocumento(actual, citada.documento, paginasNumeradas(citada.pagina, citada));
    return;
  }
  // Los apuntes de prueba siempre son estos: los pasos de MATE-3 solo cambian cómo se parte la frase.
  assert.equal(citada.pagina, PAGINA_CITADA);
  actual.material.frase = citada.frase;
  actual.material.lineasDeLaFrase = [citada.frase];
  actual.prepararAsincrono(async () => {
    const pdf = pdfDePrueba(actual.material.paginasDeLosApuntes());
    const resultado = await actual.aplicacion().anadirMaterial({ dominio, nombre: APUNTES, bytes: pdf });
    assert.ok(resultado.ok, `La aplicación no añadió ${APUNTES} al material de «${dominio}»`);
  });
}
