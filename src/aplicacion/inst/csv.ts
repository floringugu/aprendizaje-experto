// La exportación en CSV (INST): un fichero por cada clase de registro, con las filas de todos los
// dominios de la persona en orden cronológico (INST-2.2). Por ahora solo los ficheros que llena el
// criterio de dominio (MAST), AYUD y el examen final (TARE): respuestas.csv, cambios_ayuda.csv,
// objetivos_dominados.csv, cambios_fase.csv, autoexplicaciones.csv y examenes_finales.csv.
//
// Cada fichero se describe con sus columnas propias y cómo sacar sus filas del estado de un
// dominio. Lo que comparten todos (las columnas fecha y dominio, el formato y el orden) va en
// `exportarCsv`, una sola vez.
import type { CriterioCorregido } from '../../dominio/tare/correccion-abierta.ts';
import { aciertoDelExamen } from '../../dominio/tare/examen-final.ts';
import type { PreguntaCorregida } from '../../dominio/tare/examen-final.ts';
import type { Entorno, EstadoDominio } from '../comun/estado.ts';
import type { CasosDeExportacion } from './exportacion.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { ParametrosJson } from '../comun/puertos.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import type { ExamenEntregado } from '../tare/estado-examen.ts';

type PeticionCsv = Parameters<CasosDeExportacion['exportarCsv']>[0];

interface FilaCsv {
  readonly fecha: Date;
  /** Los valores de las columnas propias del fichero, en el orden de su cabecera. */
  readonly valores: readonly string[];
}

interface FicheroCsv {
  /** Las columnas que van detrás de fecha y dominio. */
  readonly columnas: readonly string[];
  /** `parametros` es la configuración de `config/parametros/`: solo la lee el fichero que la necesita. */
  readonly filas: (estado: EstadoDominio, parametros: ParametrosJson) => readonly FilaCsv[];
}

// Las columnas de las notas de un criterio del examen: el CSV lleva las tres primeras (INST-1.4). Se cuentan aquí, y no
// con un 3 suelto, para que la cabecera y las filas no puedan separarse.
const COLUMNAS_DE_NOTAS = ['nota_1', 'nota_2', 'nota_3'];

const FICHEROS = new Map<string, FicheroCsv>([
  [
    'respuestas.csv',
    {
      columnas: [
        'contexto',
        'item',
        'objetivo',
        'correcta',
        'latencia_ms',
        'tras_ejemplo',
        'pasos_retirados',
        'confianza',
      ],
      // La latencia y si responde tras un ejemplo quedan vacías: la aplicación aún no las mide. La
      // confianza, en un reintento, que no la pide (@RECU-6.3).
      filas: (estado) =>
        estado.respuestas.intentos.map((intento) => ({
          fecha: intento.fecha,
          valores: [
            intento.contexto,
            intento.item,
            intento.objetivo,
            String(intento.correcta),
            '',
            '',
            String(intento.pasosRetirados),
            intento.confianza === undefined ? '' : String(intento.confianza),
          ],
        })),
    },
  ],
  [
    'cambios_ayuda.csv',
    {
      columnas: ['objetivo', 'pasos_retirados_antes', 'pasos_retirados_despues', 'acierto_semana'],
      // Un cambio por fila: el que hizo el bucle semanal; el acierto de la semana va de 0 a 1 (@AYUD-2.1).
      filas: (estado) =>
        estado.ayuda.cambiosDeAyuda.map((cambio) => ({
          fecha: cambio.fecha,
          valores: [
            cambio.objetivo,
            String(cambio.pasosRetiradosAntes),
            String(cambio.pasosRetiradosDespues),
            String(cambio.aciertoSemana),
          ],
        })),
    },
  ],
  [
    'objetivos_dominados.csv',
    {
      columnas: ['objetivo', 'dominado', 'acierto'],
      filas: (estado) =>
        estado.avance.cambiosDominado.map((cambio) => ({
          fecha: cambio.fecha,
          valores: [cambio.objetivo, String(cambio.dominado), String(cambio.acierto)],
        })),
    },
  ],
  [
    'cambios_fase.csv',
    {
      columnas: ['fase_anterior', 'fase_nueva'],
      filas: (estado) =>
        estado.avance.cambiosFase.map((cambio) => ({ fecha: cambio.fecha, valores: [cambio.anterior, cambio.nueva] })),
    },
  ],
  [
    'examenes_finales.csv',
    {
      columnas: [
        'examen',
        'pregunta',
        'objetivo',
        'tipo',
        'enunciado',
        'respuesta',
        'criterio',
        ...COLUMNAS_DE_NOTAS,
        'mediana',
        'dudosa',
        'acertada',
        'acierto_examen',
        'aprobado',
      ],
      filas: filasDeExamenes,
    },
  ],
  [
    'autoexplicaciones.csv',
    {
      columnas: ['objetivo', 'texto'],
      filas: (estado) =>
        estado.autoexplicaciones.todas.map((escrita) => ({
          fecha: escrita.fecha,
          valores: [escrita.objetivo, escrita.texto],
        })),
    },
  ],
]);

/**
 * Las filas de examenes_finales.csv de un dominio (INST-1.1, INST-1.4): por cada examen entregado, en su orden, con la
 * fecha de la entrega, una fila por pregunta cerrada (o abierta sin `criterios`) con `criterio`, notas y `mediana`
 * vacíos, y una por criterio de cada abierta con `criterios`. `examen` es la posición del examen en el dominio (1, 2…);
 * `respuesta`, vacía si no la respondió; `nota_1`…`nota_3`, las tres primeras notas del criterio (vacías las que no
 * hay); `dudosa` y `acertada`, de la pregunta (`true`/`false`); `acierto_examen`, `acertadas / cuentan` de
 * `aciertoDelExamen` con el parámetro `acierto_examen_final` (vacío si no cuenta ninguna) y `aprobado`, también suyo.
 * Como el parámetro se lee de la configuración, las filas necesitan el entorno: la firma de `FicheroCsv.filas` cambia
 * a `(estado, parametros)`.
 */
function filasDeExamenes(estado: EstadoDominio, parametros: ParametrosJson): readonly FilaCsv[] {
  // El examen por corregir (`estado.examen.porCorregir`) no se exporta: aún no es un examen entregado y corregido.
  const { entregados } = estado.examen;
  // Sin exámenes no se lee el parámetro: un dominio sin examen se exporta aunque la configuración no lo traiga.
  if (entregados.length === 0) {
    return [];
  }
  const aciertoMinimo = parametroNumerico(parametros, 'acierto_examen_final');
  // La posición del examen en el dominio cuenta desde 1.
  return entregados.flatMap((entregado, posicion) => filasDelExamen(entregado, posicion + 1, aciertoMinimo));
}

/** Las filas de un examen entregado: las de cada pregunta, todas con la fecha de la entrega. */
function filasDelExamen(entregado: ExamenEntregado, posicion: number, aciertoMinimo: number): readonly FilaCsv[] {
  const { aprobado, acierto } = aciertoDelExamen(entregado.preguntas, aciertoMinimo);
  // Sin preguntas que cuenten no hay cociente (0 / 0 sería NaN): el acierto del examen queda vacío.
  const delExamen = [acierto.cuentan === 0 ? '' : String(acierto.acertadas / acierto.cuentan), String(aprobado)];
  return entregado.preguntas.flatMap((pregunta) =>
    criteriosDeLaPregunta(pregunta).map((criterio) => ({
      fecha: entregado.entregadoEn,
      valores: [
        String(posicion),
        pregunta.id,
        pregunta.objetivo,
        pregunta.tipo,
        pregunta.enunciado,
        pregunta.respuesta ?? '',
        ...valoresDelCriterio(criterio),
        String(pregunta.resultado === 'dudosa'),
        String(pregunta.resultado === 'acertada'),
        ...delExamen,
      ],
    })),
  );
}

/**
 * Un criterio por cada fila de la pregunta: los de su corrección o, si no los tiene (una cerrada, o una abierta que la
 * IA no corrigió), una sola fila sin criterio, que se pinta como `undefined`. Una lista vacía cuenta como sin criterios,
 * para que la pregunta no desaparezca del fichero.
 */
function criteriosDeLaPregunta(pregunta: PreguntaCorregida): readonly (CriterioCorregido | undefined)[] {
  const criterios = pregunta.criterios ?? [];
  return criterios.length === 0 ? [undefined] : criterios;
}

/** `criterio`, `nota_1`…`nota_3` y `mediana`: vacíos sin criterio, y vacías las notas que no hay (una o dos pasadas). */
function valoresDelCriterio(criterio: CriterioCorregido | undefined): readonly string[] {
  // Sin criterio, `?.` da `undefined` en todo y cada columna queda vacía: la misma ruta que una nota que no hay.
  const notas = COLUMNAS_DE_NOTAS.map((_columna, posicion) => {
    const nota = criterio?.notas[posicion];
    return nota === undefined ? '' : String(nota);
  });
  return [criterio?.criterio ?? '', ...notas, criterio === undefined ? '' : String(criterio.mediana)];
}

/**
 * Fecha ISO en UTC sin la «Z» final: con los milisegundos si los hay, como 2026-03-02T10:00:04.200 (INST-1.2), y sin
 * ellos si son 0, como 2026-05-04T11:30:00 (INST-1.4, INST-1.5).
 */
function fechaCsv(fecha: Date): string {
  // `toISOString` siempre escribe tres cifras de milisegundos y acaba en «Z»: sin milisegundos se quita «.000Z» de una
  // vez; con ellos, ese texto no está y solo se quita la «Z».
  return fecha.toISOString().replace('.000Z', '').replace('Z', '');
}

// Los caracteres que obligan a poner el valor entre comillas: la coma, la propia comilla y los dos saltos de línea.
const NECESITA_COMILLAS = /[",\n\r]/;

/**
 * Un valor como lo pide RFC 4180 (INST-1.6): entre comillas dobles, con cada comilla doblada, si lleva una coma, una
 * comilla doble o un salto de línea (`\n` o `\r`); si no, tal cual. Se aplica a todos los valores de todos los
 * ficheros, también a la cabecera.
 */
function valorCsv(valor: string): string {
  // Dentro de las comillas, una comilla se escribe doble (RFC 4180, 2.7).
  return NECESITA_COMILLAS.test(valor) ? `"${valor.replaceAll('"', '""')}"` : valor;
}

/**
 * El texto del fichero: coma como separador, una línea de cabecera y punto decimal (INST). Las filas
 * de la misma fecha conservan el orden en que se registraron. Los ficheros que todavía no se llenan
 * siguen sin implementar.
 * Cada valor pasa por `valorCsv`: los textos libres (autoexplicaciones, enunciados, respuestas) pueden llevar comas,
 * comillas o saltos de línea.
 */
export function exportarCsv(entorno: Entorno, peticion: PeticionCsv): Resultado<string> {
  const fichero = FICHEROS.get(peticion.fichero);
  if (fichero === undefined) {
    return sinImplementar();
  }
  const parametros = entorno.dependencias.leerParametros();
  const filas = Array.from(entorno.persona.todosLosDominios).flatMap(([dominio, estado]) =>
    fichero.filas(estado, parametros).map((fila) => ({ fecha: fila.fecha, valores: [dominio, ...fila.valores] })),
  );
  const ordenadas = filas.toSorted((primera, segunda) => primera.fecha.getTime() - segunda.fecha.getTime());
  const lineas = [
    ['fecha', 'dominio', ...fichero.columnas],
    ...ordenadas.map((fila) => [fechaCsv(fila.fecha), ...fila.valores]),
  ];
  return aceptar(lineas.map((linea) => `${linea.map(valorCsv).join(',')}\n`).join(''));
}
