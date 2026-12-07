// Dobles de los casos de uso de TARE para las pantallas del resultado, la corrección, «Corrigiendo» y el nivel experto. No
// es un fichero de tests: vitest solo recoge los *.test.ts. Cada doble apunta su nombre en `orden`, para ver en qué orden
// los llama la pantalla, y lo que contesta lo decide el escenario (por defecto, un examen entregado y corregido).
import { expect } from 'vitest';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type {
  CorreccionDelExamen,
  EstadoDelExamen,
  ExamenPresentado,
  OfertaDeExamenFinal,
  ResultadoDeEmpezar,
  ResultadoDelExamen,
} from '../../../../src/aplicacion/tare/examen-final.ts';
import type { NivelExperto } from '../../../../src/aplicacion/tare/tareas.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { conCasos, peticionEmparejada } from './peticion-de-prueba.ts';

/** Un texto con las cinco cosas que `escapar` tiene que neutralizar. */
export const HOSTIL = `<b a="1" c='2'>&`;
export const HOSTIL_ESCAPADO = '&lt;b a=&quot;1&quot; c=&#39;2&#39;&gt;&amp;';

/** Lo que contesta cada caso de uso; lo que falta, la respuesta de un examen entregado y corregido. */
export interface Escenario {
  readonly estado?: Resultado<EstadoDelExamen>;
  readonly corregir?: Resultado<null>;
  readonly resultado?: Resultado<ResultadoDelExamen>;
  readonly correccion?: Resultado<CorreccionDelExamen>;
  readonly nivel?: Resultado<NivelExperto>;
  readonly oferta?: Resultado<OfertaDeExamenFinal>;
  readonly empezar?: Resultado<ResultadoDeEmpezar>;
  readonly responder?: Resultado<null>;
  readonly entregar?: Resultado<ResultadoDelExamen>;
}

/** Lo que han recibido los casos de uso: el orden de las llamadas y la petición de cada una. */
export interface Llamadas {
  readonly orden: string[];
  readonly dominios: string[];
  readonly preguntas: string[];
  /** Cada respuesta que la pantalla ha guardado con `responderPreguntaDelExamen`. */
  readonly respuestas: { readonly dominio: string; readonly pregunta: string; readonly respuesta: string }[];
}

/** El examen que presenta `empezarExamenFinal` por defecto: una cerrada («p1») y una abierta («p2»). */
const EXAMEN_PRESENTADO: ExamenPresentado = {
  preguntas: [
    {
      id: 'p1',
      objetivo: 'Oferta',
      tipo: 'cerrada',
      enunciado: 'Primera pregunta',
      opciones: ['Elástica', 'Inelástica'],
    },
    { id: 'p2', objetivo: 'Elasticidad', tipo: 'abierta', enunciado: 'Segunda pregunta', opciones: [] },
  ],
  modelos: [],
  duracion: { minutos: 90, origen: 'ia', preguntas: 2 },
  empezadoEn: '2026-12-07T10:00:00.000Z',
};

/** Un examen en curso, con `EXAMEN_PRESENTADO`. */
export const EN_CURSO: EstadoDelExamen = { entregado: false, examen: EXAMEN_PRESENTADO };

/** `empezarExamenFinal` presenta el examen. */
export const EMPEZAR_PRESENTADO: ResultadoDeEmpezar = { presentado: true, examen: EXAMEN_PRESENTADO };

/** `empezarExamenFinal` no presenta el examen: le falta una pregunta del objetivo «Oferta», y se puede pedir otra vez. */
export const EMPEZAR_NO_CUMPLE: ResultadoDeEmpezar = {
  presentado: false,
  faltas: [{ codigo: 'sin_pregunta_de_objetivo', objetivo: 'Oferta' }],
  ofrece: 'pedirlo_otra_vez',
};

/** Lo que dice el texto de la falta de `EMPEZAR_NO_CUMPLE`. */
export const TEXTO_DE_LA_FALTA = 'No tiene ninguna pregunta de «Oferta».';

/** Un examen entregado y corregido: aprobado, con una cerrada acertada y una abierta («p2») acertada. */
const RESULTADO_CORREGIDO: ResultadoDelExamen = {
  corrigiendo: false,
  aprobado: true,
  acierto: { acertadas: 2, cuentan: 2 },
  aciertoParaAprobar: 85,
  preguntas: [
    { id: 'p1', objetivo: 'Oferta', tipo: 'cerrada', resultado: 'acertada', respondida: true },
    { id: 'p2', objetivo: 'Elasticidad', tipo: 'abierta', resultado: 'acertada', respondida: true },
  ],
  objetivosFallados: [],
};

/** El mismo examen mientras la IA corrige la abierta. */
export const RESULTADO_CORRIGIENDO: ResultadoDelExamen = {
  corrigiendo: true,
  aprobado: false,
  acierto: { acertadas: 1, cuentan: 1 },
  aciertoParaAprobar: 85,
  preguntas: [
    { id: 'p1', objetivo: 'Oferta', tipo: 'cerrada', resultado: 'acertada', respondida: true },
    { id: 'p2', objetivo: 'Elasticidad', tipo: 'abierta', resultado: 'corrigiendo', respondida: true },
  ],
  objetivosFallados: [],
};

type CriterioDePrueba = CorreccionDelExamen['criterios'][number];

/** Un criterio de corrección con nivel y, si se da, el nivel que basta; los textos salen del nombre. */
export function criterio(nombre: string, nivel: number, nivelQueBasta?: number): CriterioDePrueba {
  return {
    criterio: nombre,
    nivel,
    ...(nivelQueBasta === undefined ? {} : { nivelQueBasta }),
    descriptorNivel: `descriptor ${nombre}`,
    descriptorNivelMaximo: `máximo ${nombre}`,
    justificacion: `porque ${nombre}`,
    notas: [nivel, nivel, nivel],
  };
}

/** La corrección de «p2»: tres criterios, con niveles 1, 2 y 3. */
const CORRECCION_DE_P2: CorreccionDelExamen = {
  pregunta: 'p2',
  enunciado: 'Segunda pregunta',
  respuesta: 'mi respuesta',
  criterios: ['Argumento', 'Teoría', 'Claridad'].map((criterio, indice) => ({
    criterio,
    nivel: indice + 1,
    descriptorNivel: `descriptor ${criterio}`,
    descriptorNivelMaximo: `máximo ${criterio}`,
    nivelQueBasta: 1,
    justificacion: `porque ${criterio}`,
    notas: [indice + 1, indice + 1, indice + 1],
  })),
  resultado: 'acertada',
  avisos: ['la_nota_de_la_ia_puede_tener_errores'],
  notaDudosa: false,
};

/** Un examen entregado que espera a la IA, con 4 respuestas y 1 sin responder. */
export const ENTREGADO_CORRIGIENDO: EstadoDelExamen = {
  entregado: true,
  respuestas: 4,
  sinResponder: 1,
  corrigiendo: true,
};

/** Un examen entregado y ya corregido. */
export const ENTREGADO_CORREGIDO: EstadoDelExamen = {
  entregado: true,
  respuestas: 5,
  sinResponder: 0,
  corrigiendo: false,
};

/** Un nivel experto sin cumplir, con la fecha en que otro aprobado lo daría. */
export const NIVEL_SIN_CUMPLIR: NivelExperto = {
  cumpleDefinicionOperativa: false,
  examenesAprobados: [],
  regla: { examenesRequeridos: 2, aciertoParaAprobar: 85, separacionMinimaMeses: 3 },
  avisos: [],
  otroAprobadoDesde: undefined,
};

/** Una petición con los casos de TARE de `escenario` hechos con dobles, y lo que han recibido. */
export function peticionDeTare(escenario: Escenario = {}): { peticion: PeticionDePantalla; llamadas: Llamadas } {
  const llamadas: Llamadas = { orden: [], dominios: [], preguntas: [], respuestas: [] };
  const anotar = (nombre: string, dominio: string, pregunta?: string): void => {
    llamadas.orden.push(nombre);
    llamadas.dominios.push(dominio);
    if (pregunta !== undefined) {
      llamadas.preguntas.push(pregunta);
    }
  };
  const casos: Partial<Aplicacion> = {
    consultarExamenFinal: ({ dominio }) => {
      anotar('consultarExamenFinal', dominio);
      return escenario.estado ?? aceptar(ENTREGADO_CORREGIDO);
    },
    corregirExamenFinalPendiente: ({ dominio }) => {
      anotar('corregirExamenFinalPendiente', dominio);
      // Una promesa, como la de verdad: la pantalla tiene que esperarla.
      return Promise.resolve(escenario.corregir ?? aceptar(null));
    },
    consultarResultadoExamenFinal: ({ dominio }) => {
      anotar('consultarResultadoExamenFinal', dominio);
      return escenario.resultado ?? aceptar(RESULTADO_CORREGIDO);
    },
    consultarCorreccionDePregunta: ({ dominio, pregunta }) => {
      anotar('consultarCorreccionDePregunta', dominio, pregunta);
      return escenario.correccion ?? aceptar(CORRECCION_DE_P2);
    },
    evaluarNivelExperto: ({ dominio }) => {
      anotar('evaluarNivelExperto', dominio);
      return escenario.nivel ?? aceptar(NIVEL_SIN_CUMPLIR);
    },
    consultarOfertaExamenFinal: ({ dominio }) => {
      anotar('consultarOfertaExamenFinal', dominio);
      return escenario.oferta ?? aceptar({ ofrecido: true, avisos: [] });
    },
    empezarExamenFinal: ({ dominio }) => {
      anotar('empezarExamenFinal', dominio);
      return Promise.resolve(escenario.empezar ?? aceptar(EMPEZAR_PRESENTADO));
    },
    responderPreguntaDelExamen: (peticion) => {
      anotar('responderPreguntaDelExamen', peticion.dominio, peticion.pregunta);
      llamadas.respuestas.push(peticion);
      return escenario.responder ?? aceptar(null);
    },
    entregarExamenFinal: ({ dominio }) => {
      anotar('entregarExamenFinal', dominio);
      return Promise.resolve(escenario.entregar ?? aceptar(RESULTADO_CORREGIDO));
    },
  };
  return { peticion: conCasos(peticionEmparejada(), casos), llamadas };
}

/** `GET <ruta>?<consulta>` de la pantalla, esperando a la aplicación si hace falta. */
export async function pedirA(
  pantalla: PantallaWeb,
  peticion: PeticionDePantalla,
  consulta: string,
): Promise<Resultado<Pagina>> {
  return await pantalla.pagina({ ...peticion, parametros: new URLSearchParams(consulta) });
}

/** La página de `GET <ruta>?<consulta>`; falla si la pantalla rechaza. */
export async function paginaDeLa(
  pantalla: PantallaWeb,
  peticion: PeticionDePantalla,
  consulta: string,
): Promise<Pagina> {
  const pagina = await pedirA(pantalla, peticion, consulta);
  if (!pagina.ok) {
    throw new Error(pagina.motivo);
  }
  return pagina.valor;
}

/** El cuerpo de la página de `GET <ruta>?<consulta>`; falla si la pantalla rechaza. */
export async function cuerpoDeLa(
  pantalla: PantallaWeb,
  peticion: PeticionDePantalla,
  consulta: string,
): Promise<string> {
  return (await paginaDeLa(pantalla, peticion, consulta)).cuerpo;
}

/** Comprueba que las páginas del examen final llevan el título «Examen final» y ninguna pestaña. */
export function esperarElTituloDelExamen(pagina: Pagina): void {
  expect(pagina.titulo).toBe('Examen final');
  expect(pagina.pestana).toBeUndefined();
}

/** Comprueba que la pantalla es la de `ruta` y que no tiene acciones `POST`. */
export function esperarLaRuta(pantalla: PantallaWeb, ruta: string): void {
  expect(pantalla.ruta).toBe(ruta);
  expect(pantalla.acciones).toBeUndefined();
}

/** Comprueba que sin `consulta` válida la página rechaza sin llamar a ningún caso de uso. */
export async function esperarRechazoSinLlamar(pantalla: PantallaWeb, consultas: readonly string[]): Promise<void> {
  const { peticion, llamadas } = peticionDeTare();
  for (const consulta of consultas) {
    expect((await pedirA(pantalla, peticion, consulta)).ok).toBe(false);
  }
  expect(llamadas.orden).toEqual([]);
}

/** Comprueba que, con este escenario, la página rechaza con `motivo` y llama a los casos de uso en `orden`. */
export async function esperarElMotivo(
  pantalla: PantallaWeb,
  escenario: Escenario,
  esperado: { readonly consulta: string; readonly motivo: string; readonly orden: readonly string[] },
): Promise<void> {
  const { peticion, llamadas } = peticionDeTare(escenario);
  expect(await pedirA(pantalla, peticion, esperado.consulta)).toEqual({ ok: false, motivo: esperado.motivo });
  expect(llamadas.orden).toEqual(esperado.orden);
}

/** Comprueba que el `HOSTIL` del cuerpo sale escapado y que no queda ni rastro del texto sin escapar. */
export function esperarEscapado(cuerpo: string): void {
  expect(cuerpo).toContain(HOSTIL_ESCAPADO);
  expect(cuerpo).not.toContain(HOSTIL);
}

/** La consulta de un dominio con caracteres especiales. */
export const CONSULTA_HOSTIL = `dominio=${encodeURIComponent(HOSTIL)}`;
