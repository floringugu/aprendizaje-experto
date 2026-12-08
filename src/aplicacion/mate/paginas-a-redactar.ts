import type { Dependencias } from '../comun/dependencias.ts';
import { dominioValido } from '../comun/dominio-valido.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { LecturaParaRedactar } from '../comun/puertos.ts';
import { aceptar, type Resultado } from '../comun/resultado.ts';
import { documentoParaRedactar, documentosDeLaLista } from './material-guardado.ts';
import { cortarPdf } from './paginas-pdf.ts';
import {
  maximoDePaginas,
  redactadoEnTexto,
  textoDeLasPaginas,
  trozoARedactar,
  trozoPropuesto,
  type TrozoDePaginas,
} from './trozos-de-paginas.ts';

// Las páginas de un documento que se redactan (MATE-2.19 a 2.36): lo que lee la IA de un trozo y lo que Material dice de
// cada documento. El trozo, el máximo y lo redactado son de `trozos-de-paginas.ts`; el corte, de `paginas-pdf.ts`.

type ExternosDePaginas = Pick<Dependencias, 'ficheros' | 'leerParametros'>;

/** Qué documento del dominio se redacta y, de un PDF, qué páginas: sin `desde` y `hasta`, entero si cabe en el máximo. */
export interface DocumentoYTrozo {
  readonly dominio: string;
  readonly documento: string;
  readonly desde?: number;
  readonly hasta?: number;
}

/** Lo que lee la IA de un documento, y el trozo que se apuntará como redactado si es un PDF (una página web no lo lleva). */
export interface LecturaDeUnTrozo {
  readonly lectura: LecturaParaRedactar;
  readonly trozo?: TrozoDePaginas;
}

/**
 * Lo que la IA lee del documento (MATE-2.19 a 2.22, 2.34). `documentoParaRedactar` da el PDF y el texto de cada página;
 * rechaza con `documento_no_encontrado`. Luego:
 * - **Página web** (sin PDF): su texto, las páginas unidas con `\n`, y nada más: ni trozo ni PDF (@MATE-2.15). `desde` y
 *   `hasta`, si vienen, no cuentan.
 * - **PDF.** `trozoARedactar` con el total de páginas del texto y `maximoDePaginas(leerParametros())`, que rechaza el
 *   trozo con su `motivo` y `campo`; `cortarPdf` saca las páginas del trozo (rechaza con `falta_poppler` o
 *   `pdf_ilegible`); `texto` es `textoDeLasPaginas` de ese trozo y `paginas` el trozo. Acepta con `trozo`.
 * Un rechazo en cualquier paso no llega a la IA.
 */
export async function lecturaParaRedactar(
  externos: ExternosDePaginas,
  peticion: DocumentoYTrozo,
): Promise<Resultado<LecturaDeUnTrozo>> {
  const guardado = documentoParaRedactar(externos.ficheros, peticion.dominio, peticion.documento);
  if (!guardado.ok) {
    return guardado;
  }
  const { pdf, paginas } = guardado.valor;
  if (pdf === undefined) {
    return aceptar({ lectura: { texto: paginas.join('\n') } });
  }
  const trozo = trozoARedactar(peticion, paginas.length, maximoDePaginas(externos.leerParametros()));
  if (!trozo.ok) {
    return trozo;
  }
  const corte = await cortarPdf(pdf, paginas.length, trozo.valor);
  if (!corte.ok) {
    return corte;
  }
  return aceptar({
    lectura: { pdf: corte.valor, texto: textoDeLasPaginas(paginas, trozo.valor), paginas: trozo.valor },
    trozo: trozo.valor,
  });
}

/**
 * Un documento de Material (MATE-2.25 a 2.32): su nombre y, de un PDF de más páginas que el máximo, lo que enseña con
 * sus campos «Desde» y «Hasta».
 */
export interface DocumentoDeMaterial {
  readonly documento: string;
  /** Cuántas páginas tiene. Solo en un PDF de más páginas que el máximo. */
  readonly paginas?: number;
  /** Lo redactado, como «1–20, 41–50». Solo en un PDF de más páginas que el máximo con algo redactado. */
  readonly redactado?: string;
  /** Lo que llevan los campos «Desde» y «Hasta». Solo en un PDF de más páginas que el máximo. */
  readonly propuesto?: TrozoDePaginas;
}

/**
 * Los documentos del dominio para la pantalla Material, uno por fila y en el orden de `listarMaterial`. Rechaza con
 * `campo` `dominio` si no pasa `dominioValido`. De cada documento da `documento` y, solo si es un PDF con más páginas que
 * `maximoDePaginas(leerParametros())`, `paginas`, `redactado` (`redactadoEnTexto`, solo si hay algo) y `propuesto`
 * (`trozoPropuesto` de lo redactado). Un PDF de ese máximo o menos y una página web van solo con su nombre.
 */
export function documentosDeMaterial(
  externos: ExternosDePaginas,
  peticion: PeticionDominio,
): Resultado<readonly DocumentoDeMaterial[]> {
  const dominio = dominioValido(peticion.dominio);
  if (!dominio.ok) {
    return dominio;
  }
  const maximo = maximoDePaginas(externos.leerParametros());
  return aceptar(
    documentosDeLaLista(externos.ficheros, peticion.dominio).map(({ documento, paginas, redactado }) => {
      if (paginas === undefined || paginas <= maximo) {
        return { documento };
      }
      return {
        documento,
        paginas,
        ...(redactado.length === 0 ? {} : { redactado: redactadoEnTexto(redactado) }),
        propuesto: trozoPropuesto(redactado, paginas, maximo),
      };
    }),
  );
}
