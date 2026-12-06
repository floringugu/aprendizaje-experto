import { describe, expect, it } from 'vitest';
import { codificarFicheroDeTema, decodificarFicheroDeTema } from '../../../../src/aplicacion/pant/fichero-de-tema.ts';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';

// El fichero de un tema (@PANT-7.1, @PANT-7.4, @PANT-7.9, @PANT-7.10): lo que se exporta y lo que se acepta al importar.

const BORRADOR = borradorDeFabrica('Mar');
const TAMANO_MAXIMO = 4096;
const CODIFICADOR = new TextEncoder();

/** El objeto de un fichero válido, para estropearlo campo a campo. */
const FICHERO_VALIDO: Record<string, unknown> = {
  nombre: 'Bosque',
  base: BORRADOR.base,
  fondo: BORRADOR.fondo,
  acento: BORRADOR.acento,
  bloques: { ...BORRADOR.bloques },
};

/** El fichero válido sin una de sus claves. */
const sinLaClave = (clave: string): Record<string, unknown> =>
  Object.fromEntries(Object.entries(FICHERO_VALIDO).filter(([propia]) => propia !== clave));

const bytesDe = (contenido: unknown): Uint8Array => CODIFICADOR.encode(JSON.stringify(contenido));

/** El rechazo de un fichero con ese contenido: su causa y su motivo, o `undefined` si se lee. */
function rechazoDe(contenido: unknown, tamanoMaximo = TAMANO_MAXIMO) {
  const lectura = decodificarFicheroDeTema(bytesDe(contenido), tamanoMaximo);
  return lectura.ok ? undefined : { causa: lectura.causa, motivo: lectura.motivo };
}

describe('codificarFicheroDeTema (@PANT-7.1)', () => {
  it('es el JSON del nombre, la base, el fondo, el acento y los bloques, con sangría de dos espacios y un salto de línea', () => {
    const texto = new TextDecoder().decode(codificarFicheroDeTema('Bosque', BORRADOR));
    expect(texto).toBe(`${JSON.stringify(FICHERO_VALIDO, null, 2)}\n`);
    expect(texto.endsWith('}\n')).toBe(true);
  });

  it('las claves salen en el orden del fichero y los bloques en el de los cuatro bloques', () => {
    const fichero = JSON.parse(new TextDecoder().decode(codificarFicheroDeTema('Bosque', BORRADOR))) as {
      bloques: object;
    };
    expect(Object.keys(fichero)).toStrictEqual(['nombre', 'base', 'fondo', 'acento', 'bloques']);
    expect(Object.keys(fichero.bloques)).toStrictEqual(['melocoton', 'menta', 'cielo', 'limon']);
  });

  it('solo lleva esos campos, aunque el borrador traiga otros', () => {
    const conDeMas = { ...BORRADOR, css: 'x' } as typeof BORRADOR;
    const fichero = JSON.parse(new TextDecoder().decode(codificarFicheroDeTema('Bosque', conDeMas))) as object;
    expect(Object.keys(fichero)).toHaveLength(5);
  });

  it('el nombre va como texto, también con tildes, comillas y marcas de HTML', () => {
    const nombre = 'Selva «ñandú» <b>&</b>';
    const bytes = codificarFicheroDeTema(nombre, BORRADOR);
    expect(decodificarFicheroDeTema(bytes, TAMANO_MAXIMO)).toStrictEqual({ ok: true, nombre, borrador: BORRADOR });
  });
});

describe('decodificarFicheroDeTema', () => {
  it('lo que codifica se lee igual: el nombre y el borrador (@PANT-7.3)', () => {
    const bytes = codificarFicheroDeTema('Bosque', BORRADOR);
    expect(decodificarFicheroDeTema(bytes, TAMANO_MAXIMO)).toStrictEqual({
      ok: true,
      nombre: 'Bosque',
      borrador: BORRADOR,
    });
  });

  it('el nombre sale tal cual, sin recortarlo', () => {
    const lectura = decodificarFicheroDeTema(bytesDe({ ...FICHERO_VALIDO, nombre: '  Bosque ' }), TAMANO_MAXIMO);
    expect(lectura).toMatchObject({ ok: true, nombre: '  Bosque ' });
  });

  it('un fichero de 4096 bytes se lee y uno de 4097 se rechaza por grande (@PANT-7.9, @PANT-7.10)', () => {
    const base = JSON.stringify(FICHERO_VALIDO);
    const justo = CODIFICADOR.encode(base + ' '.repeat(TAMANO_MAXIMO - base.length));
    expect(justo.length).toBe(TAMANO_MAXIMO);
    expect(decodificarFicheroDeTema(justo, TAMANO_MAXIMO).ok).toBe(true);
    const grande = CODIFICADOR.encode(base + ' '.repeat(TAMANO_MAXIMO + 1 - base.length));
    expect(decodificarFicheroDeTema(grande, TAMANO_MAXIMO)).toStrictEqual({
      ok: false,
      causa: 'fichero_demasiado_grande',
      motivo: 'El fichero pesa 4097 bytes y el máximo es 4096.',
    });
  });

  it('el tamaño se mide en bytes, no en letras, y manda el tope que se pasa', () => {
    const conTildes = bytesDe({ ...FICHERO_VALIDO, nombre: 'ñ'.repeat(10) });
    const letras = JSON.stringify({ ...FICHERO_VALIDO, nombre: 'ñ'.repeat(10) }).length;
    expect(conTildes.length).toBe(letras + 10);
    expect(decodificarFicheroDeTema(conTildes, letras)).toMatchObject({ causa: 'fichero_demasiado_grande' });
    expect(decodificarFicheroDeTema(conTildes, conTildes.length).ok).toBe(true);
  });

  it('el tamaño se mira antes que el contenido', () => {
    expect(decodificarFicheroDeTema(CODIFICADOR.encode('no es JSON'), 3)).toMatchObject({
      causa: 'fichero_demasiado_grande',
    });
  });

  it('lo que no es UTF-8, ni JSON, ni un objeto se rechaza como no válido (@PANT-7.4)', () => {
    const noUtf8 = new Uint8Array([0xff, 0xfe, 0x7b]);
    expect(decodificarFicheroDeTema(noUtf8, TAMANO_MAXIMO)).toStrictEqual({
      ok: false,
      causa: 'fichero_no_valido',
      motivo: 'El fichero no es un texto UTF-8.',
    });
    expect(decodificarFicheroDeTema(CODIFICADOR.encode('Esto no es un tema.'), TAMANO_MAXIMO)).toStrictEqual({
      ok: false,
      causa: 'fichero_no_valido',
      motivo: 'El fichero no es un JSON.',
    });
    for (const contenido of [null, 7, 'tema', [FICHERO_VALIDO]]) {
      expect(rechazoDe(contenido)).toStrictEqual({
        causa: 'fichero_no_valido',
        motivo: 'El fichero tiene que ser un objeto JSON con el tema.',
      });
    }
  });

  it('una clave de más (CSS, código, un color del acierto) o de menos se rechaza y dice cuál (@PANT-7.4)', () => {
    expect(rechazoDe({ ...FICHERO_VALIDO, css: ':root { }' })).toStrictEqual({
      causa: 'fichero_no_valido',
      motivo: 'Las claves del fichero no son las que tocan: sobran css.',
    });
    expect(rechazoDe({ ...FICHERO_VALIDO, acierto: '#2e7d32' })?.motivo).toContain('sobran acierto');
    const sinFondo = sinLaClave('fondo');
    expect(rechazoDe(sinFondo)?.motivo).toContain('faltan fondo');
    const sinNombre = sinLaClave('nombre');
    expect(rechazoDe(sinNombre)?.motivo).toContain('faltan nombre');
  });

  it('un nombre que no es texto se rechaza (@PANT-7.4)', () => {
    for (const nombre of [42, null, ['Bosque'], { texto: 'Bosque' }]) {
      expect(rechazoDe({ ...FICHERO_VALIDO, nombre })).toStrictEqual({
        causa: 'fichero_no_valido',
        motivo: 'El nombre del tema tiene que ser un texto.',
      });
    }
  });

  it('una base que no existe o un color que no es #rrggbb se rechazan con el motivo de cada uno (@PANT-7.4)', () => {
    expect(rechazoDe({ ...FICHERO_VALIDO, base: 'Cielo' })).toMatchObject({
      causa: 'fichero_no_valido',
      motivo: expect.stringContaining('La base') as string,
    });
    expect(rechazoDe({ ...FICHERO_VALIDO, acento: 'rojo' })).toStrictEqual({
      causa: 'fichero_no_valido',
      motivo: 'El acento tiene que ser un color #rrggbb.',
    });
    expect(rechazoDe({ ...FICHERO_VALIDO, bloques: { ...BORRADOR.bloques, cielo: '#12' } })?.motivo).toContain('cielo');
  });

  it('unos bloques con otro bloque de más se rechazan (@PANT-7.4)', () => {
    expect(rechazoDe({ ...FICHERO_VALIDO, bloques: { ...BORRADOR.bloques, rosa: '#ffffff' } })).toStrictEqual({
      causa: 'fichero_no_valido',
      motivo: 'Las claves de los bloques no son las que tocan: sobran rosa.',
    });
  });

  it('no mira el contraste: un tema que no se lee bien se decodifica, y la comprobación es de otro paso (@PANT-7.5)', () => {
    const negro = { ...FICHERO_VALIDO, bloques: { ...BORRADOR.bloques, melocoton: '#000000' } };
    expect(rechazoDe(negro)).toBeUndefined();
  });
});
