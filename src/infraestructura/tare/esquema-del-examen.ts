// Los esquemas JSON que se le pasan a Claude Code con `--json-schema` (ver `ia-de-examenes-en-pc.ts`). Dicen la
// forma; lo que un esquema no dice (los objetivos cubiertos, la proporción, los enunciados vistos…) lo comprueba la
// aplicación (TARE-2.7).

/** `{ "examenes": [ { "documento", "preguntas_cerradas", "preguntas_abiertas", "minutos"? }, … ] }`. */
export const ESQUEMA_DEL_RECONOCIMIENTO = {};

/**
 * `{ "examen": <examen> | null }`, con el examen en el formato de `ExamenDeLaIa` (`src/aplicacion/tare/
 * examen-final.ts`): `modelos`, `duracion` y `preguntas`, cerradas (con `opciones` y `correcta`) o abiertas (con
 * `rubrica` de criterios con `niveles` y `nivel_que_basta`, `respuesta_de_referencia` y `ejemplos_por_nivel`).
 */
export const ESQUEMA_DEL_EXAMEN = {};
