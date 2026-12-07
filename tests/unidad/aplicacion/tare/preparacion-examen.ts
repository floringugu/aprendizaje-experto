// Lo que comparten los tests de los casos del «Examen final» (TARE-2): un entorno con contenido, un reloj que se
// mueve, parámetros propios y una IA de pruebas que anota lo que le piden. No es un fichero de tests: vitest solo
// recoge los *.test.ts.
import type { Entorno, EstadoDominio } from '../../../../src/aplicacion/comun/estado.ts';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import type {
  Ficheros,
  IaDeExamenes,
  LecturaDelDocumento,
  ModeloReconocido,
  ParametrosJson,
  PeticionDeCorreccion,
  PeticionDeExamen,
} from '../../../../src/aplicacion/comun/puertos.ts';
import { guardarDocumento } from '../../../../src/aplicacion/mate/material-guardado.ts';
import type { ExamenEntregado } from '../../../../src/aplicacion/tare/estado-examen.ts';
import { crearCasosDeExamenFinal } from '../../../../src/aplicacion/tare/examen-final.ts';
import type { CasosDeExamenFinal } from '../../../../src/aplicacion/tare/examen-final.ts';
import type { ExamenComprobado } from '../../../../src/dominio/tare/examen-final.ts';
import { abiertaComprobada, cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';

export const DOMINIO = 'ficticio';
/** El instante en que está el reloj al empezar cada test: las 10:00. */
export const INICIO = new Date('2026-03-02T10:00:00Z');
export const UN_MINUTO = 60_000;
export const UN_MILISEGUNDO = 1;

/** Las pasadas de la IA por pregunta abierta y la diferencia máxima de `PARAMETROS_DEL_EXAMEN`. */
export const PASADAS_POR_PREGUNTA = 3;
export const DIFERENCIA_MAXIMA = 1;

/**
 * El acierto mínimo del examen, distinto del 0,85 de `config/parametros/` para ver que se lee de la configuración, y
 * las cifras de la corrección de las abiertas (TARE-4).
 */
const PARAMETROS_DEL_EXAMEN: ParametrosJson = {
  acierto_examen_final: { valor: 0.7 },
  correcciones_por_pregunta_abierta: { valor: PASADAS_POR_PREGUNTA },
  diferencia_maxima_nota_dudosa: { valor: DIFERENCIA_MAXIMA },
};

/** Los objetivos del contenido, en este orden. */
const OBJETIVOS = ['O1', 'O2', 'O3'];

/**
 * El contenido: tres objetivos, O1 con los ítems I1 y I2, O2 con I3 y O3 con I4, cada uno con el enunciado
 * «Enunciado de <id>».
 */
function escribirContenido(ficheros: Ficheros): void {
  const items = [item('I1'), item('I2'), item('I3', undefined, 'O2'), item('I4', undefined, 'O3')];
  escribirMesa(ficheros, mesaDe({}, { objetivos: OBJETIVOS.map((id) => objetivo(id)), items }), DOMINIO);
}

/** Un documento que lee la IA, con su nombre. */
export type DocumentoLeido = LecturaDelDocumento & { readonly documento: string };

/**
 * La IA del «Examen final» de las pruebas: reconoce lo que le dejó el test en `reconocidos`, escribe lo que le dejó
 * en `respuestaExamen` y anota cada petición. Con `rechazoAlReconocer` o `rechazoAlEscribir` rechaza esa promesa.
 * Corrige con `pasadaDe`, que por defecto la rechaza: un test que corrige abiertas la sustituye.
 */
class IaDeExamenesFalsa implements IaDeExamenes {
  reconocidos: readonly ModeloReconocido[] = [];
  respuestaExamen: unknown = null;
  rechazoAlReconocer: Error | undefined = undefined;
  rechazoAlEscribir: Error | undefined = undefined;
  /** Se ejecuta mientras la IA «escribe» el examen: así un test mueve el reloj durante la espera. */
  alEscribir: (() => void) | undefined = undefined;
  /** Se ejecuta cuando la IA recibe una pasada de corrección: así un test mueve el reloj o cambia el estado durante la espera. */
  alCorregir: (() => void) | undefined = undefined;
  /** Lo que da la IA en la pasada `numero` (desde 0, contando todas las que le piden). */
  pasadaDe: (peticion: PeticionDeCorreccion, numero: number) => Promise<unknown> = () =>
    Promise.reject(new Error('Este test no corrige preguntas'));
  readonly reconocimientos: (readonly DocumentoLeido[])[] = [];
  readonly peticiones: PeticionDeExamen[] = [];
  /** Las pasadas que le han pedido, en orden. */
  readonly correcciones: PeticionDeCorreccion[] = [];

  reconocerExamenes(documentos: readonly DocumentoLeido[]): Promise<readonly ModeloReconocido[]> {
    this.reconocimientos.push(documentos);
    return this.rechazoAlReconocer === undefined
      ? Promise.resolve(this.reconocidos)
      : Promise.reject(this.rechazoAlReconocer);
  }

  escribirExamen(peticion: PeticionDeExamen): Promise<unknown> {
    this.peticiones.push(peticion);
    this.alEscribir?.();
    return this.rechazoAlEscribir === undefined
      ? Promise.resolve(this.respuestaExamen)
      : Promise.reject(this.rechazoAlEscribir);
  }

  corregirRespuesta(peticion: PeticionDeCorreccion): Promise<unknown> {
    const numero = this.correcciones.length;
    this.correcciones.push(peticion);
    this.alCorregir?.();
    return this.pasadaDe(peticion, numero);
  }
}

export interface Preparado {
  readonly entorno: Entorno;
  readonly casos: Omit<CasosDeExamenFinal, 'empezarExamenFinal'>;
  readonly estado: EstadoDominio;
  readonly ficheros: Ficheros;
  /** Lo que hay escrito, por ruta: un test borra una entrada para dejar un documento ilegible. */
  readonly contenidos: Map<string, Uint8Array>;
  readonly ia: IaDeExamenesFalsa;
  /** Mueve el reloj. */
  readonly fijarAhora: (ahora: Date) => void;
  /** Quita la IA: desde ahora `leerIaDeExamenes` da `undefined`. */
  readonly quitarLaIa: () => void;
}

/**
 * Un entorno con el contenido de arriba, el reloj en `ahora` y esa IA, sin ningún objetivo dominado. `parametros`
 * gana sobre los del examen y se lee en cada uso: un test que lo cambia después lo nota enseguida.
 */
export function prepararExamen(ahora: Date = INICIO, parametros: ParametrosJson = {}): Preparado {
  const { ficheros, contenidos } = ficherosEnMemoria();
  escribirContenido(ficheros);
  let reloj = ahora;
  const iaDePrueba = new IaDeExamenesFalsa();
  let ia: IaDeExamenes | undefined = iaDePrueba;
  const base = dependenciasDePrueba(ficheros, () => ({ ...PARAMETROS_DEL_EXAMEN, ...parametros }));
  const dependencias = { ...base, reloj: { ahora: () => reloj }, leerIaDeExamenes: () => ia };
  const entorno: Entorno = { dependencias, persona: new EstadoPersona() };
  return {
    entorno,
    casos: crearCasosDeExamenFinal(entorno),
    estado: entorno.persona.estadoDe(DOMINIO),
    ficheros,
    contenidos,
    ia: iaDePrueba,
    fijarAhora: (nuevo) => {
      reloj = nuevo;
    },
    quitarLaIa: () => {
      ia = undefined;
    },
  };
}

/** La persona domina todos los objetivos del contenido. */
export function dominarTodos(estado: EstadoDominio): void {
  OBJETIVOS.forEach((id) => {
    estado.avance.cambiarDominado({ fecha: INICIO, objetivo: id, dominado: true, acierto: 0.9 });
  });
}

const bytesDe = (texto: string): Uint8Array => new TextEncoder().encode(texto);

/** El PDF `nombre` en el material, con los bytes que lee la IA: el texto «PDF de <nombre>». */
export function anadirPdf(ficheros: Ficheros, nombre: string): void {
  guardarDocumento(ficheros, DOMINIO, { nombre, bytes: bytesDe(`PDF de ${nombre}`), paginas: [`Texto de ${nombre}`] });
}

/** Una página web en el material: la IA lee su texto, las páginas unidas con un salto de línea. */
export function anadirPaginaWeb(ficheros: Ficheros, url: string, paginas: readonly string[]): void {
  guardarDocumento(ficheros, DOMINIO, { url, copia: bytesDe('<html></html>'), formato: 'html', paginas });
}

/** Lo que lee la IA de un PDF añadido con `anadirPdf`. */
export function lecturaDelPdf(nombre: string): DocumentoLeido {
  return { documento: nombre, pdf: bytesDe(`PDF de ${nombre}`) };
}

/** Un examen del material que la IA reconoce, con 3 cerradas, 1 abierta y 90 minutos (como el modelo de `examenValido`). */
export function modeloReconocido(documento: string): ModeloReconocido {
  return { documento, preguntasCerradas: 3, preguntasAbiertas: 1, minutos: 90 };
}

/**
 * Un examen ya comprobado, de 90 minutos según `parcial-2024.pdf`: tres cerradas, C1 de O1, C2 de O2 y C3 de O3,
 * todas con «b» como correcta, y una abierta, A1, de O1.
 */
export const EXAMEN_COMPROBADO: ExamenComprobado = examenComprobado(
  [modelo({ documento: 'parcial-2024.pdf', minutos: 90 })],
  { minutos: 90, propuesta_por_la_ia: false },
  [
    cerradaComprobada('C1', 'O1'),
    cerradaComprobada('C2', 'O2'),
    cerradaComprobada('C3', 'O3'),
    abiertaComprobada('A1', 'O1'),
  ],
);

/** El instante en que se acaba el tiempo de `EXAMEN_COMPROBADO` si se empezó en `INICIO`: las 11:30. */
export const FIN_DEL_EXAMEN = new Date(INICIO.getTime() + 90 * UN_MINUTO);

/** Cada pregunta del examen entregado con su respuesta, `[id, respuesta]`, en el orden del examen. */
export const respuestasDelEntregado = (
  entregado: ExamenEntregado | undefined,
): (readonly [string, string | undefined])[] =>
  (entregado?.preguntas ?? []).map(({ id, respuesta }) => [id, respuesta]);

/** Lo que dice un `EXAMEN_COMPROBADO` entregado cuando la persona solo respondió la C1, con «b». */
export const SOLO_C1_RESPONDIDA = [
  ['C1', 'b'],
  ['C2', undefined],
  ['C3', undefined],
  ['A1', undefined],
];
