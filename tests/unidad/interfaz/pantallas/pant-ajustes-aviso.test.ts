import { describe, expect, it } from 'vitest';
import { APARTADO_DEL_AVISO, TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import type { VistaDeClaudeCode } from '../../../../src/interfaz/pantallas/ajustes/bloque-claude-code.ts';
import type { VistaDeMisTemas } from '../../../../src/interfaz/pantallas/ajustes/bloque-de-mis-temas.ts';
import { cuerpoDeAjustes, pantalla } from '../../../../src/interfaz/pantallas/pant-ajustes.ts';
import { cuerpoDelBloqueDelAviso } from '../../../../src/interfaz/render/bloque-del-aviso.ts';
import { peticionEmparejada } from './peticion-de-prueba.ts';
import { SELECTOR_NUEVO } from '../../aplicacion/pant/tema-de-prueba.ts';

// El apartado «Qué es esta aplicación» de Ajustes (PANT-9): el aviso queda siempre aquí, aunque ya se haya visto en Hoy.

const SIN_SESION: VistaDeClaudeCode = { sesionIniciada: false, inicio: { enMarcha: false, pideCodigo: false } };
const SIN_TEMAS_PERSONALES: VistaDeMisTemas = { selector: SELECTOR_NUEVO };

describe('el apartado «Qué es esta aplicación» de Ajustes (@PANT-9.5)', () => {
  const html = cuerpoDeAjustes({ tema: 'automatico', vibracion: true }, SIN_TEMAS_PERSONALES, {
    claudeCode: SIN_SESION,
    queEsEstaAplicacion: TEXTO_DEL_AVISO,
  });

  it('va el último, justo antes de </main>, con su título y el texto del aviso', () => {
    expect(html.endsWith(`${cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO)}</main>`)).toBe(true);
    expect(html).toContain(`<h2 id="titulo-aviso">${APARTADO_DEL_AVISO}</h2><p>${TEXTO_DEL_AVISO}</p>`);
  });

  it('lleva el texto que recibe, escapado', () => {
    const conMarcado = cuerpoDeAjustes({ tema: 'claro', vibracion: false }, SIN_TEMAS_PERSONALES, {
      claudeCode: SIN_SESION,
      queEsEstaAplicacion: '<i>x</i> & y',
    });
    expect(conMarcado).toContain('<p>&lt;i&gt;x&lt;/i&gt; &amp; y</p>');
    expect(conMarcado).not.toContain('<i>');
  });

  it('no añade ningún formulario ni botón: los formularios siguen siendo los de antes', () => {
    const sinAviso = html.replace(cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO), '');
    expect(cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO)).not.toMatch(/<(form|button|input)/);
    expect(html.match(/<form/g)).toHaveLength(sinAviso.match(/<form/g)?.length ?? -1);
  });
});

describe('la página de Ajustes y el aviso', () => {
  it('lleva el apartado con el texto del aviso en cada petición, también en la segunda (@PANT-9.5)', async () => {
    const peticion = peticionEmparejada();
    const primera = await pantalla.pagina(peticion);
    const segunda = await pantalla.pagina(peticion);
    expect(primera.ok ? primera.valor.cuerpo : '').toContain(cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO));
    expect(segunda.ok ? segunda.valor.cuerpo : '').toContain(cuerpoDelBloqueDelAviso(TEXTO_DEL_AVISO));
  });
});
