import { describe, expect, it } from 'vitest';
import { TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import type { DominioDeHoy } from '../../../../src/aplicacion/pant/pantallas.ts';
import { cuerpoDelBloqueDelAviso } from '../../../../src/interfaz/render/bloque-del-aviso.ts';
import { cuerpoDeHoy, pantalla } from '../../../../src/interfaz/pantallas/pant-hoy.ts';
import { conModelo, paginaSincrona, peticionEmparejada, peticionSinEmparejar } from './peticion-de-prueba.ts';
import { TEMA_BASE } from '../../aplicacion/pant/tema-de-prueba.ts';

// Hoy (PANT, `pant-pantallas` y `pant-rangos`): los dominios del modelo de `abrirPantalla` como HTML. Los tests citan la regla en
// la que se apoyan (DIAG-1.1: con el diagnóstico pendiente no se enseña nada más del dominio; PANT-10: la fase de cada dominio y su
// enlace a «Progreso»; PANT-12: la tarjeta de los rangos; §17.7: sin elogios, plazos ni fechas de fin).

const CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

function hoyCon(...dominios: readonly DominioDeHoy[]): string {
  return cuerpoDeHoy({ pantalla: 'hoy', tema: TEMA_BASE, dominios });
}

const EN_CURSO: DominioDeHoy = {
  dominio: 'ficticio',
  estado: 'en_curso',
  fase: 'novato',
  objetivos: [
    { objetivo: 'O1', estado: 'dominado' },
    { objetivo: 'O2', estado: 'abierto' },
    { objetivo: 'O3', estado: 'cerrado' },
  ],
  repasosPendientes: true,
};

describe('cuerpoDeHoy', () => {
  it('es el <main class="pantalla"> con el <h1>Hoy</h1>', () => {
    expect(hoyCon(EN_CURSO).startsWith('<main class="pantalla"><h1>Hoy</h1>')).toBe(true);
    expect(hoyCon(EN_CURSO).endsWith('</main>')).toBe(true);
  });

  it('sin dominios dice cómo añadir material, y no pone ninguna sección', () => {
    const html = hoyCon();
    expect(html).toContain('<p>Aún no hay ningún dominio: añade tu material en la pestaña Material.</p>');
    expect(html).not.toContain('<section');
  });

  describe('con el diagnóstico pendiente (DIAG-1.1)', () => {
    const html = hoyCon({ dominio: 'ficticio_b', estado: 'diagnostico_pendiente' });

    it('lleva la marca de aviso, la explicación y el botón del diagnóstico', () => {
      expect(html).toContain('<div class="marcas"><span class="marca marca--aviso">Diagnóstico pendiente</span></div>');
      expect(html).toContain(
        '<p>Antes de practicar, el diagnóstico mide con preguntas el conocimiento previo de este dominio.</p>',
      );
      expect(html).toContain(
        '<a class="boton boton--ancho" href="/practica?dominio=ficticio_b">Empezar el diagnóstico</a>',
      );
    });

    it('el diagnóstico se empieza con un enlace (un GET: no cambia nada), no con un formulario', () => {
      expect(html).not.toContain('<form');
    });

    it('su cabecera es un enlace a «Progreso» en gris: sin rango no hay fase ni color (@PANT-10.1, @PANT-10.3)', () => {
      expect(html).toContain(
        `<a class="dominio__cabecera" href="/progreso?dominio=ficticio_b"><h2 id="dominio-0">ficticio_b</h2>${CHEVRON}</a>`,
      );
      expect(html).not.toContain('dominio__fase');
    });

    it('no enseña nada más del dominio: ni fase, ni objetivos, ni repasos, ni el botón de la práctica', () => {
      expect(html).not.toContain('Fase:');
      expect(html).not.toContain('<ul');
      expect(html).not.toContain('repasos');
      expect(html).not.toContain('Empezar la práctica');
    });
  });

  describe('en curso', () => {
    const html = hoyCon(EN_CURSO);

    it('lleva los repasos y, ya no, la marca «Fase: …» ni la lista de objetivos', () => {
      expect(html).toContain('<p>Tiene repasos para hoy.</p>');
      expect(html).not.toContain('Fase:');
      expect(html).not.toContain('<ul');
      expect(html).not.toContain('Dominado');
    });

    it('su cabecera es un enlace a «Progreso» con el nombre de la fase y su color, sin rango es gris (@PANT-10.1, @PANT-10.3)', () => {
      const conRango = hoyCon({ ...EN_CURSO, rango: { nombre: 'Novato', color: 'fase-novato' } });
      expect(conRango).toContain(
        '<a class="dominio__cabecera fase--novato" href="/progreso?dominio=ficticio">' +
          `<h2 id="dominio-0">ficticio</h2><span class="dominio__fase">Novato</span>${CHEVRON}</a>`,
      );
      expect(html).toContain(
        `<a class="dominio__cabecera" href="/progreso?dominio=ficticio"><h2 id="dominio-0">ficticio</h2>${CHEVRON}</a>`,
      );
    });

    it('el botón de la práctica es un formulario POST a /practica/empezar con el dominio oculto, no un enlace', () => {
      expect(html).toContain(
        '<form method="post" action="/practica/empezar"><input type="hidden" name="dominio" value="ficticio">' +
          '<button class="boton boton--ancho" type="submit">Empezar la práctica</button></form>',
      );
      expect(html).not.toContain('href="/practica');
    });

    it('no lleva el aviso ni el botón del diagnóstico', () => {
      expect(html).not.toContain('Diagnóstico pendiente');
      expect(html).not.toContain('Empezar el diagnóstico');
    });

    it('sin repasos pendientes no dice nada de repasos', () => {
      expect(hoyCon({ ...EN_CURSO, repasosPendientes: false })).not.toContain('repasos');
    });

    it('sin `examenFinal` no dice nada del examen final', () => {
      expect(html).not.toContain('examen final');
      expect(html).not.toContain('Examen final');
      expect(html).not.toContain('Has dominado');
    });

    it('con `al_dominar_todos` avisa de cuándo aparece, sin enlace al examen, antes del botón de la práctica (@TARE-2.2)', () => {
      const conAviso = hoyCon({ ...EN_CURSO, examenFinal: 'al_dominar_todos' });
      const aviso = '<p>El examen final aparece al dominar todos los objetivos.</p>';
      expect(conAviso).toContain(aviso);
      expect(conAviso).not.toContain('href="/examen');
      expect(conAviso.indexOf(aviso)).toBeLessThan(conAviso.indexOf('Empezar la práctica'));
    });

    it('con `ofrecido` dice que están dominados y enlaza al examen, antes del botón de la práctica (@TARE-2.1)', () => {
      const ofrecido = hoyCon({ ...EN_CURSO, examenFinal: 'ofrecido' });
      const enlace = '<a class="boton boton--ancho" href="/examen?dominio=ficticio">Examen final</a>';
      expect(ofrecido).toContain(`<p>Has dominado todos los objetivos.</p>${enlace}`);
      expect(ofrecido).not.toContain('aparece al dominar todos');
      expect(ofrecido.indexOf(enlace)).toBeLessThan(ofrecido.indexOf('Empezar la práctica'));
    });

    it.each([
      ['Novato', 'fase-novato', 'fase--novato'],
      ['Intermedio', 'fase-intermedio', 'fase--intermedio'],
      ['Avanzado', 'fase-avanzado', 'fase--avanzado'],
      ['Experto', 'fase-experto', 'fase--experto'],
    ] as const)('la fase %s lleva la clase %s en su cabecera (@PANT-10.1)', (nombre, color, clase) => {
      const fase = hoyCon({ ...EN_CURSO, rango: { nombre, color } });
      expect(fase).toContain(`<a class="dominio__cabecera ${clase}" href=`);
      expect(fase).toContain(`<span class="dominio__fase">${nombre}</span>`);
    });

    it('un rango `sin-rango` no lleva clase de color, y sin nombre no hay <span> de la fase (@PANT-13)', () => {
      const sinNombre = hoyCon({ ...EN_CURSO, rango: { color: 'sin-rango' } });
      expect(sinNombre).toContain('<a class="dominio__cabecera" href=');
      expect(sinNombre).not.toContain('dominio__fase');
    });

    it('un dominio en el diagnóstico con rango pinta su cabecera con él', () => {
      const html = hoyCon({
        dominio: 'ficticio_b',
        estado: 'diagnostico_pendiente',
        rango: { nombre: 'Novato', color: 'fase-novato' },
      });
      expect(html).toContain('<a class="dominio__cabecera fase--novato" href="/progreso?dominio=ficticio_b">');
      expect(html).toContain('<span class="dominio__fase">Novato</span>');
    });
  });

  describe('que no se puede abrir', () => {
    const html = hoyCon({ dominio: 'roto', estado: 'no_se_puede_abrir', motivo: 'Revisa contenido/roto.json' });

    it('dice el motivo, sin botón ni marca', () => {
      expect(html).toContain('<p>Revisa contenido/roto.json</p>');
      expect(html).not.toContain('class="boton');
      expect(html).not.toContain('class="marca');
    });

    it('su cabecera es un <div> sin enlace ni chevron, aunque traiga rango (@PANT-10.3)', () => {
      expect(html).toContain('<div class="dominio__cabecera"><h2 id="dominio-0">roto</h2></div>');
      const conRango = hoyCon({
        dominio: 'roto',
        estado: 'no_se_puede_abrir',
        motivo: 'x',
        rango: { nombre: 'Novato', color: 'fase-novato' },
      });
      expect(conRango).not.toContain('href="/progreso');
      expect(conRango).not.toContain('<svg');
    });
  });

  it('todos los bloques de dominio son del mismo color: sin `bloque--<color>` (@PANT-10.1)', () => {
    const html = hoyCon(
      { dominio: 'a', estado: 'diagnostico_pendiente' },
      { dominio: 'b', estado: 'diagnostico_pendiente' },
      { dominio: 'c', estado: 'diagnostico_pendiente' },
    );
    expect(html.match(/<section class="bloque" aria-labelledby="dominio-\d">/g)).toHaveLength(3);
    expect(html).not.toContain('bloque--');
  });

  it('cada sección lleva el nombre del dominio en su <h2>, y su aria-labelledby apunta a él', () => {
    const html = hoyCon(
      { dominio: 'primero con espacios', estado: 'diagnostico_pendiente' },
      { dominio: 'segundo', estado: 'diagnostico_pendiente' },
    );
    const ids = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map(([, id]) => id ?? '');
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(html).toContain(`<h2 id="${ids[0] ?? ''}">primero con espacios</h2>`);
    expect(html).toContain(`<h2 id="${ids[1] ?? ''}">segundo</h2>`);
  });

  describe('lo que viene de los datos, escapado', () => {
    const RARO = `a<"&'>b`;
    const html = hoyCon(
      { dominio: RARO, estado: 'diagnostico_pendiente' },
      {
        ...EN_CURSO,
        dominio: RARO,
        rango: { nombre: RARO, color: 'fase-novato' },
        examenFinal: 'ofrecido',
      },
      { dominio: RARO, estado: 'no_se_puede_abrir', motivo: RARO },
    );

    it('ni el nombre del dominio, ni el de la fase, ni el motivo sacan una etiqueta ni un atributo', () => {
      expect(html).not.toContain(RARO);
      expect(html).toContain('<h2 id="dominio-0">a&lt;&quot;&amp;&#39;&gt;b</h2>');
      expect(html).toContain('<span class="dominio__fase">a&lt;&quot;&amp;&#39;&gt;b</span>');
      expect(html).toContain('<p>a&lt;&quot;&amp;&#39;&gt;b</p>');
    });

    it('el dominio del enlace va con encodeURIComponent y, además, escapado', () => {
      // encodeURIComponent deja el apóstrofo sin tocar: el escapado de HTML lo cierra.
      expect(html).toContain('href="/practica?dominio=a%3C%22%26&#39;%3Eb"');
    });

    it('el dominio del enlace a «Progreso» va con encodeURIComponent y, además, escapado (@PANT-10.3)', () => {
      expect(html).toContain('href="/progreso?dominio=a%3C%22%26&#39;%3Eb"');
    });

    it('el dominio del enlace del examen final va con encodeURIComponent y, además, escapado', () => {
      expect(html).toContain('href="/examen?dominio=a%3C%22%26&#39;%3Eb"');
    });

    it('el dominio del botón de la práctica va escapado en su campo oculto', () => {
      expect(html).toContain('<input type="hidden" name="dominio" value="a&lt;&quot;&amp;&#39;&gt;b">');
    });
  });
});

describe('la pantalla Hoy', () => {
  it('va en la ruta / y no tiene acciones', () => {
    expect(pantalla.ruta).toBe('/');
    expect(pantalla.acciones).toBeUndefined();
  });

  it('da la página de Hoy, con la pestaña Hoy marcada; la primera vez, con el aviso y la tarjeta (@PANT-9.1, @PANT-12.1)', () => {
    const resultado = paginaSincrona(pantalla, peticionEmparejada());
    const cuerpo = resultado.ok ? resultado.valor.cuerpo : '';
    expect(resultado.ok ? resultado.valor.titulo : '').toBe('Hoy');
    expect(resultado.ok ? resultado.valor.pestana : '').toBe('hoy');
    expect(
      cuerpo.startsWith(
        `<main class="pantalla"><h1>Hoy</h1>${cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO)}` +
          '<section class="bloque bloque--cielo" aria-labelledby="titulo-rangos">',
      ),
    ).toBe(true);
    expect(cuerpo).toContain('<p>Aún no hay ningún dominio: añade tu material en la pestaña Material.</p></main>');
  });

  it('pone en el cuerpo los dominios del modelo de abrirPantalla', () => {
    const modelo = {
      pantalla: 'hoy',
      tema: TEMA_BASE,
      dominios: [{ dominio: 'ficticio', estado: 'diagnostico_pendiente' }],
    } as const;
    const resultado = paginaSincrona(pantalla, conModelo(peticionEmparejada(), modelo));
    expect(resultado.ok ? resultado.valor.cuerpo : '').toContain('Diagnóstico pendiente');
  });

  it('si la aplicación rechaza (dispositivo sin emparejar), devuelve el rechazo tal cual', () => {
    expect(paginaSincrona(pantalla, peticionSinEmparejar())).toMatchObject({ ok: false, causa: 'sin_emparejar' });
  });

  it('si la aplicación devuelve el modelo de otra pantalla, rechaza en vez de pintar Hoy con él', () => {
    const practica = {
      pantalla: 'practica',
      tema: TEMA_BASE,
      dominio: 'd',
      sesion: 'practica',
      paso: { paso: 'sin_items' },
    } as const;
    expect(paginaSincrona(pantalla, conModelo(peticionEmparejada(), practica)).ok).toBe(false);
  });
});
