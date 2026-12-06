import { ATENUACION_DEL_MATIZ_OSCURO, CUARTO, MITAD } from '../comun/unidades.ts';
import { aOklab, deOklab } from './color.ts';
import type { Oklab } from './color.ts';
import { coloresDeFabrica, MODOS, NOMBRES_DE_COLOR } from './temas-de-fabrica.ts';
import type { BorradorDeTema, ColoresDelTema, ModoDeColor, NombreDeBloque, NombreDeColor } from './tipos-de-tema.ts';

// El cálculo del resto de los colores de un tema personal (PANT-5), por «traslado de deltas»: cada color parte del mismo color del
// tema base y se le suma, en OKLab, lo que la persona ha cambiado en los colores que lo conducen (el fondo, el acento o un bloque).
// Sin cambios sale el tema base tal cual. Un traslado dice cuánto de la claridad y del matiz de un conductor sigue el color.

/** Lo que elige la persona, con el nombre del color del tema base con que se compara. */
type Conductor = 'papel' | 'boton' | `bloque-${NombreDeBloque}`;

interface Traslado {
  readonly conductor: Conductor;
  readonly claridad: number;
  readonly matiz: number;
}

/** El color sigue entero al conductor, en claridad y en matiz. */
function entero(conductor: Conductor): Traslado {
  return { conductor, claridad: 1, matiz: 1 };
}

/** El color solo sigue el matiz del conductor, con ese peso. */
function soloMatiz(conductor: Conductor, matiz: number): Traslado {
  return { conductor, claridad: 0, matiz };
}

const DEL_PAPEL: readonly Traslado[] = [entero('papel')];
const DEL_BOTON: readonly Traslado[] = [entero('boton')];
const DEL_TEXTO: readonly Traslado[] = [soloMatiz('papel', MITAD)];

/** Qué conductores mueven cada color; vacío, el color es el del tema base (el texto sobre acierto y fallo, el error…). */
const TRASLADOS: Readonly<Record<NombreDeColor, readonly Traslado[]>> = {
  papel: DEL_PAPEL,
  superficie: DEL_PAPEL,
  'linea-suave': DEL_PAPEL,
  pista: DEL_PAPEL,
  tinta: DEL_TEXTO,
  'tinta-suave': DEL_TEXTO,
  linea: DEL_TEXTO,
  'bloque-melocoton': [entero('bloque-melocoton')],
  'bloque-menta': [entero('bloque-menta')],
  'bloque-cielo': [entero('bloque-cielo')],
  'bloque-limon': [entero('bloque-limon')],
  elegida: [soloMatiz('papel', CUARTO), soloMatiz('boton', MITAD)],
  boton: DEL_BOTON,
  'boton-pulsado': DEL_BOTON,
  'pista-borde': DEL_BOTON,
  'pestana-activa': [soloMatiz('boton', MITAD)],
  foco: [{ conductor: 'papel', claridad: MITAD, matiz: CUARTO }, soloMatiz('boton', CUARTO)],
  'elegida-tinta': [],
  'boton-texto': [],
  'pestana-activa-tinta': [],
  acierto: [],
  'acierto-tinta': [],
  fallo: [],
  'fallo-tinta': [],
  error: [],
};

type Cambios = Readonly<Record<Conductor, Oklab>>;

/** Cuánto cambió la persona cada conductor respecto al del tema base (claro), en OKLab. */
function cambiosDe(borrador: BorradorDeTema): Cambios {
  const elegidos: Readonly<Record<Conductor, string>> = {
    papel: borrador.fondo,
    boton: borrador.acento,
    'bloque-melocoton': borrador.bloques.melocoton,
    'bloque-menta': borrador.bloques.menta,
    'bloque-cielo': borrador.bloques.cielo,
    'bloque-limon': borrador.bloques.limon,
  };
  const deFabrica = coloresDeFabrica(borrador.base);
  return Object.fromEntries(
    Object.entries(elegidos).map(([conductor, elegido]) => {
      const nuevo = aOklab(elegido);
      const antes = aOklab(deFabrica[conductor as Conductor].claro);
      return [conductor, { l: nuevo.l - antes.l, a: nuevo.a - antes.a, b: nuevo.b - antes.b }];
    }),
  ) as Cambios;
}

/** Un color del tema: el del tema base en `modo` más los traslados de sus conductores. */
function calcularColor(
  borrador: BorradorDeTema,
  cambios: Cambios,
  [nombre, modo]: [NombreDeColor, ModoDeColor],
): string {
  const partida = aOklab(coloresDeFabrica(borrador.base)[nombre][modo]);
  const claridad = modo === 'claro' ? 1 : 0;
  const matiz = modo === 'claro' ? 1 : ATENUACION_DEL_MATIZ_OSCURO;
  const resultado = TRASLADOS[nombre].reduce<Oklab>(
    (color, traslado) => ({
      l: color.l + cambios[traslado.conductor].l * traslado.claridad * claridad,
      a: color.a + cambios[traslado.conductor].a * traslado.matiz * matiz,
      b: color.b + cambios[traslado.conductor].b * traslado.matiz * matiz,
    }),
    partida,
  );
  return deOklab(resultado);
}

/** Todos los colores del tema personal, en claro y en oscuro, a partir de lo que eligió la persona y de su tema base. */
export function calcularColores(borrador: BorradorDeTema): ColoresDelTema {
  const cambios = cambiosDe(borrador);
  return Object.fromEntries(
    NOMBRES_DE_COLOR.map((nombre) => [
      nombre,
      Object.fromEntries(MODOS.map((modo) => [modo, calcularColor(borrador, cambios, [nombre, modo])])),
    ]),
  ) as ColoresDelTema;
}
