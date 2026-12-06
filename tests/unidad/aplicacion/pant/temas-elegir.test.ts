import { describe, expect, it } from 'vitest';
import { coloresDeFabrica, borradorDeFabrica, BLOQUES, MODOS } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import { calcularColores } from '../../../../src/dominio/pant/calculo-de-tema.ts';
import { borradorQueNoSeLee, borradorValido, escenaDeTemas, preferenciasGuardadas } from './escena-de-temas.ts';

// Elegir un tema, empezar y editar uno personal, y revisarlo (@PANT-4.3 a @PANT-4.5, @PANT-5.1 a @PANT-5.6, @PANT-6).

describe('consultarTemaElegido', () => {
  it('sin nada guardado es Base, con sus colores de fábrica (@PANT-4.2)', () => {
    const { app } = escenaDeTemas();
    expect(app.consultarTemaElegido()).toStrictEqual({
      nombre: 'Base',
      base: 'Base',
      personal: false,
      colores: coloresDeFabrica('Base'),
    });
  });

  it('da el tema que se eligió, y no guarda nada (@PANT-4.5)', () => {
    const { app, contenidos } = escenaDeTemas();
    const borrador = borradorValido();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador });
    app.elegirTema({ nombre: 'Bosque' });
    const antes = preferenciasGuardadas(contenidos);
    expect(app.consultarTemaElegido()).toStrictEqual({
      nombre: 'Bosque',
      base: 'Mar',
      personal: true,
      colores: calcularColores(borrador),
    });
    expect(preferenciasGuardadas(contenidos)).toStrictEqual(antes);
  });
});

describe('elegirTema', () => {
  it('elige uno de fábrica con sus colores y lo guarda en preferencias.json (@PANT-4.3)', () => {
    const { app, contenidos } = escenaDeTemas();
    expect(app.elegirTema({ nombre: 'Mar' })).toStrictEqual({
      ok: true,
      valor: { nombre: 'Mar', base: 'Mar', personal: false, colores: coloresDeFabrica('Mar') },
    });
    expect(preferenciasGuardadas(contenidos)).toStrictEqual({ temaElegido: 'Mar', temasPersonales: [] });
  });

  it('el modo y la vibración que había no cambian (@PANT-4.4)', () => {
    const { app, contenidos } = escenaDeTemas();
    app.cambiarPreferencias({ tema: 'oscuro', vibracion: false });
    app.elegirTema({ nombre: 'Prado' });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ tema: 'oscuro', vibracion: false, temaElegido: 'Prado' });
  });

  it('elige uno personal, marcado como tal y con los colores calculados de su borrador (@PANT-4.5)', () => {
    const { app, contenidos } = escenaDeTemas();
    const borrador = borradorValido();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador });
    expect(app.elegirTema({ nombre: 'Bosque' })).toStrictEqual({
      ok: true,
      valor: { nombre: 'Bosque', base: 'Mar', personal: true, colores: calcularColores(borrador) },
    });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ temaElegido: 'Bosque' });
  });

  it('un tema que no existe se rechaza con tema_no_encontrado y no escribe nada', () => {
    const { app, contenidos } = escenaDeTemas();
    expect(app.elegirTema({ nombre: 'Selva' })).toStrictEqual({
      ok: false,
      causa: 'tema_no_encontrado',
      motivo: 'No hay ningún tema llamado «Selva».',
    });
    expect(contenidos.size).toBe(0);
  });

  it('el nombre se busca tal cual: sin mayúsculas distintas ni espacios de más', () => {
    const { app } = escenaDeTemas();
    expect(app.elegirTema({ nombre: 'mar' })).toMatchObject({ ok: false, causa: 'tema_no_encontrado' });
    expect(app.elegirTema({ nombre: ' Mar' })).toMatchObject({ ok: false, causa: 'tema_no_encontrado' });
  });

  it('elegir deja los temas personales como estaban', () => {
    const { app, contenidos } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: borradorValido() });
    app.elegirTema({ nombre: 'Arcilla' });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({
      temaElegido: 'Arcilla',
      temasPersonales: [{ nombre: 'Bosque', borrador: borradorValido() }],
    });
  });
});

describe('empezarTemaPersonal y editarTemaPersonal', () => {
  it('empieza con el borrador del tema de fábrica, los campos editables y los modos de la vista previa (@PANT-5.1)', () => {
    const { app, contenidos } = escenaDeTemas();
    expect(app.empezarTemaPersonal({ base: 'Arcilla' })).toStrictEqual({
      ok: true,
      valor: {
        borrador: borradorDeFabrica('Arcilla'),
        camposEditables: ['fondo', 'acento', ...BLOQUES.map((bloque) => `bloque-${bloque}`)],
        modosDeLaVistaPrevia: MODOS,
        pideConfirmarAlSalir: false,
      },
    });
    expect(contenidos.size).toBe(0);
  });

  it('una base que no es de fábrica se rechaza señalando el campo base (@PANT-5.1)', () => {
    const { app } = escenaDeTemas();
    const base = 'Cielo' as 'Base';
    expect(app.empezarTemaPersonal({ base })).toStrictEqual({
      ok: false,
      campo: 'base',
      motivo: 'La base tiene que ser uno de los temas de fábrica: Base, Mar, Arcilla o Prado.',
    });
  });

  it('edita un tema personal con su borrador guardado, no con el de su base (@PANT-5.6)', () => {
    const { app } = escenaDeTemas();
    const borrador = borradorValido('#7a1f5c');
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador });
    expect(app.editarTemaPersonal({ nombre: 'Bosque' })).toMatchObject({ ok: true, valor: { borrador } });
  });

  it('editar uno que no existe, o uno de fábrica, se rechaza con tema_no_encontrado', () => {
    const { app } = escenaDeTemas();
    expect(app.editarTemaPersonal({ nombre: 'Selva' })).toStrictEqual({
      ok: false,
      causa: 'tema_no_encontrado',
      motivo: 'No hay ningún tema personal llamado «Selva».',
    });
    expect(app.editarTemaPersonal({ nombre: 'Mar' })).toMatchObject({ ok: false, causa: 'tema_no_encontrado' });
  });
});

describe('revisarTemaPersonal', () => {
  it('un borrador que se lee bien: vista previa, sin avisos y se puede guardar (@PANT-6.1)', () => {
    const { app, contenidos } = escenaDeTemas();
    const borrador = borradorValido();
    const resultado = app.revisarTemaPersonal(borrador);
    expect(resultado).toMatchObject({
      ok: true,
      valor: {
        vistaPrevia: { nombre: 'Vista previa', base: 'Mar', personal: true, colores: calcularColores(borrador) },
        avisos: [],
        puedeGuardarse: true,
      },
    });
    expect(contenidos.size).toBe(0);
  });

  it('un borrador que no se lee: avisos con lo medido y el mínimo, y no se puede guardar (@PANT-6.5)', () => {
    const { app } = escenaDeTemas();
    const resultado = app.revisarTemaPersonal(borradorQueNoSeLee());
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) {
      return;
    }
    expect(resultado.valor.puedeGuardarse).toBe(false);
    expect(resultado.valor.avisos.length).toBeGreaterThan(0);
    expect(resultado.valor.avisos[0]).toMatchObject({ tipo: 'contraste_de_texto', minimo: 4.5 });
  });

  it('usa los mínimos de config/parametros/: con un mínimo de texto de 1 el mismo borrador se lee (@PANT-6.5)', () => {
    const { app } = escenaDeTemas({
      contraste_minimo_texto: 1,
      contraste_minimo_foco_y_bordes: 1,
      distancia_minima_daltonismo: 0,
    });
    expect(app.revisarTemaPersonal(borradorQueNoSeLee())).toMatchObject({
      ok: true,
      valor: { avisos: [], puedeGuardarse: true },
    });
  });

  it('propone, para el bloque que no se lee, un color con el que el texto sí llega al mínimo (@PANT-6.3)', () => {
    const { app } = escenaDeTemas();
    const resultado = app.revisarTemaPersonal(borradorQueNoSeLee());
    expect(resultado).toMatchObject({ ok: true, valor: { propuestas: [{ campo: 'bloque-melocoton' }] } });
    if (!resultado.ok) {
      return;
    }
    const propuesto = resultado.valor.propuestas[0]?.color ?? '';
    expect(propuesto).toMatch(/^#[0-9a-f]{6}$/u);
    expect(propuesto).not.toBe('#000000');
    // Con el color propuesto en su sitio, el bloque deja de avisar.
    const corregido = { ...borradorQueNoSeLee().bloques, melocoton: propuesto };
    const revisado = app.revisarTemaPersonal({ ...borradorQueNoSeLee(), bloques: corregido });
    expect(revisado).toMatchObject({ ok: true, valor: { propuestas: [] } });
  });

  it('un borrador que se lee bien no lleva propuestas (@PANT-6.3)', () => {
    const { app } = escenaDeTemas();
    expect(app.revisarTemaPersonal(borradorValido())).toMatchObject({ ok: true, valor: { propuestas: [] } });
  });

  it('un color mal escrito se rechaza señalando su campo y sin revisar nada', () => {
    const { app } = escenaDeTemas();
    const borrador = { ...borradorValido(), acento: '#ABCDEF' };
    expect(app.revisarTemaPersonal(borrador)).toStrictEqual({
      ok: false,
      campo: 'acento',
      motivo: 'El acento tiene que ser un color #rrggbb.',
    });
  });
});
