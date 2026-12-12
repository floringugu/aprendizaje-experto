import { CENTESIMAS_POR_UNIDAD } from '../comun/unidades.ts';
import { type IntentoDeCalibracion, type IntentoQueCuenta, ultimoIntentoDeCadaItem } from './intentos.ts';

/** Los dos grupos de ítems de un objetivo con silueta propia: practicados y reservados (CALI-4.4). */
type GrupoDeSilueta = 'practicados' | 'reservados';

/** El hueco entre el relleno y el contorno, el ajuste justo o el relleno que sobresale (CALI-4.2). */
type FormaDeLaSilueta = 'contorno_sobresale' | 'ajustada' | 'relleno_sobresale';

/** Lo que se dibuja cuando hay ítems suficientes; todos los números salen enteros (CALI-4.3). */
interface DibujoDeSilueta {
  /** Confianza media del último intento de cada ítem, de 0 a 100. */
  readonly contorno: number;
  /** Acierto sin ayuda del último intento de cada ítem, de 0 a 100. */
  readonly relleno: number;
  /** «6 de 10». */
  readonly frecuencia: string;
  readonly forma: FormaDeLaSilueta;
  /** «La confianza supera al acierto en 30 puntos», «El acierto supera a la confianza en 30 puntos» o «Confianza y acierto coinciden». */
  readonly frase: string;
}

/** La silueta de un grupo de ítems de un objetivo. Con menos ítems que el mínimo no hay `dibujo`. */
export interface SiluetaDeCalibracion {
  readonly objetivo: string;
  readonly grupo: GrupoDeSilueta;
  readonly dibujo?: DibujoDeSilueta;
  /** «Sumas, ítems practicados» o «Sumas, casos nuevos» (los reservados): el nombre del objetivo y el grupo (CALI-6.4, D-PANT-47). */
  readonly titulo: string;
  /** Con dibujo, su frase; sin él, «Aún no hay datos suficientes: 4 de 5 ítems» y nada más (CALI-4.5). */
  readonly texto: string;
}

/**
 * Las siluetas de la pantalla 1 (CALI-4): una por objetivo y grupo con algún ítem respondido, objetivos en el
 * orden en que aparecen en `intentos`, practicados antes que reservados. Se calculan sobre el último intento de
 * cada ítem (`ultimoIntentoDeCadaItem`): contorno = su confianza media, relleno = el porcentaje con
 * `correcta && sinAyuda`, ambos enteros (`Math.round`); la frase usa los enteros mostrados. Un grupo con menos
 * de `minimoItems` ítems solo lleva el aviso de datos insuficientes (CALI-4.5, CALI-4.6). El título empieza por
 * `nombreDe(objetivo)`, el nombre con que se enseña el objetivo, no por su id (CALI-6.4).
 */
export function siluetasDeCalibracion(
  intentos: readonly IntentoDeCalibracion[],
  minimoItems: number,
  nombreDe: (objetivo: string) => string,
): SiluetaDeCalibracion[] {
  const ultimos = ultimoIntentoDeCadaItem(intentos);
  // El orden de los objetivos es el de `intentos`, no el de `ultimos`: un objetivo cuyo primer intento fue de
  // exploración sigue saliendo donde apareció.
  const objetivos = [...new Set(intentos.map((intento) => intento.objetivo))];
  const grupos: GrupoDeSilueta[] = ['practicados', 'reservados'];
  return objetivos.flatMap((objetivo) =>
    grupos.flatMap((grupo) => {
      const items = ultimos.filter(
        (intento) => intento.objetivo === objetivo && intento.reservado === (grupo === 'reservados'),
      );
      // Un grupo sin ningún ítem respondido no sale (CALI-4.1: «ninguna silueta de O3»).
      if (items.length === 0) return [];
      const titulo = `${nombreDe(objetivo)}, ${NOMBRES_DE_GRUPO[grupo]}`;
      return [siluetaDelGrupo({ objetivo, grupo, titulo }, items, minimoItems)];
    }),
  );
}

/** Así llama la pantalla a cada grupo (CALI-6.4): los reservados son «casos nuevos». */
const NOMBRES_DE_GRUPO: Readonly<Record<GrupoDeSilueta, string>> = {
  practicados: 'ítems practicados',
  reservados: 'casos nuevos',
};

/** Lo que identifica a una silueta: de qué objetivo y grupo es y cómo se titula. */
type CabeceraDeSilueta = Pick<SiluetaDeCalibracion, 'objetivo' | 'grupo' | 'titulo'>;

/** La silueta de un grupo con algún ítem: con el dibujo si llega al mínimo, y si no, solo el aviso (CALI-4.5). */
function siluetaDelGrupo(
  cabecera: CabeceraDeSilueta,
  items: readonly IntentoQueCuenta[],
  minimoItems: number,
): SiluetaDeCalibracion {
  if (items.length < minimoItems) {
    const aviso = `Aún no hay datos suficientes: ${String(items.length)} de ${String(minimoItems)} ítems`;
    return { ...cabecera, texto: aviso };
  }
  const dibujo = dibujar(items);
  return { ...cabecera, dibujo, texto: dibujo.frase };
}

/** El contorno, el relleno y la frase de un grupo con ítems suficientes (CALI-4.1 a CALI-4.3). */
function dibujar(items: readonly IntentoQueCuenta[]): DibujoDeSilueta {
  const confianzaMedia = items.reduce((suma, intento) => suma + intento.confianza, 0) / items.length;
  // El relleno es el acierto sin ayuda: acertar con ayuda no lo rellena (definición de MAST).
  const sinAyuda = items.filter((intento) => intento.correcta && intento.sinAyuda).length;
  const contorno = Math.round(confianzaMedia);
  const relleno = Math.round((sinAyuda * CENTESIMAS_POR_UNIDAD) / items.length);
  // La diferencia se calcula con los enteros mostrados, no con los medios sin redondear (CALI-4.3).
  const diferencia = contorno - relleno;
  return {
    contorno,
    relleno,
    frecuencia: `${String(sinAyuda)} de ${String(items.length)}`,
    forma: formaDeLaSilueta(diferencia),
    frase: fraseDeLaSilueta(diferencia),
  };
}

function formaDeLaSilueta(diferencia: number): FormaDeLaSilueta {
  if (diferencia > 0) return 'contorno_sobresale';
  return diferencia < 0 ? 'relleno_sobresale' : 'ajustada';
}

function fraseDeLaSilueta(diferencia: number): string {
  if (diferencia > 0) return `La confianza supera al acierto en ${String(diferencia)} puntos`;
  if (diferencia < 0) return `El acierto supera a la confianza en ${String(-diferencia)} puntos`;
  return 'Confianza y acierto coinciden';
}
