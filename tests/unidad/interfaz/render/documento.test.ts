import { describe, expect, it } from 'vitest';
import { barraDePestanas, documento, escapar } from '../../../../src/interfaz/render/documento.ts';
import type { Pestana } from '../../../../src/interfaz/render/documento.ts';
import { temaDeFabrica, temaPersonal } from './tema-de-prueba.ts';

// Las piezas comunes de las páginas (PANT, «Una pantalla por fichero»): el documento y la barra de pestañas.

describe('escapar', () => {
  it('escapa los cinco caracteres que importan en el cuerpo y en los atributos', () => {
    expect(escapar(`<a href="x" onclick='y'>&</a>`)).toBe(
      '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;',
    );
  });

  it('no vuelve a escapar lo que ya escapó: el & va el primero', () => {
    expect(escapar('<')).toBe('&lt;');
    expect(escapar('&lt;')).toBe('&amp;lt;');
  });

  it('deja igual un texto sin nada que escapar, con tildes', () => {
    expect(escapar('Sesión de práctica 2')).toBe('Sesión de práctica 2');
  });
});

describe('documento', () => {
  const BASE = { tema: 'claro', vibracion: true, titulo: 't', cuerpo: '' } as const;

  it('es una página en español con el tema y la vibración en <html>, el viewport del móvil y la hoja de estilo (@PANT-3.2)', () => {
    const html = documento({ ...BASE, tema: 'oscuro', titulo: 'Hoy', cuerpo: '<main>x</main>' });
    expect(
      html.startsWith(
        '<!doctype html><html lang="es" data-tema="oscuro" data-vibracion="si"><head><meta charset="utf-8">',
      ),
    ).toBe(true);
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
    expect(html).toContain('<title>Hoy</title>');
    expect(html).toContain('<link rel="stylesheet" href="/estilo/estilo.css">');
    expect(html).toContain('<link rel="stylesheet" href="/hoja-dialogo.css">');
    expect(html.endsWith('<body><main>x</main></body></html>')).toBe(true);
  });

  it.each(['automatico', 'claro', 'oscuro'] as const)('pone el tema %s', (tema) => {
    expect(documento({ ...BASE, tema })).toContain(`<html lang="es" data-tema="${tema}" `);
  });

  it.each([
    [true, 'si'],
    [false, 'no'],
  ] as const)('con la vibración %s pone data-vibracion="%s" (@PANT-3.2)', (vibracion, valor) => {
    const html = documento({ ...BASE, vibracion });
    expect(html).toContain(`<html lang="es" data-tema="claro" data-vibracion="${valor}">`);
    expect(html.match(/data-vibracion/g)).toHaveLength(1);
  });

  it('carga el módulo del cliente en <head>, detrás de la hoja de estilo y antes del cuerpo', () => {
    const html = documento({ ...BASE, cuerpo: '<main>x</main>' });
    expect(html).toContain(
      '<link rel="stylesheet" href="/estilo/estilo.css"><link rel="stylesheet" href="/hoja-dialogo.css"><script type="module" src="/cliente/principal.ts"></script></head><body>',
    );
    expect(html.match(/<script/g)).toHaveLength(1);
  });

  it('escapa el título y deja el cuerpo tal cual, que ya es HTML', () => {
    const html = documento({ ...BASE, titulo: 'a <b> & "c"', cuerpo: '<p class="x">&amp;</p>' });
    expect(html).toContain('<title>a &lt;b&gt; &amp; &quot;c&quot;</title>');
    expect(html).toContain('<body><p class="x">&amp;</p></body>');
  });

  it('con pestaña, detrás del cuerpo va la barra con esa pestaña marcada', () => {
    const html = documento({ ...BASE, titulo: 'Ajustes', cuerpo: '<main>x</main>', pestana: 'ajustes' });
    expect(html).toContain(`<body><main>x</main>${barraDePestanas('ajustes')}</body>`);
  });

  it('sin pestaña no lleva barra', () => {
    expect(documento(BASE)).not.toContain('<nav');
    expect(documento({ ...BASE, pestana: undefined })).not.toContain('<nav');
  });
});

describe('documento con el tema elegido (@PANT-4)', () => {
  const BASE = { tema: 'claro', vibracion: true, titulo: 't', cuerpo: '' } as const;
  const ESTILO = '<link rel="stylesheet" href="/estilo/estilo.css">';
  const HOJA_DEL_TEMA = '<link rel="stylesheet" href="/tema.css">';

  it.each([
    ['Mar', 'mar'],
    ['Arcilla', 'arcilla'],
    ['Prado', 'prado'],
  ] as const)('con %s pone data-paleta="%s" justo detrás de data-tema (@PANT-4.3)', (nombre, paleta) => {
    const html = documento({ ...BASE, temaElegido: temaDeFabrica(nombre) });
    expect(html).toContain(`<html lang="es" data-tema="claro" data-paleta="${paleta}" data-vibracion="si">`);
    expect(html.match(/data-paleta/g)).toHaveLength(1);
  });

  it('con Base no pone data-paleta (@PANT-4.2)', () => {
    const html = documento({ ...BASE, temaElegido: temaDeFabrica('Base') });
    expect(html).not.toContain('data-paleta');
    expect(html).toContain('<html lang="es" data-tema="claro" data-vibracion="si">');
  });

  it('sin temaElegido no pone data-paleta ni enlaza la hoja del tema', () => {
    const html = documento(BASE);
    expect(html).not.toContain('data-paleta');
    expect(html).not.toContain('/tema.css');
  });

  it('un tema de fábrica no enlaza /tema.css: sale del CSS común (@PANT-4.3)', () => {
    expect(documento({ ...BASE, temaElegido: temaDeFabrica('Mar') })).not.toContain('/tema.css');
  });

  it('un tema personal pone la paleta de su base y enlaza /tema.css detrás de estilo.css y antes de hoja-dialogo.css (@PANT-4.5)', () => {
    const html = documento({ ...BASE, temaElegido: temaPersonal('Bosque', 'Prado') });
    expect(html).toContain('data-tema="claro" data-paleta="prado" data-vibracion="si"');
    expect(html).toContain(`${ESTILO}${HOJA_DEL_TEMA}<link rel="stylesheet" href="/hoja-dialogo.css">`);
    expect(html.match(/\/tema\.css/g)).toHaveLength(1);
  });

  it('un tema personal que parte de Base enlaza la hoja, pero no lleva data-paleta', () => {
    const html = documento({ ...BASE, temaElegido: temaPersonal('Bosque', 'Base') });
    expect(html).not.toContain('data-paleta');
    expect(html).toContain(`${ESTILO}${HOJA_DEL_TEMA}`);
  });
});

describe('barraDePestanas', () => {
  const PESTANAS: readonly (readonly [Pestana, string])[] = [
    ['hoy', '/'],
    ['material', '/material'],
    ['ajustes', '/ajustes'],
  ];

  it('es el <nav class="pestanas" aria-label="Pantallas"> con Hoy, Material y Ajustes, en ese orden', () => {
    const html = barraDePestanas('hoy');
    expect(html.startsWith('<nav class="pestanas" aria-label="Pantallas">')).toBe(true);
    expect(html.endsWith('</nav>')).toBe(true);
    const enlaces = [...html.matchAll(/<a class="pestana" href="([^"]+)"[^>]*>.*?<\/svg>(\w+)<\/a>/g)];
    expect(enlaces.map(([, ruta, texto]) => [ruta, texto])).toEqual([
      ['/', 'Hoy'],
      ['/material', 'Material'],
      ['/ajustes', 'Ajustes'],
    ]);
  });

  it.each(PESTANAS)('marca solo la pestaña %s con aria-current="page"', (marcada, ruta) => {
    const html = barraDePestanas(marcada);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain(`<a class="pestana" href="${ruta}" aria-current="page">`);
  });

  it('cada enlace lleva su icono, escondido a los lectores de pantalla', () => {
    const html = barraDePestanas('hoy');
    expect(html.match(/<svg viewBox="0 0 24 24" aria-hidden="true">/g)).toHaveLength(3);
  });
});
