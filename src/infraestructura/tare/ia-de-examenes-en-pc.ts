import type { IaDeExamenes } from '../../aplicacion/comun/puertos.ts';
import type { OpcionesClaudeCode } from '../mate/claude-code-en-pc.ts';

// La IA del «Examen final» con Claude Code instalado en el PC (TARE-2): reconoce los exámenes del material y
// escribe el examen. Lanza el programa como la redacción del material (`entregaDeClaudeCode`), con las mismas
// opciones, y con la petición de `config/peticion-ia.md` entera, cuya parte «Examen final» (F1-F9) es la que vale.

/**
 * Cada llamada crea una carpeta temporal, escribe ahí los documentos que recibe (`documento-<n>.pdf` con su `pdf` o
 * `documento-<n>.txt` con su `texto`, `n` desde 1 en su orden), lanza `<ejecutable> -p --tools <herramientas>
 * --allowedTools <herramientas> --no-session-persistence <--model y --effort> --output-format json --json-schema
 * <esquema>` con esa carpeta como directorio de trabajo y le pasa por la entrada el texto de `rutaPeticion`, una
 * línea en blanco y un bloque JSON con lo que pide. Borra la carpeta en todos los casos. Si `entregaDeClaudeCode`
 * rechaza, rechaza con el mismo error.
 * - **`reconocerExamenes(documentos)`**: sin documentos da `[]` sin lanzar nada. Herramientas: `Read`. Bloque:
 *   `{ "tarea": "reconocer_examenes", "documentos": [ { "documento", "fichero" }, … ] }`. Esquema
 *   `ESQUEMA_DEL_RECONOCIMIENTO`. Da los `examenes` de la entrega cuyo `documento` es uno de los recibidos y con
 *   `preguntas_cerradas` y `preguntas_abiertas` enteros ≥ 0 y `minutos`, si está, positivo, como
 *   `ModeloReconocido`, en su orden; los demás los descarta.
 * - **`escribirExamen(peticion)`**: escribe los `documentosDeLosModelos`. Herramientas: `Read` y, solo si
 *   `puedeBuscarEnInternet`, también `WebSearch` y `WebFetch` (separadas por comas). Bloque: `{ "tarea":
 *   "escribir_examen", "objetivos", "modelos": [ { "documento", "fichero", "preguntas_cerradas",
 *   "preguntas_abiertas", "minutos"? }, … ], "puede_buscar_en_internet", "enunciados_vistos" }`. Esquema
 *   `ESQUEMA_DEL_EXAMEN`. Da el `examen` de la entrega tal cual (`null` si la IA no encontró modelos, F9), sin
 *   validarlo: lo comprueba la aplicación.
 * - **`corregirRespuesta`**: rechaza siempre; la corrección es de `tare-examen-correccion`.
 */
export function crearIaDeExamenesEnPc(opciones: OpcionesClaudeCode): IaDeExamenes {
  throw new Error('sin cuerpo');
}
