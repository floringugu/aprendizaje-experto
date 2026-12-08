import { describe, expect, it } from 'vitest';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-iconos.ts';
import { avisoDeAccion } from '../../../../src/interfaz/pantallas/material/avisos-de-revision.ts';
import { RUTA_DE_VER_TODOS } from '../../../../src/interfaz/pantallas/material/vista-iconos.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { objetivo } from '../../aplicacion/comun/revision-fabricas.ts';
import { propuesta } from '../../aplicacion/mate/nombres-e-iconos-fabricas.ts';
import { conFormulario, enviarAccion, paginasDe, peticionConBorrador } from './peticion-de-prueba.ts';

// «Ver todos» (@MATE-10.18 y @MATE-10.19): `GET` y `POST /material/iconos` con la aplicación real y ficheros en memoria;
// cada prueba usa su propio dominio. El catálogo de las pruebas tiene i1 e i2 (ámbito A) y tema-general.

const { pedir, cuerpoDe } = paginasDe(pantalla);

const PENDIENTE = { ...objetivo('O4'), nombre: 'Derivadas', icono: 'i1' };

/** El `POST` del formulario de «Ver todos» con esos campos; devuelve adónde redirige. */
const enviar = (peticion: PeticionDePantalla, campos: Record<string, string>): Promise<string> =>
  enviarAccion(pantalla, RUTA_DE_VER_TODOS, conFormulario(peticion, campos));

/** Una petición con un objetivo pendiente de corregir, `O4`, que tiene el icono i1. */
const conPendiente = (dominio: string): PeticionDePantalla => peticionConBorrador(dominio, { objetivos: [PENDIENTE] });

/** Una petición con una propuesta de nombre para `O1`, que tiene el icono i1. */
const conPropuesta = (dominio: string, nombre = 'Fracciones'): PeticionDePantalla =>
  peticionConBorrador(dominio, { propuestas_de_nombre: [propuesta('O1', { nombre })] });

describe('GET /material/iconos', () => {
  // @MATE-10.18
  it('pinta el catálogo entero con la pestaña Material y el título «Todos los iconos»', () => {
    const peticion = conPendiente('vt-catalogo');
    const pagina = pedir(peticion, 'dominio=vt-catalogo&objetivo=O4&desde=corregir');
    expect(pagina.ok && pagina.valor.titulo).toBe('Todos los iconos');
    expect(pagina.ok && pagina.valor.pestana).toBe('material');
    const cuerpo = cuerpoDe(peticion, 'dominio=vt-catalogo&objetivo=O4&desde=corregir');
    expect(cuerpo).toContain('<h2 id="ambito-0">Ámbito A</h2>');
    expect(cuerpo).toContain('<h2 id="ambito-1">Tema general</h2>');
    expect(cuerpo).toContain('type="radio" name="icono" value="i1" checked');
  });

  // @MATE-10.18
  it('desde Corregir, el nombre sale de la pieza y se vuelve a Corregir', () => {
    const cuerpo = cuerpoDe(conPendiente('vt-desde-corregir'), 'dominio=vt-desde-corregir&objetivo=O4&desde=corregir');
    expect(cuerpo).toContain('Para «Derivadas».');
    expect(cuerpo).toContain('href="/material/corregir?dominio=vt-desde-corregir&amp;pieza=O4"');
    expect(cuerpo).toContain('Volver a la corrección');
    expect(cuerpo).toContain('<input type="hidden" name="desde" value="corregir">');
  });

  // @MATE-10.18
  it('un desde que no es «nombres» vale «corregir»', () => {
    const cuerpo = cuerpoDe(conPendiente('vt-desde-raro'), 'dominio=vt-desde-raro&objetivo=O4&desde=otra');
    expect(cuerpo).toContain('Volver a la corrección');
    expect(cuerpo).toContain('<input type="hidden" name="desde" value="corregir">');
    expect(cuerpoDe(conPendiente('vt-sin-desde'), 'dominio=vt-sin-desde&objetivo=O4')).toContain(
      'Volver a la corrección',
    );
  });

  // @MATE-10.18
  it('desde Corregir con un filtro, vuelve con el filtro y lo lleva en el formulario', () => {
    const consulta = 'dominio=vt-filtro&objetivo=O4&desde=corregir&filtro=sin_fuente';
    const cuerpo = cuerpoDe(conPendiente('vt-filtro'), consulta);
    expect(cuerpo).toContain('href="/material/corregir?dominio=vt-filtro&amp;pieza=O4&amp;filtro=sin_fuente"');
    expect(cuerpo).toContain('<input type="hidden" name="filtro" value="sin_fuente">');
  });

  // @MATE-10.18
  it('un filtro desconocido vale «pendientes»: ni se lleva ni se añade al enlace', () => {
    const cuerpo = cuerpoDe(conPendiente('vt-filtro-raro'), 'dominio=vt-filtro-raro&objetivo=O4&filtro=zzz');
    expect(cuerpo).not.toContain('name="filtro"');
    expect(cuerpo).toContain('href="/material/corregir?dominio=vt-filtro-raro&amp;pieza=O4"');
  });

  // @MATE-10.18
  it('desde la revisión de nombres, el nombre sale de la propuesta y se vuelve a la revisión', () => {
    const cuerpo = cuerpoDe(conPropuesta('vt-nombres'), 'dominio=vt-nombres&objetivo=O1&desde=nombres');
    expect(cuerpo).toContain('Para «Fracciones».');
    expect(cuerpo).toContain('href="/material/nombres?dominio=vt-nombres&amp;objetivo=O1"');
    expect(cuerpo).toContain('Volver a la revisión');
    expect(cuerpo).toContain('<input type="hidden" name="desde" value="nombres">');
    expect(cuerpo).not.toContain('name="filtro"');
  });

  // @MATE-10.18
  it('desde la revisión de nombres, un objetivo sin nombre se nombra con su instrucción', () => {
    const peticion = peticionConBorrador('vt-instruccion', {});
    const cuerpo = cuerpoDe(peticion, 'dominio=vt-instruccion&objetivo=O1&desde=nombres');
    expect(cuerpo).toContain('Para «Instrucción de O1».');
  });

  // @MATE-10.18
  it('si el objetivo no sale en la revisión de nombres, la frase no sale pero la página sí', () => {
    // O4 está pendiente en el borrador, pero la revisión de nombres solo tiene los objetivos aprobados.
    const cuerpo = cuerpoDe(conPendiente('vt-sin-fila'), 'dominio=vt-sin-fila&objetivo=O4&desde=nombres');
    expect(cuerpo).toContain('<h1>Todos los iconos</h1>');
    expect(cuerpo).not.toContain('Para «');
  });

  // @MATE-10.18
  it('un dominio que no vale es un 404', () => {
    const pagina = pedir(conPendiente('vt-valido'), 'dominio=No%20Vale&objetivo=O4&desde=corregir');
    expect(pagina.ok).toBe(false);
  });

  // @MATE-10.18
  it('un objetivo que no existe es un 404 con la causa de la aplicación', () => {
    const pagina = pedir(conPendiente('vt-sin-objetivo'), 'dominio=vt-sin-objetivo&objetivo=O99&desde=corregir');
    expect(!pagina.ok && pagina.causa).toBe('objetivo_no_encontrado');
  });

  // @MATE-10.18
  it('sin parámetros es un 404', () => {
    expect(pedir(conPendiente('vt-nada'), '').ok).toBe(false);
  });
});

describe('POST /material/iconos', () => {
  // @MATE-10.19
  it('desde Corregir guarda el icono en la pieza, sin aviso de acción, y vuelve a Corregir', async () => {
    const peticion = conPendiente('vt-post-corregir');
    const destino = await enviar(peticion, {
      dominio: 'vt-post-corregir',
      objetivo: 'O4',
      desde: 'corregir',
      icono: 'i2',
    });
    expect(destino).toBe('/material/corregir?dominio=vt-post-corregir&pieza=O4');
    const cuerpo = cuerpoDe(peticion, 'dominio=vt-post-corregir&objetivo=O4&desde=corregir');
    expect(cuerpo).toContain('type="radio" name="icono" value="i2" checked');
    expect(avisoDeAccion('vt-post-corregir')).toBeUndefined();
  });

  // @MATE-10.19
  it('desde Corregir conserva el nombre y el filtro de la pieza', async () => {
    const peticion = conPendiente('vt-post-filtro');
    const destino = await enviar(peticion, {
      dominio: 'vt-post-filtro',
      objetivo: 'O4',
      desde: 'corregir',
      filtro: 'sin_fuente',
      icono: 'tema-general',
    });
    expect(destino).toBe('/material/corregir?dominio=vt-post-filtro&pieza=O4&filtro=sin_fuente');
    const cuerpo = cuerpoDe(peticion, 'dominio=vt-post-filtro&objetivo=O4');
    expect(cuerpo).toContain('Para «Derivadas».');
  });

  // @MATE-10.19
  it('desde la revisión de nombres guarda el icono de la propuesta y vuelve a la revisión', async () => {
    const peticion = conPropuesta('vt-post-nombres');
    const destino = await enviar(peticion, {
      dominio: 'vt-post-nombres',
      objetivo: 'O1',
      desde: 'nombres',
      icono: 'i2',
    });
    expect(destino).toBe('/material/nombres?dominio=vt-post-nombres&objetivo=O1');
    const cuerpo = cuerpoDe(peticion, 'dominio=vt-post-nombres&objetivo=O1&desde=nombres');
    expect(cuerpo).toContain('type="radio" name="icono" value="i2" checked');
    expect(cuerpo).toContain('Para «Fracciones».');
  });

  // @MATE-10.19
  it('si la aplicación rechaza el icono, no cambia nada y vuelve a «Ver todos» con su origen', async () => {
    const peticion = conPendiente('vt-rechazo-corregir');
    const destino = await enviar(peticion, {
      dominio: 'vt-rechazo-corregir',
      objetivo: 'O4',
      desde: 'corregir',
      filtro: 'sin_fuente',
      icono: 'no-esta-en-el-catalogo',
    });
    expect(destino).toBe('/material/iconos?dominio=vt-rechazo-corregir&objetivo=O4&desde=corregir&filtro=sin_fuente');
    const cuerpo = cuerpoDe(peticion, 'dominio=vt-rechazo-corregir&objetivo=O4&desde=corregir');
    expect(cuerpo).toContain('type="radio" name="icono" value="i1" checked');
  });

  // @MATE-10.19
  it('desde la revisión de nombres, un icono rechazado tampoco cambia nada y vuelve a «Ver todos»', async () => {
    const peticion = conPropuesta('vt-rechazo-nombres');
    const destino = await enviar(peticion, {
      dominio: 'vt-rechazo-nombres',
      objetivo: 'O1',
      desde: 'nombres',
      icono: 'no-esta-en-el-catalogo',
    });
    expect(destino).toBe('/material/iconos?dominio=vt-rechazo-nombres&objetivo=O1&desde=nombres');
    const cuerpo = cuerpoDe(peticion, 'dominio=vt-rechazo-nombres&objetivo=O1&desde=nombres');
    expect(cuerpo).toContain('type="radio" name="icono" value="i1" checked');
  });

  // @MATE-10.19
  it('una pieza que ya no está en el borrador vuelve a «Ver todos», donde la página lo dirá', async () => {
    const destino = await enviar(conPendiente('vt-sin-pieza'), {
      dominio: 'vt-sin-pieza',
      objetivo: 'O99',
      desde: 'corregir',
      icono: 'i2',
    });
    expect(destino).toBe('/material/iconos?dominio=vt-sin-pieza&objetivo=O99&desde=corregir');
  });

  // @MATE-10.19
  it('un dominio que no vale redirige a /material', async () => {
    const destino = await enviar(conPendiente('vt-dominio-valido'), {
      dominio: 'No Vale',
      objetivo: 'O4',
      desde: 'corregir',
      icono: 'i2',
    });
    expect(destino).toBe('/material');
  });
});
