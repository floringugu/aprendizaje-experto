import { describe, expect, it } from 'vitest';
import { codificarFicheroDeTema } from '../../../../src/aplicacion/pant/fichero-de-tema.ts';
import { borradorQueNoSeLee, borradorValido, escenaDeTemas } from './escena-de-temas.ts';

// Leer el fichero de un tema, sin guardar nada (@PANT-7.2 a @PANT-7.10).

const BORRADOR = borradorValido();
const BYTES_VALIDOS = codificarFicheroDeTema('Bosque', BORRADOR);

describe('leerFicheroDeTema', () => {
  it('un fichero que se lee bien devuelve el nombre y el borrador, y no guarda nada (@PANT-7.2)', () => {
    const { app, contenidos } = escenaDeTemas();
    expect(app.leerFicheroDeTema({ bytes: BYTES_VALIDOS })).toStrictEqual({
      ok: true,
      valor: { nombre: 'Bosque', borrador: BORRADOR },
    });
    expect(contenidos.size).toBe(0);
  });

  it('lo que se exporta se vuelve a leer igual (@PANT-7.1)', () => {
    const { app } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    const exportado = app.exportarTemaPersonal({ nombre: 'Bosque' });
    const bytes = exportado.ok ? exportado.valor.bytes : new Uint8Array();
    expect(escenaDeTemas().app.leerFicheroDeTema({ bytes })).toMatchObject({
      ok: true,
      valor: { nombre: 'Bosque', borrador: BORRADOR },
    });
  });

  it('un fichero que no es un tema se rechaza con fichero_no_valido, sin avisos y sin escribir (@PANT-7.4)', () => {
    const { app, contenidos } = escenaDeTemas();
    const lectura = app.leerFicheroDeTema({ bytes: new TextEncoder().encode('esto no es JSON') });
    expect(lectura).toMatchObject({ ok: false, causa: 'fichero_no_valido', avisos: [] });
    expect(contenidos.size).toBe(0);
  });

  it('un rechazo lleva exactamente ok, causa, motivo y avisos', () => {
    const { app } = escenaDeTemas();
    const lectura = app.leerFicheroDeTema({ bytes: new TextEncoder().encode('[]') });
    expect(Object.keys(lectura).sort()).toStrictEqual(['avisos', 'causa', 'motivo', 'ok']);
  });

  it('el tamaño máximo sale del parámetro: ese número de bytes vale y uno más no (@PANT-7.9)', () => {
    const { app } = escenaDeTemas({ tamano_maximo_fichero_tema_bytes: BYTES_VALIDOS.length });
    expect(app.leerFicheroDeTema({ bytes: BYTES_VALIDOS })).toMatchObject({ ok: true });
    const { app: justo } = escenaDeTemas({ tamano_maximo_fichero_tema_bytes: BYTES_VALIDOS.length - 1 });
    expect(justo.leerFicheroDeTema({ bytes: BYTES_VALIDOS })).toMatchObject({
      ok: false,
      causa: 'fichero_demasiado_grande',
      avisos: [],
    });
  });

  it('con el máximo de temas ya guardado se rechaza con maximo_de_temas y sin avisos (@PANT-8.7)', () => {
    const { app, contenidos } = escenaDeTemas({ maximo_temas_personales: 1 });
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    const antes = contenidos.get('preferencias.json');
    expect(app.leerFicheroDeTema({ bytes: BYTES_VALIDOS })).toStrictEqual({
      ok: false,
      causa: 'maximo_de_temas',
      motivo: 'Ya hay 1 temas personales, el máximo: borra alguno para importar otro.',
      avisos: [],
    });
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('con un tema menos que el máximo todavía se lee', () => {
    const { app } = escenaDeTemas({ maximo_temas_personales: 2 });
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    expect(app.leerFicheroDeTema({ bytes: BYTES_VALIDOS })).toMatchObject({ ok: true });
  });

  it('un tema que no se lee se rechaza con no_se_lee, con los avisos y sin propuestas (@PANT-7.5)', () => {
    const { app, contenidos } = escenaDeTemas();
    const bytes = codificarFicheroDeTema('Oscuro', borradorQueNoSeLee());
    const lectura = app.leerFicheroDeTema({ bytes });
    expect(lectura).toMatchObject({ ok: false, causa: 'no_se_lee' });
    expect(Object.keys(lectura).sort()).toStrictEqual(['avisos', 'causa', 'motivo', 'ok']);
    if (!lectura.ok) {
      expect(lectura.avisos.length).toBeGreaterThan(0);
      expect(lectura.avisos[0]).toMatchObject({ tipo: 'contraste_de_texto', minimo: 4.5 });
      expect(lectura.motivo).toBe(`El tema del fichero no se lee bien: ${String(lectura.avisos.length)} avisos.`);
    }
    expect(contenidos.size).toBe(0);
  });

  it('usa los mínimos de config/parametros/: con mínimos bajos el mismo fichero se lee (@PANT-7.5)', () => {
    const { app } = escenaDeTemas({
      contraste_minimo_texto: 1,
      contraste_minimo_foco_y_bordes: 1,
      distancia_minima_daltonismo: 0,
    });
    const bytes = codificarFicheroDeTema('Oscuro', borradorQueNoSeLee());
    expect(app.leerFicheroDeTema({ bytes })).toMatchObject({ ok: true });
  });

  it('el orden de los rechazos: el tamaño, el formato, el máximo y al final la lectura', () => {
    const { app } = escenaDeTemas({ maximo_temas_personales: 1, tamano_maximo_fichero_tema_bytes: 20 });
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    const largo = codificarFicheroDeTema('Oscuro', borradorQueNoSeLee());
    expect(app.leerFicheroDeTema({ bytes: largo })).toMatchObject({ causa: 'fichero_demasiado_grande' });
    const corto = new TextEncoder().encode('{}');
    expect(app.leerFicheroDeTema({ bytes: corto })).toMatchObject({ causa: 'fichero_no_valido' });
    const { app: lleno } = escenaDeTemas({ maximo_temas_personales: 1 });
    lleno.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    expect(lleno.leerFicheroDeTema({ bytes: largo })).toMatchObject({ causa: 'maximo_de_temas' });
  });

  it('el nombre que lee es el del fichero tal cual: si ya existe, quien importa decide (@PANT-7.8)', () => {
    const { app } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    expect(app.leerFicheroDeTema({ bytes: BYTES_VALIDOS })).toMatchObject({ ok: true, valor: { nombre: 'Bosque' } });
    // Y al guardarlo con ese nombre repetido, se rechaza.
    expect(app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR })).toMatchObject({
      causa: 'nombre_repetido',
    });
  });
});
