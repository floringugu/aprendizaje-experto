import { readFileSync, writeFileSync } from 'node:fs';
import type {
  IaDeExamenes,
  LecturaDelDocumento,
  PeticionDeCorreccion,
  PeticionDeExamen,
} from '../../../../src/aplicacion/comun/puertos.ts';
import { crearIaDeExamenesEnPc } from '../../../../src/infraestructura/tare/ia-de-examenes-en-pc.ts';
import type { OpcionesClaudeCode } from '../../../../src/infraestructura/mate/claude-code-en-pc.ts';
import { crearPega, enCarpeta, leer, PETICION_DE_PRUEBA } from '../mate/claude-code-de-prueba.ts';

// Ayudantes de las pruebas de la IA del «Examen final» con Claude Code (`ia-de-examenes-en-pc*.test.ts`). Se apoyan en
// los de la redacción del material (`../mate/claude-code-de-prueba.ts`): la pega de `claude`, la carpeta de la prueba y
// el registro de argumentos. No se llama `*.test.ts` para que Vitest no lo ejecute como prueba.

type DocumentoLeido = LecturaDelDocumento & { readonly documento: string };

export const BYTES_PDF = Uint8Array.from([37, 80, 68, 70, 0, 255, 10, 13]);
export const PDF: DocumentoLeido = { documento: 'parcial-2024.pdf', pdf: BYTES_PDF };
export const WEB: DocumentoLeido = { documento: 'https://ejemplo.org/examen', texto: 'Examen de la web, con ñ y ¿?' };

/**
 * La pega que hace lo que Claude Code: anota lo que recibe por la entrada, el listado de su carpeta de trabajo y una
 * copia de esa carpeta, y entrega lo que dejó `responder` en `salida.json`.
 */
export function pegaDeExamenes(): string {
  return crearPega([
    `cat > '${enCarpeta('stdin.txt')}'`,
    `ls > '${enCarpeta('listado.txt')}'`,
    `mkdir '${enCarpeta('copia')}'`,
    `cp -R ./. '${enCarpeta('copia')}'`,
    `cat '${enCarpeta('salida.json')}'`,
  ]);
}

/** Lo que entregará la pega: el `structured_output` de un JSON sin errores. */
export function responder(entrega: unknown): void {
  writeFileSync(enCarpeta('salida.json'), JSON.stringify({ is_error: false, structured_output: entrega }));
}

/** Lo que se puede pedir además del ejecutable: el plazo, el modelo y el esfuerzo. */
type OpcionesExtra = Pick<OpcionesClaudeCode, 'plazoRedaccionMs' | 'modelo' | 'esfuerzo'>;

/** La IA con `ejecutable` y la petición `peticion.md` de la prueba. */
export function crearIa(ejecutable: string, extra: OpcionesExtra = {}): IaDeExamenes {
  writeFileSync(enCarpeta('peticion.md'), PETICION_DE_PRUEBA);
  return crearIaDeExamenesEnPc({ rutaPeticion: enCarpeta('peticion.md'), ejecutable, ...extra });
}

/** El bloque JSON que sigue al texto de la petición, con una línea en blanco entre los dos. */
export function bloqueDeLaEntrada(): unknown {
  const entrada = leer('stdin.txt');
  if (!entrada.startsWith(`${PETICION_DE_PRUEBA}\n{`)) {
    throw new Error(`La entrada no es la petición, una línea en blanco y un JSON: ${entrada}`);
  }
  return JSON.parse(entrada.slice(PETICION_DE_PRUEBA.length + 1));
}

/** Un fichero de la carpeta de trabajo, tal como estaba al lanzar el programa. */
export const ficheroCopiado = (nombre: string): Uint8Array => readFileSync(enCarpeta(`copia/${nombre}`));

/** Una petición de examen con un modelo del material (el PDF, con minutos) y otro de la web (sin minutos). */
export const PETICION_CON_MODELOS: PeticionDeExamen = {
  objetivos: [
    { id: 'O1', instruccion: 'Sumar fracciones' },
    { id: 'O2', instruccion: 'Resolver ecuaciones' },
  ],
  modelos: [
    { documento: PDF.documento, preguntasCerradas: 3, preguntasAbiertas: 1, minutos: 90 },
    { documento: WEB.documento, preguntasCerradas: 5, preguntasAbiertas: 0 },
  ],
  documentosDeLosModelos: [PDF, WEB],
  puedeBuscarEnInternet: false,
  enunciadosVistos: ['¿Cuánto es 1/2 + 1/3?', 'Resuelve x + 2 = 5'],
};

/** Una petición sin modelos en el material: la IA busca en internet. */
export const PETICION_SIN_MODELOS: PeticionDeExamen = {
  objetivos: [{ id: 'O1', instruccion: 'Sumar fracciones' }],
  modelos: [],
  documentosDeLosModelos: [],
  puedeBuscarEnInternet: true,
  enunciadosVistos: [],
};

/** Una petición de corrección: una pregunta abierta con dos criterios, su respuesta de referencia y dos ejemplos. */
export const PETICION_DE_CORRECCION: PeticionDeCorreccion = {
  pregunta: 'Argumenta B.',
  rubrica: [
    {
      criterio: 'Argumento',
      niveles: [
        { nivel: 1, descriptor: 'da un argumento' },
        { nivel: 2, descriptor: 'lo apoya en la teoría' },
      ],
    },
    { criterio: 'Ejemplo', niveles: [{ nivel: 0, descriptor: 'no pone ejemplo' }] },
  ],
  respuestaDeReferencia: 'Porque C, como dice la teoría.',
  ejemplosPorNivel: [
    { nivel: 1, ejemplo: 'Porque C.' },
    { nivel: 2, ejemplo: 'Porque C, como dice la teoría.' },
  ],
  respuesta: 'Porque D.',
};

/** Las tres tareas de la IA, cada una con su petición de prueba: lo que comparten (los rechazos) se prueba con las tres. */
export const tareasDeLaIa = (ia: IaDeExamenes): (() => Promise<unknown>)[] => [
  () => ia.escribirExamen(PETICION_CON_MODELOS),
  () => ia.reconocerExamenes([PDF, WEB]),
  () => ia.corregirRespuesta(PETICION_DE_CORRECCION),
];
