import type { CodigoDeFalta, ExamenPresentado, FaltaPresentada, ResultadoDelExamen } from '../tare/examen-final.ts';
import { porcentajeDeAcierto } from '../../dominio/comun/porcentaje.ts';
import { MS_POR_SEGUNDO, SEGUNDOS_POR_MINUTO } from '../../dominio/comun/unidades.ts';
import { fechaEnEspanol } from './pantalla-examen-fechas.ts';

// El modelo de las pantallas del examen final (TARE, ticket `tare-examen-pantallas`): lo que presentan los casos de
// `src/aplicacion/tare/examen-final.ts`, con las cuentas y los textos que no son HTML ya hechos. Datos, no HTML: el HTML
// lo arman `src/interfaz/pantallas/tare/`. Decisiones en «## Diseño» del ticket.

/** Una marca de color de la lista de preguntas: `hecho` (verde), `fallo` (rojo), `aviso` (amarillo) o `neutra`. */
type ClaseDeMarca = 'hecho' | 'fallo' | 'aviso' | 'neutra';

/** El texto de una marca y su color. */
interface MarcaDePregunta {
  readonly texto: string;
  readonly clase: ClaseDeMarca;
}

/** Una pregunta en la lista del resultado o de «corrigiendo». */
export interface FilaDePregunta {
  /** Su `id` en el examen. */
  readonly id: string;
  /** «P1», «P2»… (`etiquetaDePregunta` de su posición, de 1 a n). */
  readonly etiqueta: string;
  readonly objetivo: string;
  readonly tipo: 'cerrada' | 'abierta';
  readonly marca: MarcaDePregunta;
}

/** Un objetivo en el resultado de un examen suspendido. */
export interface FilaDeObjetivo {
  readonly objetivo: string;
  readonly acertadas: number;
  /** Las preguntas del objetivo que no son nota dudosa. */
  readonly cuentan: number;
  /** Las preguntas del objetivo con nota dudosa. */
  readonly dudosas: number;
  /** Entero de 0 a 100; 0 si no cuenta ninguna. */
  readonly porcentaje: number;
  /** `true` si el objetivo está en `objetivosFallados`: vuelve a la práctica. */
  readonly vuelveAPractica: boolean;
}

/** Las cuentas de la pantalla «Empezar el examen». */
export interface ResumenDelExamen {
  readonly preguntas: number;
  readonly cerradas: number;
  readonly abiertas: number;
  readonly minutos: number;
}

// Las unidades de tiempo y el porcentaje salen del dominio (`unidades.ts`, `porcentaje.ts`): aquí los números sueltos no se escriben.
const SEGUNDOS_POR_HORA = SEGUNDOS_POR_MINUTO * SEGUNDOS_POR_MINUTO;
// Los minutos y los segundos del reloj llevan siempre dos cifras («0:48:05»).
const CIFRAS_DEL_RELOJ = Number('2');
const PREFIJO_DE_ETIQUETA = 'P';

/** Un número de reloj con ceros a la izquierda hasta dos cifras. */
function conDosCifras(valor: number): string {
  return String(valor).padStart(CIFRAS_DEL_RELOJ, '0');
}

/** Las marcas de cada resultado de una pregunta (el color y el texto que se ven en la lista). */
const MARCAS: Readonly<Record<ResultadoDelExamen['preguntas'][number]['resultado'], MarcaDePregunta>> = {
  acertada: { texto: 'Acertada', clase: 'hecho' },
  fallada: { texto: 'Fallada', clase: 'fallo' },
  dudosa: { texto: 'Nota dudosa: no cuenta para el aprobado', clase: 'aviso' },
  corrigiendo: { texto: 'Corrigiendo…', clase: 'aviso' },
};

/** La marca de una pregunta que no se respondió (TARE-2.10): cuenta como fallada, pero se distingue de una respondida mal. */
const MARCA_SIN_RESPONDER: MarcaDePregunta = { texto: 'Sin responder', clase: 'fallo' };

/**
 * El texto de cada falta que no lleva nada de la falta dentro (`sin_pregunta_de_objetivo` lleva el objetivo y va aparte).
 * Las de `abiertas_fuera_de_proporcion` y `repite_enunciado_de_examen_anterior` son el texto sin cifras ni fecha, para
 * cuando la falta no los trae.
 */
const TEXTOS_DE_FALTA: Readonly<Record<Exclude<CodigoDeFalta, 'sin_pregunta_de_objetivo'>, string>> = {
  abiertas_fuera_de_proporcion: 'Tiene un número de preguntas abiertas que no sigue la proporción de sus modelos.',
  sin_modelo_citado: 'No cita ningún examen de modelo.',
  sin_duracion: 'No dice cuánto dura.',
  abierta_sin_respuesta_de_referencia: 'Tiene una pregunta abierta sin respuesta de referencia.',
  abierta_sin_ejemplo_de_nivel: 'Tiene una pregunta abierta sin el ejemplo de uno de sus niveles.',
  criterio_sin_nivel_que_basta: 'Tiene una pregunta abierta con un criterio que no dice qué nivel basta.',
  repite_enunciado_del_contenido: 'Una de sus preguntas tiene el mismo enunciado que una del contenido.',
  repite_enunciado_de_examen_anterior:
    'Una de sus preguntas tiene el mismo enunciado que una pregunta de un examen anterior.',
  formato_no_valido: 'No tiene el formato que se espera.',
  sin_modelos: 'No hay exámenes de modelo.',
};

/** La fila de un objetivo: cuenta sus preguntas por resultado; `corrigiendo` no es ni de las que cuentan ni de las dudosas. */
function filaDelObjetivo(resultado: ResultadoDelExamen, objetivo: string): FilaDeObjetivo {
  const suyas = resultado.preguntas.filter((pregunta) => pregunta.objetivo === objetivo);
  const acertadas = suyas.filter((pregunta) => pregunta.resultado === 'acertada').length;
  const dudosas = suyas.filter((pregunta) => pregunta.resultado === 'dudosa').length;
  const corrigiendo = suyas.filter((pregunta) => pregunta.resultado === 'corrigiendo').length;
  const cuentan = suyas.length - dudosas - corrigiendo;
  return {
    objetivo,
    acertadas,
    cuentan,
    dudosas,
    // Sin preguntas que cuenten no hay división posible: `porcentajeDeAcierto` da 0.
    porcentaje: porcentajeDeAcierto({ acertadas, cuentan }),
    vuelveAPractica: resultado.objetivosFallados.includes(objetivo),
  };
}

/** «P<posicion>»: `etiquetaDePregunta(3)` es «P3». La posición cuenta desde 1. */
export function etiquetaDePregunta(posicion: number): string {
  return `${PREFIJO_DE_ETIQUETA}${String(posicion)}`;
}

/**
 * Los segundos que quedan de un examen: `minutos` por 60 menos lo transcurrido desde `empezadoEn` (ISO 8601) hasta
 * `ahora`, redondeado hacia arriba a segundos enteros y sin bajar de 0. Con un `empezadoEn` que no es una fecha, 0.
 */
export function segundosQueQuedan(empezadoEn: string, minutos: number, ahora: Date): number {
  const empezado = Date.parse(empezadoEn);
  // Una fecha que no se entiende da NaN: sin un inicio fiable no hay tiempo que dar.
  if (Number.isNaN(empezado)) {
    return 0;
  }
  const msQueQuedan = minutos * SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO - (ahora.getTime() - empezado);
  // Hacia arriba: mientras quede una fracción de segundo, el reloj no marca 0 (el examen sigue abierto).
  return Math.max(0, Math.ceil(msQueQuedan / MS_POR_SEGUNDO));
}

/**
 * Los segundos como `H:MM:SS`, con las horas sin ceros a la izquierda: 4360 es «1:12:40»; 2885, «0:48:05»; 0, «0:00:00».
 * Un valor negativo o que no es finito se toma por 0.
 */
export function textoDelTiempo(segundos: number): string {
  const total = Number.isFinite(segundos) ? Math.max(0, Math.floor(segundos)) : 0;
  const horas = Math.floor(total / SEGUNDOS_POR_HORA);
  const minutos = Math.floor((total % SEGUNDOS_POR_HORA) / SEGUNDOS_POR_MINUTO);
  const resto = total % SEGUNDOS_POR_MINUTO;
  return `${String(horas)}:${conDosCifras(minutos)}:${conDosCifras(resto)}`;
}

/** Cuántas preguntas hay, cuántas cerradas y abiertas, y los minutos (`duracion.minutos`). */
export function resumenDelExamen(examen: ExamenPresentado): ResumenDelExamen {
  const cerradas = examen.preguntas.filter((pregunta) => pregunta.tipo === 'cerrada').length;
  return {
    preguntas: examen.preguntas.length,
    cerradas,
    abiertas: examen.preguntas.length - cerradas,
    minutos: examen.duracion.minutos,
  };
}

/**
 * La frase de la duración, sin el aviso del reloj:
 * - de un modelo con `documento`: «Dura 90 minutos porque es lo que dura parcial-2024.pdf.»;
 * - de un modelo sin `documento`: «Dura 90 minutos porque es lo que duran sus modelos.»;
 * - propuesta por la IA: «Dura 60 minutos: es la duración que propone la IA para 10 preguntas, porque sus modelos no
 *   dicen cuánto duran.» (con `preguntas`; sin él, «para este examen»).
 */
export function fraseDeLaDuracion(duracion: ExamenPresentado['duracion']): string {
  const minutos = String(duracion.minutos);
  if (duracion.origen === 'ia') {
    const paraCuantas =
      duracion.preguntas === undefined ? 'para este examen' : `para ${String(duracion.preguntas)} preguntas`;
    return `Dura ${minutos} minutos: es la duración que propone la IA ${paraCuantas}, porque sus modelos no dicen cuánto duran.`;
  }
  if (duracion.documento === undefined) {
    return `Dura ${minutos} minutos porque es lo que duran sus modelos.`;
  }
  return `Dura ${minutos} minutos porque es lo que dura ${duracion.documento}.`;
}

/**
 * La línea de `abiertas_fuera_de_proporcion`: con las cifras de la falta, «Tiene 6 preguntas abiertas, y con la proporción de
 * sus modelos debería tener entre 3 y 5.» (con 1, «Tiene 1 pregunta abierta,»); si falta alguna, el texto sin cifras.
 */
function textoDeLasAbiertas(falta: FaltaPresentada): string {
  const { abiertas, minimo, maximo } = falta;
  if (abiertas === undefined || minimo === undefined || maximo === undefined) {
    return TEXTOS_DE_FALTA.abiertas_fuera_de_proporcion;
  }
  // En singular («1 pregunta abierta») solo cuando es exactamente una.
  const cuantas = abiertas === 1 ? '1 pregunta abierta' : `${String(abiertas)} preguntas abiertas`;
  return `Tiene ${cuantas}, y con la proporción de sus modelos debería tener entre ${String(minimo)} y ${String(maximo)}.`;
}

/**
 * Una línea de «Lo que le falta» por cada falta de `empezarExamenFinal`, con el `objetivo` y los números y la fecha de la
 * falta (`FaltaPresentada`) cuando los trae. Como `empezar-no-cumple-causas.html`:
 * - `sin_pregunta_de_objetivo`: «No tiene ninguna pregunta de «<objetivo>».»;
 * - `abiertas_fuera_de_proporcion`: «Tiene <abiertas> preguntas abiertas, y con la proporción de sus modelos debería tener
 *   entre <minimo> y <maximo>.» (con `abiertas` 1, «Tiene 1 pregunta abierta,»; sin esos tres números, el texto sin cifras de hoy);
 * - `sin_modelo_citado`: «No cita ningún examen de modelo.»;  `sin_duracion`: «No dice cuánto dura.»;
 * - `abierta_sin_respuesta_de_referencia`: «Tiene una pregunta abierta sin respuesta de referencia.»;
 * - `abierta_sin_ejemplo_de_nivel`: «Tiene una pregunta abierta sin el ejemplo de uno de sus niveles.»;
 * - `criterio_sin_nivel_que_basta`: «Tiene una pregunta abierta con un criterio que no dice qué nivel basta.»;
 * - `repite_enunciado_del_contenido`: «Una de sus preguntas tiene el mismo enunciado que una del contenido.»;
 * - `repite_enunciado_de_examen_anterior`: con `examenDel` (AAAA-MM-DD), «Una de sus preguntas tiene el mismo enunciado que una
 *   del examen del <fecha en español, como `fechaEnEspanol`>.»; sin él, «…que una pregunta de un examen anterior.»;
 * - `formato_no_valido`: «No tiene el formato que se espera.»;  `sin_modelos`: «No hay exámenes de modelo.».
 * La fecha en español sale de `fechaEnEspanol` (`pantalla-examen-fechas.ts`), que comparte con la vista «Nivel experto».
 */
export function textoDeLaFalta(falta: FaltaPresentada): string {
  if (falta.codigo === 'sin_pregunta_de_objetivo') {
    // Sin el objetivo en la falta no se puede nombrar: se dice «uno de los objetivos».
    const cual = falta.objetivo === undefined ? 'uno de los objetivos' : `«${falta.objetivo}»`;
    return `No tiene ninguna pregunta de ${cual}.`;
  }
  if (falta.codigo === 'abiertas_fuera_de_proporcion') {
    return textoDeLasAbiertas(falta);
  }
  if (falta.codigo === 'repite_enunciado_de_examen_anterior' && falta.examenDel !== undefined) {
    return `Una de sus preguntas tiene el mismo enunciado que una del examen del ${fechaEnEspanol(falta.examenDel)}.`;
  }
  return TEXTOS_DE_FALTA[falta.codigo];
}

/** La marca de una pregunta: «Sin responder» si no se respondió (sale `fallada`, pero no es lo mismo que fallar), si no la de su resultado. */
function marcaDeLaPregunta(pregunta: ResultadoDelExamen['preguntas'][number]): MarcaDePregunta {
  if (!pregunta.respondida && pregunta.resultado === 'fallada') {
    return MARCA_SIN_RESPONDER;
  }
  return MARCAS[pregunta.resultado];
}

/**
 * Una fila por pregunta del resultado, en su orden, con `etiquetaDePregunta` de su posición. La marca: `acertada` →
 * «Acertada» (`hecho`); `fallada` → «Fallada» (`fallo`); `dudosa` → «Nota dudosa: no cuenta para el aprobado» (`aviso`);
 * `corrigiendo` → «Corrigiendo…» (`aviso`). Una pregunta con `respondida` `false` y resultado `fallada` es «Sin responder»
 * (`fallo`), no «Fallada» (la maqueta `corrigiendo.html`).
 */
export function filasDeLasPreguntas(resultado: ResultadoDelExamen): readonly FilaDePregunta[] {
  return resultado.preguntas.map((pregunta, indice) => ({
    id: pregunta.id,
    etiqueta: etiquetaDePregunta(indice + 1),
    objetivo: pregunta.objetivo,
    tipo: pregunta.tipo,
    marca: marcaDeLaPregunta(pregunta),
  }));
}

/**
 * Una fila por objetivo, en el orden en que aparece por primera vez en `resultado.preguntas`, con sus preguntas
 * acertadas, las que cuentan (las que no son `dudosa` ni `corrigiendo`) y las dudosas.
 */
export function filasDeLosObjetivos(resultado: ResultadoDelExamen): readonly FilaDeObjetivo[] {
  // `Set` conserva el orden de inserción: el de la primera aparición de cada objetivo.
  const objetivos = new Set(resultado.preguntas.map((pregunta) => pregunta.objetivo));
  return [...objetivos].map((objetivo) => filaDelObjetivo(resultado, objetivo));
}

/** El número de la pregunta `id` (de 1 a n) en `resultado.preguntas`, o `undefined` si no es suya. */
export function posicionDeLaPregunta(resultado: ResultadoDelExamen, id: string): number | undefined {
  const indice = resultado.preguntas.findIndex((pregunta) => pregunta.id === id);
  return indice === -1 ? undefined : indice + 1;
}
