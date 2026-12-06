import { describe, expect, it } from 'vitest';
import { codificarFicheroDeTema } from '../../../../src/aplicacion/pant/fichero-de-tema.ts';
import { calcularColores } from '../../../../src/dominio/pant/calculo-de-tema.ts';
import { borradorValido, escenaDeTemas, preferenciasGuardadas } from './escena-de-temas.ts';

// Renombrar, borrar y exportar un tema personal (@PANT-7.1, @PANT-8.1 a @PANT-8.5, @PANT-8.9).

const BORRADOR = borradorValido();

/** Una aplicación con los temas «Uno» y «Dos» guardados. */
function conDosTemas() {
  const escena = escenaDeTemas();
  escena.app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
  escena.app.guardarTemaPersonal({ nombre: 'Dos', borrador: borradorValido('#7a1f5c') });
  return escena;
}

describe('renombrarTemaPersonal', () => {
  it('cambia el nombre, deja los colores y la posición, y devuelve cómo queda (@PANT-8.3)', () => {
    const { app, contenidos } = conDosTemas();
    expect(app.renombrarTemaPersonal({ nombre: 'Uno', nuevoNombre: 'Primero' })).toStrictEqual({
      ok: true,
      valor: { nombre: 'Primero', base: 'Mar', personal: true, colores: calcularColores(BORRADOR) },
    });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({
      temasPersonales: [
        { nombre: 'Primero', borrador: BORRADOR },
        { nombre: 'Dos', borrador: borradorValido('#7a1f5c') },
      ],
    });
  });

  it('el nuevo nombre se guarda sin espacios al principio ni al final', () => {
    const { app } = conDosTemas();
    expect(app.renombrarTemaPersonal({ nombre: 'Uno', nuevoNombre: '  Primero ' })).toMatchObject({
      ok: true,
      valor: { nombre: 'Primero' },
    });
  });

  it('si era el elegido sigue siéndolo con el nombre nuevo; si no, el elegido no cambia (@PANT-8.3)', () => {
    const { app, contenidos } = conDosTemas();
    app.elegirTema({ nombre: 'Uno' });
    app.renombrarTemaPersonal({ nombre: 'Uno', nuevoNombre: 'Primero' });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ temaElegido: 'Primero' });
    app.elegirTema({ nombre: 'Mar' });
    app.renombrarTemaPersonal({ nombre: 'Dos', nuevoNombre: 'Segundo' });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ temaElegido: 'Mar' });
  });

  it('un nombre vacío se rechaza con sin_nombre y no escribe (@PANT-8.9)', () => {
    const { app, contenidos } = conDosTemas();
    const antes = contenidos.get('preferencias.json');
    expect(app.renombrarTemaPersonal({ nombre: 'Uno', nuevoNombre: '  ' })).toStrictEqual({
      ok: false,
      causa: 'sin_nombre',
      motivo: 'El tema necesita un nombre.',
    });
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('el nombre de otro tema, personal o de fábrica, se rechaza con nombre_repetido (@PANT-8.4)', () => {
    const { app, contenidos } = conDosTemas();
    const antes = contenidos.get('preferencias.json');
    for (const nuevoNombre of ['Dos', 'Mar', 'Base']) {
      expect(app.renombrarTemaPersonal({ nombre: 'Uno', nuevoNombre })).toMatchObject({
        ok: false,
        causa: 'nombre_repetido',
      });
    }
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('quedarse con su propio nombre vale', () => {
    const { app } = conDosTemas();
    expect(app.renombrarTemaPersonal({ nombre: 'Uno', nuevoNombre: 'Uno' })).toMatchObject({ ok: true });
  });

  it('uno de fábrica no se renombra: tema_base, aunque el nuevo nombre sea malo (@PANT-8.5)', () => {
    const { app, contenidos } = conDosTemas();
    const antes = contenidos.get('preferencias.json');
    expect(app.renombrarTemaPersonal({ nombre: 'Mar', nuevoNombre: '' })).toMatchObject({
      ok: false,
      causa: 'tema_base',
    });
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('uno que no existe se rechaza con tema_no_encontrado', () => {
    const { app } = conDosTemas();
    expect(app.renombrarTemaPersonal({ nombre: 'Nada', nuevoNombre: 'Algo' })).toStrictEqual({
      ok: false,
      causa: 'tema_no_encontrado',
      motivo: 'No hay ningún tema personal llamado «Nada».',
    });
  });
});

describe('borrarTemaPersonal', () => {
  it('quita el tema y devuelve el selector que queda, con los de fábrica primero (@PANT-8.1)', () => {
    const { app, contenidos } = conDosTemas();
    const resultado = app.borrarTemaPersonal({ nombre: 'Uno' });
    expect(resultado).toMatchObject({ ok: true, valor: { elegido: 'Base' } });
    if (!resultado.ok) {
      return;
    }
    expect(resultado.valor.opciones.map(({ nombre }) => nombre)).toStrictEqual([
      'Base',
      'Mar',
      'Arcilla',
      'Prado',
      'Dos',
    ]);
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ temasPersonales: [{ nombre: 'Dos' }] });
  });

  it('si era el elegido, vuelve a Base; el modo y la vibración no cambian (@PANT-8.2)', () => {
    const { app, contenidos } = conDosTemas();
    app.cambiarPreferencias({ tema: 'oscuro', vibracion: false });
    app.elegirTema({ nombre: 'Uno' });
    expect(app.borrarTemaPersonal({ nombre: 'Uno' })).toMatchObject({ ok: true, valor: { elegido: 'Base' } });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ tema: 'oscuro', vibracion: false, temaElegido: 'Base' });
  });

  it('si no era el elegido, el elegido se queda como estaba', () => {
    const { app, contenidos } = conDosTemas();
    app.elegirTema({ nombre: 'Dos' });
    expect(app.borrarTemaPersonal({ nombre: 'Uno' })).toMatchObject({ ok: true, valor: { elegido: 'Dos' } });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ temaElegido: 'Dos' });
  });

  it('borrar el último deja solo los cuatro de fábrica', () => {
    const { app } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    const resultado = app.borrarTemaPersonal({ nombre: 'Uno' });
    expect(resultado.ok && resultado.valor.opciones).toHaveLength(4);
  });

  it('uno de fábrica no se borra: tema_base y no escribe (@PANT-8.5)', () => {
    const { app, contenidos } = conDosTemas();
    const antes = contenidos.get('preferencias.json');
    expect(app.borrarTemaPersonal({ nombre: 'Prado' })).toStrictEqual({
      ok: false,
      causa: 'tema_base',
      motivo: '«Prado» es un tema de fábrica: no se borra, ni se renombra, ni se exporta.',
    });
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('uno que no existe se rechaza con tema_no_encontrado', () => {
    const { app } = conDosTemas();
    expect(app.borrarTemaPersonal({ nombre: 'Nada' })).toMatchObject({ ok: false, causa: 'tema_no_encontrado' });
  });
});

describe('exportarTemaPersonal', () => {
  it('devuelve el fichero con el nombre del tema y los bytes de su borrador (@PANT-7.1)', () => {
    const { app, contenidos } = conDosTemas();
    const antes = contenidos.get('preferencias.json');
    expect(app.exportarTemaPersonal({ nombre: 'Uno' })).toStrictEqual({
      ok: true,
      valor: { nombreDeFichero: 'Uno.json', bytes: codificarFicheroDeTema('Uno', BORRADOR) },
    });
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('el nombre del fichero es seguro aunque el del tema no lo sea', () => {
    const { app } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: '../Mi tema/ñ', borrador: BORRADOR });
    expect(app.exportarTemaPersonal({ nombre: '../Mi tema/ñ' })).toMatchObject({
      ok: true,
      valor: { nombreDeFichero: 'Mi_tema_n.json' },
    });
  });

  it('uno de fábrica no se exporta: tema_base (@PANT-8.5)', () => {
    const { app } = conDosTemas();
    expect(app.exportarTemaPersonal({ nombre: 'Base' })).toMatchObject({ ok: false, causa: 'tema_base' });
  });

  it('uno que no existe se rechaza con tema_no_encontrado', () => {
    const { app } = conDosTemas();
    expect(app.exportarTemaPersonal({ nombre: 'Nada' })).toMatchObject({ ok: false, causa: 'tema_no_encontrado' });
  });
});
