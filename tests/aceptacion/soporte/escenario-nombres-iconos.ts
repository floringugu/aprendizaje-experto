import type { CasosDeNombresEIconos } from '../../../src/aplicacion/comun/aplicacion.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';

// Estado de los escenarios del nombre y el icono de los objetivos (MATE-10), entre el «Dado», el «Cuando» y el
// «Entonces». No importa `mundo.ts`: `Mundo` lo importa a él, y las capas no admiten ciclos.

type Aceptado<T> = Extract<T, { readonly ok: true }> extends { readonly valor: infer V } ? V : never;

/** Lo que dice la aplicación al pedir el nombre y el icono de los objetivos aprobados: las propuestas que apartó. */
export type PedidoDeNombres = Aceptado<Awaited<ReturnType<CasosDeNombresEIconos['pedirNombresEIconos']>>>;
export type RevisionDeNombres = Aceptado<ReturnType<CasosDeNombresEIconos['abrirRevisionDeNombres']>>;
export type RejillaDeIconos = Aceptado<ReturnType<CasosDeNombresEIconos['verRejillaDeIconos']>>;
export type CatalogoParaElegir = Aceptado<ReturnType<CasosDeNombresEIconos['verTodosLosIconos']>>;

/** Lo que la IA propone para un objetivo, y lo que queda en `propuestas_de_nombre` del borrador (formato provisional). */
export interface PropuestaDeNombreDelBorrador {
  readonly objetivo: string;
  readonly nombre: string;
  readonly icono: string;
  readonly iconos_sugeridos?: readonly string[];
}

export class EscenarioNombresEIconos {
  /** Lo ponen los antecedentes de MATE-10: al abrir una pantalla del dominio se piden los nombres que falten. */
  enUso = false;
  /** El id del objetivo que lleva cada nombre: el «Dado» lo guarda para los pasos que hablan de «Derivadas». */
  readonly idsPorNombre = new Map<string, string>();
  /** La petición de nombres que lanzó la última pantalla que se abrió, que puede no haber terminado (MATE-10.8). */
  pedido: Promise<Resultado<PedidoDeNombres>> | undefined;
  /** Lo que apartó la aplicación en el último pedido que terminó. */
  apartadas: PedidoDeNombres['apartadas'] = [];
  /** Cuántas peticiones a la IA ya había antes de la que se comprueba: las que no cuentan (MATE-10.8, MATE-10.10). */
  previas = 0;
  revision: RevisionDeNombres | undefined;
  rejilla: RejillaDeIconos | undefined;
  catalogo: CatalogoParaElegir | undefined;
  /** El objetivo de la rejilla en la que se pulsó «Ver todos», para el «escoge» siguiente (MATE-10.19). */
  objetivoEnCurso = '';
  /** Lo último que dijo la pantalla en un «dice «…»» de PANT-14: el «no dice «O2»» de después lo comprueba contra ello. */
  dicho: string | undefined;
  /** El objetivo de la pantalla que abrió la persona en PANT-14.1: el «dice» de después lee la del suyo. */
  objetivoActual = '';
  /** La pieza de sesión que enseñó la pantalla y no tiene modelo propio en `Mundo` (la petición de autoexplicación). */
  visto: object | undefined;
}

/** El catálogo de los antecedentes, en el formato del parámetro `catalogo_iconos_objetivo`. */
export interface AmbitoDelCatalogo {
  readonly ambito: string;
  readonly iconos: readonly { readonly id: string; readonly tema: string }[];
}

/** Cada fila de la tabla («Matemáticas | limites, derivadas…») → un ámbito con el tema de prueba de cada icono. */
export function catalogoDeLaTabla(filas: readonly Record<string, string>[]): readonly AmbitoDelCatalogo[] {
  return filas.map((fila) => ({
    ambito: fila['ámbito'] ?? '',
    iconos: (fila['iconos'] ?? '')
      .split(',')
      .map((id) => id.trim())
      .map((id) => ({ id, tema: `Tema de ${id}` })),
  }));
}
