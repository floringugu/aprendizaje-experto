// Constantes técnicas: unidades que no son decisiones pedagógicas y por eso no van en
// config/parametros/. Es el único fichero de src/ donde se permiten números sueltos.

export const MS_POR_SEGUNDO = 1000;
export const SEGUNDOS_POR_MINUTO = 60;
const MINUTOS_POR_HORA = 60;
const HORAS_POR_DIA = 24;
const DIAS_POR_SEMANA = 7;

export const MS_POR_MINUTO = SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO;

export const MS_POR_DIA = HORAS_POR_DIA * MINUTOS_POR_HORA * SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO;

export const MS_POR_SEMANA = DIAS_POR_SEMANA * MS_POR_DIA;

const BYTES_POR_KIB = 1024;

/** Un mebibyte: lo que cabe en un documento de la nube (Firestore) y el tope de una descarga se miden con él. */
export const BYTES_POR_MIB = BYTES_POR_KIB * BYTES_POR_KIB;

/** Para redondear a dos decimales y quitar el ruido de la coma flotante (el factor de SM-2, 2,5 − 0,8…). */
export const CENTESIMAS_POR_UNIDAD = 100;

/**
 * Los iconos sugeridos de un objetivo, además del elegido: la rejilla de la pantalla enseña 12 iconos, el elegido y 11
 * sugeridos (decisión de `specs-icono-objetivo`, MATE-10.15 y 10.16). Es un número de diseño de la pantalla, no un
 * umbral que se ajuste con datos: por eso es una constante y no un parámetro de config/parametros/.
 */
export const ICONOS_SUGERIDOS_POR_OBJETIVO = 11;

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

/** El documento más grande que se descarga: 50 MiB. */
export const BYTES_MAXIMOS_DESCARGA_WEB = 50 * BYTES_POR_MIB;

/** Las redirecciones que se siguen antes de rendirse. */
export const REDIRECCIONES_MAXIMAS_WEB = 5;

/** Plazo de una redacción con Claude Code: leer un PDF largo y escribir las piezas lleva minutos. */
export const MS_PLAZO_REDACCION_CLAUDE_CODE = 10 * SEGUNDOS_POR_MINUTO * MS_POR_SEGUNDO;

/** `claude auth status --json` solo mira las credenciales guardadas: si tarda más, se da por sin sesión. */
export const MS_PLAZO_ESTADO_CLAUDE_CODE = 30 * MS_POR_SEGUNDO;

// Color de los temas (ticket `pant-temas`, PANT-5 a PANT-8): las definiciones de WCAG 2.2, de las matrices de Machado, Oliveira y
// Fernandes (2009) para el daltonismo y de OKLab (Ottosson). Son fórmulas publicadas, no decisiones pedagógicas. Su uso está en
// `src/dominio/pant/color.ts`; los pesos con que se calculan los colores de un tema personal, en `calculo-de-tema.ts`.

/** Tres números seguidos: los canales de un color o una fila de una matriz. */
export type Terna = readonly [number, number, number];

/** Una matriz de 3×3 por filas: cada fila saca un canal del resultado. */
export type Matriz = readonly [Terna, Terna, Terna];

/** Los valores que tiene un canal de 8 bits: de 0 a 255. */
const VALORES_DE_CANAL = 256;
export const CANAL_MAXIMO = VALORES_DE_CANAL - 1;

/** La base de los números de un color `#rrggbb`, y las cifras de cada canal. */
export const BASE_HEXADECIMAL = 16;
export const CIFRAS_POR_CANAL = 2;

/** De sRGB a luz lineal (WCAG 2.2): el umbral del tramo recto y los números de la curva. */
export const UMBRAL_SRGB = 0.040_45;
export const PENDIENTE_SRGB = 12.92;
export const DESPLAZAMIENTO_SRGB = 0.055;
export const ESCALA_SRGB = 1.055;
export const EXPONENTE_SRGB = 2.4;
export const UMBRAL_LINEAL = 0.003_130_8;

/** Cuánto pesa cada canal en la luminancia relativa de WCAG 2.2, y la holgura que se suma a las dos luminancias. */
export const PESOS_DE_LUMINANCIA: Terna = [0.2126, 0.7152, 0.0722];
export const HOLGURA_DE_CONTRASTE = 0.05;

/** Cómo ve un color quien tiene daltonismo (Machado y otros, 2009, gravedad 1): luz lineal en, luz lineal fuera. */
export const MATRIZ_DE_DEUTERANOPIA: Matriz = [
  [0.367_322, 0.860_646, -0.227_968],
  [0.280_085, 0.672_501, 0.047_413],
  [-0.011_82, 0.042_94, 0.968_881],
];
export const MATRIZ_DE_PROTANOPIA: Matriz = [
  [0.152_286, 1.052_583, -0.204_868],
  [0.114_503, 0.786_281, 0.099_216],
  [-0.003_882, -0.048_116, 1.051_998],
];

/** OKLab: de luz lineal a las respuestas de los conos (LMS), y de la raíz cúbica de los LMS a OKLab. */
export const LINEAL_A_LMS: Matriz = [
  [0.412_221_470_8, 0.536_332_536_3, 0.051_445_992_9],
  [0.211_903_498_2, 0.680_699_545_1, 0.107_396_956_6],
  [0.088_302_461_9, 0.281_718_837_6, 0.629_978_700_5],
];
export const RAIZ_DE_LMS_A_OKLAB: Matriz = [
  [0.210_454_255_3, 0.793_617_785, -0.004_072_046_8],
  [1.977_998_495_1, -2.428_592_205, 0.450_593_709_9],
  [0.025_904_037_1, 0.782_771_766_2, -0.808_675_766],
];

/** OKLab: de OKLab a la raíz cúbica de los LMS, y de los LMS a luz lineal. */
export const OKLAB_A_RAIZ_DE_LMS: Matriz = [
  [1, 0.396_337_777_4, 0.215_803_757_3],
  [1, -0.105_561_345_8, -0.063_854_172_8],
  [1, -0.089_484_177_5, -1.291_485_548],
];
export const LMS_A_LINEAL: Matriz = [
  [4.076_741_662_1, -3.307_711_591_3, 0.230_969_929_2],
  [-1.268_438_004_6, 2.609_757_401_1, -0.341_319_396_5],
  [-0.004_196_086_3, -0.703_418_614_7, 1.707_614_701],
];

/** Lo que se tolera fuera de `[0, 1]` por redondeo antes de dar un color por fuera de sRGB, y los pasos de la bisección. */
export const TOLERANCIA_DE_GAMA = 1e-9;
export const PASOS_DE_BISECCION = 24;

/** La mitad, para partir un intervalo. */
export const MITAD = 0.5;

/** Un cuarto, el peso más pequeño con que un color de un tema personal sigue a lo que elige la persona. */
export const CUARTO = 0.25;

/** El matiz de un color de un tema personal pesa menos en el modo oscuro: lo que elige la persona es el del claro. */
export const ATENUACION_DEL_MATIZ_OSCURO = 0.8;

/** Cuántos avisos de un fichero de tema que no se lee se cuentan con su frase al importarlo: con más, un párrafo se haría ilegible (17 avisos medían 1.400 px). */
export const AVISOS_DE_IMPORTACION_QUE_SE_ENSENAN = 3;

/** Los números de la huella del material, cyrb53 (de dominio público): las semillas, los multiplicadores y los desplazamientos de su mezcla. */
export const SEMILLA_UNO = 3735928559;
export const SEMILLA_DOS = 1103547991;
export const MULTIPLICADOR_UNO = 2654435761;
export const MULTIPLICADOR_DOS = 1597334677;
export const MULTIPLICADOR_DE_MEZCLA = 2246822507;
export const MULTIPLICADOR_CRUZADO = 3266489909;
export const DESPLAZAMIENTO_LARGO = 16;
export const DESPLAZAMIENTO_CORTO = 13;
/** Los 21 bits de `h2` que, con los 32 de `h1`, hacen un entero de 53 bits; y 2^32, para colocar `h2` encima de `h1`. */
export const MASCARA_DE_21_BITS = 2097151;
export const PALABRA_DE_32_BITS = 4294967296;
