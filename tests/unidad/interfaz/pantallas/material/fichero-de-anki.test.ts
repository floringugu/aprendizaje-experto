import { describe, expect, it } from 'vitest';
import type { TarjetaDeAnki } from '../../../../../src/aplicacion/mate/descarga.ts';
import { ficheroDeAnki } from '../../../../../src/interfaz/pantallas/material/fichero-de-anki.ts';

// El texto del fichero de Anki (MATE-9, @MATE-9.9): una función pura sobre `TarjetasParaAnki`.

const CABECERAS = '#separator:tab\n#html:true\n#tags column:3\n';

/** Una tarjeta sin opciones; cada prueba cambia lo suyo. */
function tarjetaDe(cambios: Partial<TarjetaDeAnki> = {}): TarjetaDeAnki {
  return {
    item: 'I1',
    delante: { enunciado: 'Pregunta' },
    detras: { respuestas: ['Respuesta'], feedback: 'Feedback' },
    etiqueta: 'ficticio::O1',
    ...cambios,
  };
}

/** El fichero de un dominio con estas tarjetas. */
const ficheroDe = (...tarjetas: readonly TarjetaDeAnki[]): string => ficheroDeAnki({ dominio: 'ficticio', tarjetas });

/** Las líneas de tarjetas, sin las cabeceras ni el salto final. */
const lineasDe = (fichero: string): string[] => fichero.slice(CABECERAS.length).split('\n').slice(0, -1);

describe('ficheroDeAnki: las cabeceras y las líneas', () => {
  it('@MATE-9.9 empieza por las tres cabeceras de Anki, en su orden, y acaba en salto de línea', () => {
    const fichero = ficheroDe(tarjetaDe());
    expect(fichero.startsWith(CABECERAS)).toBe(true);
    expect(fichero.endsWith('\n')).toBe(true);
  });

  it('sin tarjetas es solo las cabeceras', () => {
    expect(ficheroDe()).toBe(CABECERAS);
  });

  it('@MATE-9.9 una tarjeta es una línea de tres campos con tabuladores: delante, detrás y etiqueta', () => {
    expect(ficheroDe(tarjetaDe())).toBe(`${CABECERAS}Pregunta\tRespuesta<br><br>Feedback\tficticio::O1\n`);
  });

  it('@MATE-9.9 una línea por tarjeta, en el orden dado', () => {
    const lineas = lineasDe(ficheroDe(tarjetaDe({ item: 'I1' }), tarjetaDe({ delante: { enunciado: 'Otra' } })));
    expect(lineas).toHaveLength(2);
    expect(lineas[0]?.startsWith('Pregunta\t')).toBe(true);
    expect(lineas[1]?.startsWith('Otra\t')).toBe(true);
  });

  it('el fichero no dice nada de la fuente', () => {
    expect(ficheroDe(tarjetaDe())).not.toMatch(/fuente/i);
  });
});

describe('ficheroDeAnki: el anverso y el reverso', () => {
  it('las opciones van en una lista tras el enunciado, sin señalar la correcta', () => {
    const fichero = ficheroDe(tarjetaDe({ delante: { enunciado: 'Elige', opciones: ['uno', 'dos'] } }));
    expect(lineasDe(fichero)[0]?.split('\t')[0]).toBe('Elige<ul><li>uno</li><li>dos</li></ul>');
  });

  it('todas las respuestas aceptadas van cada una en su línea y, debajo, el feedback', () => {
    const fichero = ficheroDe(tarjetaDe({ detras: { respuestas: ['4', '4,0 m'], feedback: 'Suma' } }));
    expect(lineasDe(fichero)[0]?.split('\t')[1]).toBe('4<br>4,0 m<br><br>Suma');
  });
});

describe('ficheroDeAnki: lo que no puede partir una tarjeta', () => {
  it('@MATE-9.9 un tabulador dentro de un texto va como &#9; y no añade campos', () => {
    const fichero = ficheroDe(tarjetaDe({ delante: { enunciado: 'a\tb' } }));
    const linea = lineasDe(fichero)[0] ?? '';
    expect(linea.split('\t')).toHaveLength(3);
    expect(linea.startsWith('a&#9;b\t')).toBe(true);
  });

  it('@MATE-9.9 un salto de línea (también \\r\\n y \\r) va como <br> y no añade líneas', () => {
    const fichero = ficheroDe(
      tarjetaDe({ delante: { enunciado: 'a\nb\r\nc\rd' }, detras: { respuestas: ['x\ny'], feedback: 'f\ng' } }),
    );
    expect(lineasDe(fichero)).toStrictEqual(['a<br>b<br>c<br>d\tx<br>y<br><br>f<br>g\tficticio::O1']);
  });

  it('@MATE-9.9 el HTML del texto va escapado, en el enunciado, las opciones, las respuestas y el feedback', () => {
    const fichero = ficheroDe(
      tarjetaDe({
        delante: { enunciado: 'a & b < c', opciones: ['<i>x</i>'] },
        detras: { respuestas: ['<b>'], feedback: '"q" > \'r\'' },
      }),
    );
    expect(lineasDe(fichero)[0]).toBe(
      'a &amp; b &lt; c<ul><li>&lt;i&gt;x&lt;/i&gt;</li></ul>\t' +
        '&lt;b&gt;<br><br>&quot;q&quot; &gt; &#39;r&#39;\tficticio::O1',
    );
  });

  it('@MATE-9.9 un campo que empieza por # lleva &#35;, para que Anki no lo tome por un comentario', () => {
    const fichero = ficheroDe(
      tarjetaDe({ delante: { enunciado: '#1 pregunta' }, detras: { respuestas: ['#uno'], feedback: 'feed' } }),
    );
    const [delante, detras] = lineasDe(fichero)[0]?.split('\t') ?? [];
    expect(delante).toBe('&#35;1 pregunta');
    expect(detras).toBe('&#35;uno<br><br>feed');
  });

  it('un # que no está al inicio del campo no se cambia', () => {
    const fichero = ficheroDe(tarjetaDe({ delante: { enunciado: 'Pregunta #1' } }));
    expect(lineasDe(fichero)[0]?.startsWith('Pregunta #1\t')).toBe(true);
  });
});
