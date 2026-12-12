import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import type {
  Ficheros,
  IaDeExamenes,
  LecturaDelDocumento,
  LibreOffice,
  ModeloReconocido,
  PaginaDescargada,
  PeticionDeCorreccion,
  PeticionDeExamen,
  RedactorIa,
  Temporizador,
  Web,
} from '../../../src/aplicacion/comun/puertos.ts';
import { apuntarDominio } from '../../../src/aplicacion/mate/indice-de-dominios.ts';
import { ClaudeCodeDePrueba } from './claude-code.ts';
import { pdfDePrueba } from './pdf.ts';
import type { RelojDePrueba } from './reloj.ts';

// Dobles de lo que la aplicación usa fuera de sí misma en MATE: los ficheros, LibreOffice, la web, la
// IA, el temporizador y Claude Code. Los escenarios los configuran y miran lo que recibieron.

/** El índice de dominios que escribe la aplicación (`src/aplicacion/mate/indice-de-dominios.ts`). */
const RUTA_DEL_INDICE = 'dominios.json';

/** `contenido/ficticio.json` → ficticio; el resto de rutas (los borradores, el material) no coinciden. */
const RUTA_DEL_CONTENIDO = /^contenido\/([^/]+)\.json$/;

export function aBytes(texto: string): Uint8Array {
  return new TextEncoder().encode(texto);
}

export function aTexto(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

/**
 * Ficheros en memoria. Mientras la aplicación no escriba `contenido/<dominio>.json`, leerlo da el
 * contenido aprobado que preparan los pasos: es el que el autor tendría en el disco.
 */
export class FicherosDePrueba implements Ficheros {
  /** Todo lo que ha escrito la aplicación, en orden, aunque después lo haya sustituido (MATE-8.6). */
  readonly escritos: { readonly ruta: string; readonly bytes: Uint8Array }[] = [];
  private readonly ficheros = new Map<string, Uint8Array>();
  private readonly contenidoAprobado: (dominio: string) => ContenidoDominio | undefined;
  private readonly dominiosAprobados: () => readonly string[];

  constructor(
    contenidoAprobado: (dominio: string) => ContenidoDominio | undefined,
    dominiosAprobados: () => readonly string[] = () => [],
  ) {
    this.contenidoAprobado = contenidoAprobado;
    this.dominiosAprobados = dominiosAprobados;
  }

  /** Deja el fichero como si nunca se hubiera escrito (el PC que arranca sin progreso, PANT-2.1). */
  olvidar(ruta: string): void {
    this.ficheros.delete(ruta);
  }

  leer(ruta: string): Uint8Array | undefined {
    const guardado = this.ficheros.get(ruta);
    if (guardado !== undefined) {
      return guardado;
    }
    if (ruta === RUTA_DEL_INDICE) {
      return this.indiceDeLosAprobados();
    }
    const dominio = RUTA_DEL_CONTENIDO.exec(ruta)?.[1];
    const aprobado = dominio === undefined ? undefined : this.contenidoAprobado(dominio);
    return aprobado === undefined ? undefined : aBytes(JSON.stringify(aprobado, null, 2));
  }

  /**
   * El índice de dominios que la aplicación habría escrito al guardar cada contenido aprobado: lo arma con `apuntarDominio`, sobre
   * un almacén aparte para que no cuente como escritura de la aplicación. Sin ningún dominio, el fichero no existe.
   */
  private indiceDeLosAprobados(): Uint8Array | undefined {
    const indice = new Map<string, Uint8Array>();
    const aparte = {
      leer: (ruta: string) => indice.get(ruta),
      escribir: (ruta: string, bytes: Uint8Array) => {
        indice.set(ruta, bytes);
      },
    };
    this.dominiosAprobados().forEach((dominio) => {
      apuntarDominio(aparte, dominio);
    });
    return indice.get(RUTA_DEL_INDICE);
  }

  escribir(ruta: string, bytes: Uint8Array): void {
    this.ficheros.set(ruta, bytes);
    this.escritos.push({ ruta, bytes });
  }

  /** Un fichero que ya estaba antes de que la persona hiciera nada (un borrador de la IA, por ejemplo). */
  dejar(ruta: string, texto: string): void {
    this.ficheros.set(ruta, aBytes(texto));
  }

  /** El JSON de la ruta ya interpretado, o `undefined` si el fichero no existe. */
  leerJson(ruta: string): unknown {
    const bytes = this.leer(ruta);
    return bytes === undefined ? undefined : JSON.parse(aTexto(bytes));
  }

  /** El contenido aprobado, solo si la aplicación ha escrito ya su fichero. */
  contenidoEscrito(dominio: string): ContenidoDominio | undefined {
    const bytes = this.ficheros.get(`contenido/${dominio}.json`);
    return bytes === undefined ? undefined : (JSON.parse(aTexto(bytes)) as ContenidoDominio);
  }
}

/**
 * LibreOffice: convierte cualquier PPTX o DOCX en un PDF de una página que dice de qué fichero sale, o
 * en uno con las `paginas` que haya puesto el escenario (un PPTX de imágenes: MATE-1.6).
 */
export class LibreOfficeDePrueba implements LibreOffice {
  estaInstalado = true;
  paginas: readonly (readonly string[])[] | undefined;
  readonly conversiones: { readonly nombre: string; readonly pdf: Uint8Array }[] = [];

  instalado(): Promise<boolean> {
    return Promise.resolve(this.estaInstalado);
  }

  convertirAPdf(nombre: string): Promise<Uint8Array> {
    if (!this.estaInstalado) {
      return Promise.reject(new Error('LibreOffice no está instalado'));
    }
    const pdf = pdfDePrueba(this.paginas ?? [[`Contenido de ${nombre}`]]);
    this.conversiones.push({ nombre, pdf });
    return Promise.resolve(pdf);
  }
}

/** La web: cada URL da la página que haya puesto el escenario, o nada si no existe. */
export class WebDePrueba implements Web {
  private readonly paginas = new Map<string, PaginaDescargada>();

  /** Publica en la URL una página HTML con un único párrafo. */
  publicar(url: string, parrafo: string): void {
    const html = `<html><head><title>Tema 3</title></head><body><p>${parrafo}</p></body></html>`;
    this.paginas.set(url, { tipoContenido: 'text/html; charset=utf-8', bytes: aBytes(html) });
  }

  /** Publica en la URL un PDF, como el de una guía que se sirve desde una dirección web (MATE-2.22). */
  publicarPdf(url: string, bytes: Uint8Array): void {
    this.paginas.set(url, { tipoContenido: 'application/pdf', bytes });
  }

  /** Publica en la URL una página HTML hecha solo de imágenes: no hay texto que sacar (MATE-1.9). */
  publicarSoloImagenes(url: string): void {
    const html = '<html><head><title>Tema 3</title></head><body><img src="a.png"><img src="b.png"></body></html>';
    this.paginas.set(url, { tipoContenido: 'text/html; charset=utf-8', bytes: aBytes(html) });
  }

  retirar(url: string): void {
    this.paginas.delete(url);
  }

  existe(url: string): boolean {
    return this.paginas.has(url);
  }

  descargar(url: string): Promise<PaginaDescargada | undefined> {
    return Promise.resolve(this.paginas.get(url));
  }
}

/**
 * Lo que la aplicación le pide a la IA: el PDF del documento o, si es una página web, su texto (MATE-2.15),
 * y nunca los dos. `reservadosDe` solo viene al pedir más reservados de un objetivo (MATE-2.10): el
 * objetivo y los enunciados de los ítems que ya tiene.
 */
export interface PeticionALaIa {
  readonly documento: string;
  readonly pdf?: Uint8Array;
  /**
   * El texto de un PDF lleva «--- Página N ---» delante de cada página (MATE-2.22). Formato provisional hasta
   * `mate-paginas-redactar`: cuando hay un PDF, `texto` es el de sus páginas y `paginas` dice qué páginas del documento
   * entero son, desde 1 (MATE-2.19, MATE-2.20).
   */
  readonly paginas?: { readonly desde: number; readonly hasta: number };
  readonly texto?: string;
  readonly reservadosDe?: { readonly objetivo: string; readonly enunciados: readonly string[] };
  /**
   * Solo al pedir el nombre y el icono de objetivos ya aprobados (O3, MATE-10.7): cada uno con su instrucción, y
   * sin PDF, texto ni documento. Formato provisional hasta `mate-iconos-datos`.
   */
  readonly nombresDe?: readonly { readonly objetivo: string; readonly instruccion: string }[];
  /** El catálogo de iconos con el tema de cada uno, en la forma del parámetro `catalogo_iconos_objetivo` (MATE-10.3). */
  readonly catalogoDeIconos?: unknown;
}

/**
 * La IA: entrega el borrador que haya preparado el escenario y anota qué le pidieron. Si el escenario
 * pone `respuestaSegun`, la IA solo cita lo que la petición le dio a leer (MATE-2.16).
 */
export class IaDePrueba implements RedactorIa {
  respuesta: unknown = {};
  respuestaSegun: ((peticion: PeticionALaIa) => unknown) | undefined;
  readonly documentosPedidos: string[] = [];
  readonly peticiones: PeticionALaIa[] = [];

  redactar(pedida: Parameters<RedactorIa['redactar']>[0]): Promise<unknown> {
    const peticion = pedida as PeticionALaIa;
    if ('documento' in pedida) {
      this.documentosPedidos.push(pedida.documento);
    }
    this.peticiones.push(peticion);
    return Promise.resolve(this.respuestaSegun === undefined ? this.respuesta : this.respuestaSegun(peticion));
  }
}

/**
 * La IA del «Examen final» (TARE-2 y TARE-4). Reconoce como exámenes los documentos que el escenario
 * declaró en `examenesDelMaterial`; escribe el examen que le dejó el escenario en `respuestaExamen`;
 * y corrige cada pregunta abierta con la nota que dé `correccion` para esa pasada. Anota lo que le pidieron.
 */
export class IaDeExamenesDePrueba implements IaDeExamenes {
  /** Los exámenes del material, por documento: lo que la IA «reconoce» entre los documentos que recibe. */
  readonly examenesDelMaterial = new Map<string, Omit<ModeloReconocido, 'documento'>>();
  /** El examen que escribe; `undefined` si el escenario no lo preparó (entonces la prueba falla al pedirlo). */
  respuestaExamen: unknown;
  /** Verdadero: la IA buscó en internet y no encontró ningún examen de modelo (TARE-2.5). */
  sinExamenesEnInternet = false;
  /** El JSON de la corrección de la pasada `vez` (1, 2…) de la pregunta; sin él, la IA no corrige. */
  correccion: ((peticion: PeticionDeCorreccion, vez: number) => unknown) | undefined;
  readonly reconocimientos: (readonly string[])[] = [];
  readonly peticionesDeExamen: PeticionDeExamen[] = [];
  readonly peticionesDeCorreccion: PeticionDeCorreccion[] = [];

  reconocerExamenes(
    documentos: readonly (LecturaDelDocumento & { readonly documento: string })[],
  ): Promise<readonly ModeloReconocido[]> {
    this.reconocimientos.push(documentos.map((documento) => documento.documento));
    return Promise.resolve(
      documentos.flatMap((documento) => {
        const examen = this.examenesDelMaterial.get(documento.documento);
        return examen === undefined ? [] : [{ ...examen, documento: documento.documento }];
      }),
    );
  }

  escribirExamen(peticion: PeticionDeExamen): Promise<unknown> {
    this.peticionesDeExamen.push(peticion);
    return Promise.resolve(this.sinExamenesEnInternet && peticion.puedeBuscarEnInternet ? null : this.respuestaExamen);
  }

  corregirRespuesta(peticion: PeticionDeCorreccion): Promise<unknown> {
    const vez = this.peticionesDeCorreccion.filter((previa) => previa.pregunta === peticion.pregunta).length + 1;
    this.peticionesDeCorreccion.push(peticion);
    if (this.correccion === undefined) {
      return Promise.reject(new Error('La IA de prueba no tiene corrección preparada'));
    }
    return Promise.resolve(this.correccion(peticion, vez));
  }
}

interface Programada {
  readonly vence: number;
  readonly accion: () => void;
  cancelada: boolean;
}

/** Temporizador atado al reloj de prueba: solo vence lo programado cuando un paso hace pasar el tiempo. */
export class TemporizadorDePrueba implements Temporizador {
  private programadas: Programada[] = [];
  private readonly reloj: RelojDePrueba;

  constructor(reloj: RelojDePrueba) {
    this.reloj = reloj;
  }

  programar(milisegundos: number, accion: () => void): () => void {
    const programada: Programada = { vence: this.reloj.ahora().getTime() + milisegundos, accion, cancelada: false };
    this.programadas.push(programada);
    return () => {
      programada.cancelada = true;
    };
  }

  /** Avanza el reloj y ejecuta, por orden de vencimiento, lo que haya vencido y no se haya cancelado. */
  avanzar(milisegundos: number): void {
    this.reloj.avanzarMs(milisegundos);
    const ahora = this.reloj.ahora().getTime();
    const vencidas = this.programadas.filter((programada) => programada.vence <= ahora);
    this.programadas = this.programadas.filter((programada) => programada.vence > ahora);
    vencidas
      .sort((una, otra) => una.vence - otra.vence)
      .filter((programada) => !programada.cancelada)
      .forEach((programada) => {
        programada.accion();
      });
  }
}

/** Todos los dobles de un escenario. La IA está configurada salvo que el escenario diga lo contrario. */
export class Externos {
  readonly ficheros: FicherosDePrueba;
  readonly libreOffice = new LibreOfficeDePrueba();
  readonly web = new WebDePrueba();
  readonly ia = new IaDePrueba();
  readonly iaDeExamenes = new IaDeExamenesDePrueba();
  iaConfigurada = true;
  readonly temporizador: TemporizadorDePrueba;
  readonly claudeCode = new ClaudeCodeDePrueba();

  constructor(
    reloj: RelojDePrueba,
    contenidoAprobado: (dominio: string) => ContenidoDominio | undefined,
    dominiosAprobados: () => readonly string[],
  ) {
    this.ficheros = new FicherosDePrueba(contenidoAprobado, dominiosAprobados);
    this.temporizador = new TemporizadorDePrueba(reloj);
  }

  leerIa(): RedactorIa | undefined {
    return this.iaConfigurada ? this.ia : undefined;
  }

  leerIaDeExamenes(): IaDeExamenes | undefined {
    return this.iaConfigurada ? this.iaDeExamenes : undefined;
  }
}
