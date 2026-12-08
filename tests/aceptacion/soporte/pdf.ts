// PDF mínimo de verdad, sin dependencias: lo lee cualquier herramienta que saque el texto de un PDF
// (la aplicación usa pdftotext, plan §0). Cada línea del texto es una línea
// del PDF, así que los escenarios deciden dónde se parte una frase (MATE-3.3, MATE-3.4).

/** La ligatura «ﬁ» (U+FB01), que el PDF de prueba escribe con el código 0xAE de su fuente, como hacen los PDF de LaTeX (MATE-2.23). */
const LIGADURA_FI = 'ﬁ';
const CODIGO_DE_LA_LIGADURA = 0xae;

/** Un carácter que el PDF de prueba no sabe escribir: de control o fuera de Latin-1, salvo la ligadura «ﬁ». */
const NO_ESCRIBIBLE = /[^ -ÿﬁ]/u;

/** Escribe la línea como texto de PDF: entre paréntesis, con `\`, `(` y `)` escapados, y la ligadura con su código. */
function textoPdf(linea: string): string {
  const escapada = linea.replace(/[\\()]/g, (caracter) => `\\${caracter}`);
  return `(${escapada.replaceAll(LIGADURA_FI, `\\${CODIGO_DE_LA_LIGADURA.toString(8)}`)})`;
}

/** Lo que dice la fuente de a qué carácter corresponde cada código, para que el texto que se saque de la página lleve «ﬁ». */
const LIGADURA_PARA_EL_TEXTO = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /Ligadura def /CMapType 2 def 1 begincodespacerange <00> <FF> endcodespacerange 1 beginbfchar <${CODIGO_DE_LA_LIGADURA.toString(16)}> <FB01> endbfchar endcmap CMapName currentdict /CMap defineresource pop end end`;

/** Las instrucciones que dibujan las líneas de una página, una debajo de otra. */
function flujoDePagina(lineas: readonly string[]): string {
  const dibujadas = lineas.map((linea) => `${textoPdf(linea)} Tj T*`).join('\n');
  return `BT\n/F1 12 Tf\n14 TL\n72 720 Td\n${dibujadas}\nET`;
}

/** Los objetos del PDF: catálogo, árbol de páginas, fuente y, por cada página, la página y su texto. */
function objetosDelPdf(paginas: readonly (readonly string[])[]): string[] {
  // El objeto n es el que ocupa la posición n − 1; la página i es el 4 + 2i y su texto, el 5 + 2i.
  const referencias = paginas.map((_, posicion) => `${String(4 + 2 * posicion)} 0 R`).join(' ');
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${referencias}] /Count ${String(paginas.length)} >>`,
    // WinAnsi: las vocales con tilde y la eñe ocupan un byte, el mismo que en Latin-1. El código de la ligadura lleva su glifo.
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [${String(CODIGO_DE_LA_LIGADURA)} /fi] >> /ToUnicode ${String(4 + 2 * paginas.length)} 0 R >>`,
  ];
  paginas.forEach((lineas, posicion) => {
    const flujo = flujoDePagina(lineas);
    objetos.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${String(5 + 2 * posicion)} 0 R >>`,
      `<< /Length ${String(flujo.length)} >>\nstream\n${flujo}\nendstream`,
    );
  });
  // La correspondencia de la fuente va la última, tras las páginas y sus textos.
  objetos.push(`<< /Length ${String(LIGADURA_PARA_EL_TEXTO.length)} >>\nstream\n${LIGADURA_PARA_EL_TEXTO}\nendstream`);
  return objetos;
}

/** Un PDF con una página por cada lista de líneas, en ese orden. */
export function pdfDePrueba(paginas: readonly (readonly string[])[]): Uint8Array {
  if (paginas.flat().some((linea) => NO_ESCRIBIBLE.test(linea))) {
    throw new Error('El PDF de prueba solo admite caracteres de Latin-1 y la ligadura «ﬁ»');
  }
  // En Latin-1 cada carácter es un byte, así que la longitud de la cadena es la posición en el fichero.
  let pdf = '%PDF-1.4\n';
  const posiciones: number[] = [];
  objetosDelPdf(paginas).forEach((objeto, posicion) => {
    posiciones.push(pdf.length);
    pdf += `${String(posicion + 1)} 0 obj\n${objeto}\nendobj\n`;
  });
  const inicioDeLaTabla = pdf.length;
  const filas = posiciones.map((inicio) => `${String(inicio).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `xref\n0 ${String(posiciones.length + 1)}\n0000000000 65535 f \n${filas}`;
  pdf += `trailer\n<< /Size ${String(posiciones.length + 1)} /Root 1 0 R >>\nstartxref\n${String(inicioDeLaTabla)}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf, 'latin1'));
}

/**
 * Las páginas de un documento de `total` páginas (desde la 1) donde las de `sinTexto` dicen solo
 * `lineasSinTexto`: por defecto nada, como una página escaneada, que no tiene capa de texto (MATE-1.6). Las
 * demás dicen «Página n.» y una línea de texto.
 */
export function paginasConHuecos(
  total: number,
  sinTexto: readonly number[],
  lineasSinTexto: readonly string[] = [],
): string[][] {
  return Array.from({ length: total }, (_, posicion) => {
    const numero = posicion + 1;
    return sinTexto.includes(numero)
      ? [...lineasSinTexto]
      : [`Página ${String(numero)}.`, `Texto de la página ${String(numero)}.`];
  });
}
