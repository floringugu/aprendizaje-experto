// Constantes técnicas: unidades que no son decisiones pedagógicas y por eso no van en
// config/parametros/. Es el único fichero de src/ donde se permiten números sueltos.

const MS_POR_SEGUNDO = 1000;
const SEGUNDOS_POR_MINUTO = 60;
const MINUTOS_POR_HORA = 60;
const HORAS_POR_DIA = 24;
const DIAS_POR_SEMANA = 7;

export const MS_POR_DIA = HORAS_POR_DIA * MINUTOS_POR_HORA * SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO;

export const MS_POR_SEMANA = DIAS_POR_SEMANA * MS_POR_DIA;

/** Para redondear a dos decimales y quitar el ruido de la coma flotante (el factor de SM-2, 2,5 − 0,8…). */
export const CENTESIMAS_POR_UNIDAD = 100;

// Los números del algoritmo SM-2 (Woźniak, 1990). No son decisiones pedagógicas de este proyecto, sino la
// definición del algoritmo, y por eso no van en config/parametros/. Su uso está en src/dominio/planificador.ts.

/** El factor de facilidad de un ítem que SM-2 aún no ha programado. */
export const SM2_FACTOR_INICIAL = 2.5;

/** El factor de facilidad nunca baja de aquí. */
export const SM2_FACTOR_MINIMO = 1.3;

/** La mejor calidad de la escala 0-5 de SM-2: la que no resta nada al factor. */
export const SM2_CALIDAD_MAXIMA = 5;

/** El acierto se cuenta como calidad 4, «correcta, tras dudar» (decisión 3 del «Mecanismo» de PLAN). */
export const SM2_CALIDAD_DEL_ACIERTO = 4;

/** Lo que sube el factor en cada repaso, antes de restarle lo que falta para la calidad máxima. */
export const SM2_FACTOR_SUBE = 0.1;

/** Lo que baja el factor por cada punto que falta para la calidad máxima. */
export const SM2_FACTOR_BAJA_POR_PUNTO = 0.08;

/** Lo que baja el factor por el cuadrado de los puntos que faltan para la calidad máxima. */
export const SM2_FACTOR_BAJA_POR_PUNTO_AL_CUADRADO = 0.02;

/** El intervalo, en días, tras el segundo acierto seguido; el primero es de 1 día. */
export const SM2_SEGUNDO_INTERVALO_DIAS = 6;

/** El inicio de sesión de Claude Code se corta solo a los 5 minutos (MATE-8.3). */
export const MS_PARA_INICIAR_SESION = 5 * SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO;

/** La clave de un solo uso del QR tiene 128 bits (PANT-1, `docs/areas/PANT.md`). */
export const BYTES_DE_LA_CLAVE_DE_EMPAREJAMIENTO = 16;

/** El token de un dispositivo emparejado tiene 256 bits (PANT-1, `docs/areas/PANT.md`). */
export const BYTES_DEL_TOKEN_DE_DISPOSITIVO = 32;

// Plazos y límites de los adaptadores de `src/infraestructura/mate/` (ticket `pant-adaptadores`): decisiones
// técnicas, no pedagógicas.

/** `soffice --version` no tarda: si pasa de aquí, se da por no instalado. */
export const MS_PLAZO_VERSION_LIBREOFFICE = 10 * MS_POR_SEGUNDO;

/** Una conversión a PDF de un PPTX o un DOCX grande puede tardar un par de minutos. */
export const MS_PLAZO_CONVERSION_LIBREOFFICE = 2 * SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO;

/** Plazo de una descarga entera, redirecciones incluidas. */
export const MS_PLAZO_DESCARGA_WEB = 30 * MS_POR_SEGUNDO;

const BYTES_POR_KIBIBYTE = 1024;
const BYTES_POR_MEBIBYTE = BYTES_POR_KIBIBYTE * BYTES_POR_KIBIBYTE;

/** El documento más grande que se descarga: 50 MiB. */
export const BYTES_MAXIMOS_DESCARGA_WEB = 50 * BYTES_POR_MEBIBYTE;

/** Las redirecciones que se siguen antes de rendirse. */
export const REDIRECCIONES_MAXIMAS_WEB = 5;

/** Plazo de una redacción con Claude Code: leer un PDF largo y escribir las piezas lleva minutos. */
export const MS_PLAZO_REDACCION_CLAUDE_CODE = 10 * SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO;

/** `claude auth status --json` solo mira las credenciales guardadas: si tarda más, se da por sin sesión. */
export const MS_PLAZO_ESTADO_CLAUDE_CODE = 30 * MS_POR_SEGUNDO;
