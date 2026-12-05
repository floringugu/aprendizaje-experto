import { describe, expect, it } from 'vitest';
import type { Ficheros } from '../../../../src/aplicacion/comun/puertos.ts';
import { apuntarDominio, leerDominios } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { bytesDeLaMesa, escribirPar } from '../../../../src/aplicacion/mate/mesa-guardada.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { mesaDe, objetivo } from '../comun/revision-fabricas.ts';

// El índice de dominios (PANT, decisión 7 de `pant-pantallas`): la lista de dominios que Hoy enseña, ya que el
// puerto `Ficheros` no sabe listar carpetas. No lo cubre ningún escenario de la feature.

const RUTA = 'dominios.json';

const bytesDe = (texto: string): Uint8Array => new TextEncoder().encode(texto);
const textoDe = (bytes: Uint8Array | undefined): string => new TextDecoder().decode(bytes);

/** Los ficheros en memoria, y la ruta de cada escritura en el orden en que se hizo. */
function ficherosConRegistro() {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const escrituras: string[] = [];
  const conRegistro: Ficheros = {
    leer: (ruta) => ficheros.leer(ruta),
    escribir: (ruta, bytes) => {
      escrituras.push(ruta);
      ficheros.escribir(ruta, bytes);
    },
  };
  return { ficheros: conRegistro, contenidos, escrituras };
}

describe('leerDominios', () => {
  it('sin fichero no hay ningún dominio', () => {
    const { ficheros } = ficherosConRegistro();
    expect(leerDominios(ficheros)).toStrictEqual([]);
  });

  it('da los dominios del fichero, en su orden', () => {
    const { ficheros, contenidos } = ficherosConRegistro();
    contenidos.set(RUTA, bytesDe('["ficticio", "algebra", "historia"]'));
    expect(leerDominios(ficheros)).toStrictEqual(['ficticio', 'algebra', 'historia']);
  });

  it.each([
    ['no es JSON', 'esto no es JSON'],
    ['está vacío', ''],
    ['es un objeto', '{"ficticio": true}'],
    ['es un texto', '"ficticio"'],
    ['es un número', '3'],
    ['es null', 'null'],
  ])('si el fichero %s, cuenta como vacío', (_caso, contenido) => {
    const { ficheros, contenidos } = ficherosConRegistro();
    contenidos.set(RUTA, bytesDe(contenido));
    expect(leerDominios(ficheros)).toStrictEqual([]);
  });

  it('solo un fichero que no es JSON cuenta como vacío: cualquier otro error se lanza', () => {
    // Un puerto que da algo que no son bytes falla con un `TypeError` al leerlo, no con un `SyntaxError` de JSON.
    const sinBytes: Ficheros = { leer: () => 'no son bytes' as unknown as Uint8Array, escribir: () => undefined };
    expect(() => leerDominios(sinBytes)).toThrow(TypeError);
  });

  it('ignora las entradas que no son un texto y conserva las demás en su orden', () => {
    const { ficheros, contenidos } = ficherosConRegistro();
    contenidos.set(RUTA, bytesDe('["ficticio", 2, null, ["algebra"], {"dominio": "historia"}, true, "fisica"]'));
    expect(leerDominios(ficheros)).toStrictEqual(['ficticio', 'fisica']);
  });
});

describe('apuntarDominio', () => {
  it('apuntar dos dominios los deja en el orden en que entraron', () => {
    const { ficheros } = ficherosConRegistro();
    apuntarDominio(ficheros, 'ficticio');
    apuntarDominio(ficheros, 'algebra');
    expect(leerDominios(ficheros)).toStrictEqual(['ficticio', 'algebra']);
  });

  it('escribe la lista como JSON sangrado con dos espacios, en la raíz de la carpeta de datos', () => {
    const { ficheros, contenidos } = ficherosConRegistro();
    apuntarDominio(ficheros, 'ficticio');
    apuntarDominio(ficheros, 'algebra');
    expect([...contenidos.keys()]).toStrictEqual([RUTA]);
    expect(textoDe(contenidos.get(RUTA))).toBe('[\n  "ficticio",\n  "algebra"\n]');
  });

  it('un dominio que ya está no se vuelve a escribir ni se duplica', () => {
    const { ficheros, escrituras } = ficherosConRegistro();
    apuntarDominio(ficheros, 'ficticio');
    apuntarDominio(ficheros, 'algebra');
    apuntarDominio(ficheros, 'ficticio');
    expect(escrituras).toStrictEqual([RUTA, RUTA]);
    expect(leerDominios(ficheros)).toStrictEqual(['ficticio', 'algebra']);
  });

  it('un índice estropeado se rehace con el dominio nuevo', () => {
    const { ficheros, contenidos } = ficherosConRegistro();
    contenidos.set(RUTA, bytesDe('esto no es JSON'));
    apuntarDominio(ficheros, 'ficticio');
    expect(leerDominios(ficheros)).toStrictEqual(['ficticio']);
  });
});

describe('escribirPar apunta el dominio en el índice', () => {
  const par = bytesDeLaMesa(mesaDe({}, { objetivos: [objetivo('O1')] }));

  it('el índice se escribe el último, para que nunca apunte a un dominio sin contenido aprobado', () => {
    const { ficheros, escrituras } = ficherosConRegistro();
    escribirPar(ficheros, 'ficticio', par);
    expect(escrituras).toStrictEqual(['contenido/borradores/ficticio.json', 'contenido/ficticio.json', RUTA]);
    expect(leerDominios(ficheros)).toStrictEqual(['ficticio']);
  });

  it('escribir otra vez el mismo dominio no lo duplica ni reescribe el índice', () => {
    const { ficheros, escrituras } = ficherosConRegistro();
    escribirPar(ficheros, 'ficticio', par);
    escribirPar(ficheros, 'algebra', par);
    escribirPar(ficheros, 'ficticio', par);
    expect(leerDominios(ficheros)).toStrictEqual(['ficticio', 'algebra']);
    expect(escrituras.filter((ruta) => ruta === RUTA)).toHaveLength(2);
  });
});
