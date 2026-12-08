import { afterEach, describe, expect, it } from 'vitest';
import { aceptar, rechazar, rechazarElCampo } from '../../../../src/aplicacion/comun/resultado.ts';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { cuerpoDeMaterial, pantalla } from '../../../../src/interfaz/pantallas/mate-material.ts';
import { apuntarElAvisoDeSubida, gastarElAvisoDeSubida } from '../../../../src/interfaz/pantallas/material/anadidos.ts';
import type { VistaDeMaterial } from '../../../../src/interfaz/pantallas/material/vista.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe } from '../../aplicacion/comun/revision-fabricas.ts';
import {
  conCasos,
  DOMINIO_DE_PRUEBA,
  escribirDominioDePrueba,
  paginaSincrona,
  peticionConFicheros,
  peticionSinEmparejar,
} from './peticion-de-prueba.ts';

// `GET /material` (PANT, `pant-pantallas-material`): cómo reúne la vista con los casos de uso de MATE y el modelo de Hoy.
// Sin un dominio que valga, la página es la de elegir dominio: aquí se compara con `cuerpoDeMaterial` de la vista que
// debía reunir. El HTML de esa página se prueba en `mate-material-elegir-dominio.test.ts`.

const SIN_BORRADOR = { estado: 'ninguno' } as const;

/** Una aplicación de verdad con `dominios` en el índice de Hoy, cada uno con contenido, y un móvil emparejado. */
function peticionReal(dominios: readonly string[] = [DOMINIO_DE_PRUEBA], conBorrador = false): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  for (const dominio of dominios) {
    escribirDominioDePrueba(ficheros, undefined, dominio);
    apuntarDominio(ficheros, dominio);
  }
  if (conBorrador) {
    escribirMesa(ficheros, mesaDe({ items: [item('I7')] }), 'conborrador');
  }
  return peticionConFicheros(ficheros);
}

function pedir(peticion: PeticionDePantalla, consulta: string) {
  return paginaSincrona(pantalla, { ...peticion, parametros: new URLSearchParams(consulta) });
}

/** La página de `GET /material` sin dominio que valga, tal como la sirve la pantalla: `cuerpoDeMaterial` de su vista. */
function paginaDeElegir(vista: Partial<VistaDeMaterial>) {
  // Los dominios de prueba no han terminado el diagnóstico: de cada uno, la página dice cuándo se podrá descargar.
  const descargas = new Map((vista.dominios ?? []).map((dominio) => [dominio, 'tras_el_diagnostico' as const]));
  const completa: VistaDeMaterial = { dominios: [], documentos: [], borrador: SIN_BORRADOR, descargas, ...vista };
  return aceptar({ titulo: 'Material', cuerpo: cuerpoDeMaterial(completa), pestana: 'material' });
}

describe('GET /material?dominio=<dominio>', () => {
  it('es la página de Material, con su título y su pestaña, con el cuerpo de la vista del dominio', () => {
    const peticion = conCasos(peticionReal(), { documentosDeMaterial: () => aceptar([{ documento: 'apuntes.pdf' }]) });
    const vista: VistaDeMaterial = {
      dominio: 'ficticio',
      dominios: [],
      documentos: [{ documento: 'apuntes.pdf' }],
      borrador: SIN_BORRADOR,
      // El objetivo de prueba no tiene nombre ni icono: la fila de los nombres sale, sin marca (MATE-10.14).
      apartados: [{ titulo: 'Nombres e iconos de los objetivos', marca: '' }],
    };
    expect(pedir(peticion, 'dominio=ficticio')).toEqual(
      aceptar({ titulo: 'Material', cuerpo: cuerpoDeMaterial(vista), pestana: 'material' }),
    );
  });

  it('pide el material del dominio de la consulta', () => {
    const consultados: string[] = [];
    const peticion = conCasos(peticionReal(), {
      documentosDeMaterial: ({ dominio }) => {
        consultados.push(dominio);
        return aceptar([]);
      },
    });
    pedir(peticion, 'dominio=otro-dominio');
    expect(consultados).toEqual(['otro-dominio']);
  });

  it('con la aplicación de verdad y un dominio sin material, dice que no hay material ni borrador', () => {
    const pagina = pedir(peticionReal(), `dominio=${DOMINIO_DE_PRUEBA}`);
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<p>Aún no hay material de este dominio.</p>');
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<div id="aviso-del-borrador" role="status"></div>');
  });

  it('un rechazo que no es del dominio se devuelve tal cual: el servidor contesta 404', () => {
    const rechazo = rechazar('No se puede listar.');
    expect(pedir(conCasos(peticionReal(), { documentosDeMaterial: () => rechazo }), 'dominio=x')).toBe(rechazo);
  });
});

describe('el aviso del borrador de la página', () => {
  const piezas = [{ id: 'I1', tipo: 'item', marcas: [], reservado: false }] as const;
  const conRevision = (grupos: readonly { readonly piezas: readonly (typeof piezas)[number][] }[]) =>
    conCasos(peticionReal(), { abrirRevision: () => aceptar({ grupos, avisos: [] }) });

  it('con piezas pendientes en algún grupo, avisa de que hay que revisar', () => {
    const pagina = pedir(conRevision([{ piezas: [] }, { piezas }]), 'dominio=ficticio');
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<p>Tiene piezas pendientes de revisar.</p>');
  });

  it.each([
    ['sin grupos', []],
    ['con grupos sin piezas', [{ piezas: [] }]],
  ])('%s, no hay aviso', (_caso, grupos) => {
    const pagina = pedir(conRevision(grupos), 'dominio=ficticio');
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<div id="aviso-del-borrador" role="status"></div>');
  });

  it('si la revisión rechaza, no hay aviso', () => {
    const peticion = conCasos(peticionReal(), { abrirRevision: () => rechazar('Sin contenido.') });
    const pagina = pedir(peticion, 'dominio=ficticio');
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<div id="aviso-del-borrador" role="status"></div>');
  });

  it('con la aplicación de verdad, un borrador guardado con piezas avisa de que hay que revisar', () => {
    const pagina = pedir(peticionReal([], true), 'dominio=conborrador');
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<p>Tiene piezas pendientes de revisar.</p>');
  });
});

describe('GET /material sin un dominio que valga', () => {
  const MOTIVO =
    'El nombre del dominio solo puede llevar letras minúsculas sin tilde, números, «_» y «-», y empezar por una letra o un número.';

  it('sin dominio es la página de elegir, con los dominios del índice de Hoy', () => {
    const pagina = pedir(peticionReal(['ficticio', 'otro']), '');
    expect(pagina).toEqual(paginaDeElegir({ dominios: ['ficticio', 'otro'] }));
    expect(pagina.ok && pagina.valor.cuerpo).toContain(
      '<li><a href="/material?dominio=ficticio">ficticio</a><p class="descargas">',
    );
    expect(pagina.ok && pagina.valor.cuerpo).toContain(
      '<li><a href="/material?dominio=otro">otro</a><p class="descargas">',
    );
  });

  it('con un dominio que no vale, la misma página con el motivo en el campo, no un 404', () => {
    const pagina = pedir(peticionReal(['ficticio', 'otro']), 'dominio=../x');
    expect(pagina).toEqual(paginaDeElegir({ dominios: ['ficticio', 'otro'], errorDelDominio: MOTIVO }));
    expect(pagina.ok && pagina.valor.cuerpo).toContain(`<p class="campo__error" id="error-dominio">${MOTIVO}</p>`);
  });

  it('el campo de un rechazo de documentosDeMaterial decide: con campo dominio es el motivo de la página', () => {
    const peticion = conCasos(peticionReal(), { documentosDeMaterial: () => rechazarElCampo('dominio', 'No vale.') });
    const pagina = pedir(peticion, 'dominio=x');
    expect(pagina).toEqual(paginaDeElegir({ dominios: [DOMINIO_DE_PRUEBA], errorDelDominio: 'No vale.' }));
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<p class="campo__error" id="error-dominio">No vale.</p>');
  });

  it('si Hoy rechaza (dispositivo sin emparejar), no hay dominios que elegir', () => {
    const pagina = pedir(peticionSinEmparejar(), '');
    expect(pagina).toEqual(paginaDeElegir({ dominios: [] }));
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<p>Aún no hay ningún dominio con contenido aprobado.</p>');
  });
});

describe('el aviso de una subida que no añadió nada', () => {
  const AVISO = 'No se ha añadido nada: la subida pasa de 200 MB. Sube menos ficheros cada vez.';

  // El aviso es de todo el módulo: lo que una prueba deje sin gastar saldría en la siguiente.
  afterEach(() => {
    gastarElAvisoDeSubida();
  });

  it('GET /material sin dominio lo enseña, y una sola vez', () => {
    apuntarElAvisoDeSubida(AVISO);
    const peticion = peticionReal(['ficticio']);
    expect(pedir(peticion, '')).toEqual(paginaDeElegir({ dominios: ['ficticio'], avisoDeSubida: AVISO }));
    const primera = pedir(peticion, '');
    expect(primera.ok && primera.valor.cuerpo).not.toContain('aviso-de-subida');
  });

  it('con el aviso, la página lo dice en un bloque con su id', () => {
    apuntarElAvisoDeSubida(AVISO);
    const pagina = pedir(peticionReal(), '');
    expect(pagina.ok && pagina.valor.cuerpo).toContain(
      `<div class="bloque bloque--limon" id="aviso-de-subida" role="status" tabindex="-1"><p>${AVISO}</p></div>`,
    );
  });

  it('GET /material con dominio no lo toca: sigue ahí para la página sin dominio', () => {
    apuntarElAvisoDeSubida(AVISO);
    const peticion = peticionReal();
    const delDominio = pedir(peticion, `dominio=${DOMINIO_DE_PRUEBA}`);
    expect(delDominio.ok && delDominio.valor.cuerpo).not.toContain('aviso-de-subida');
    const sinDominio = pedir(peticion, '');
    expect(sinDominio.ok && sinDominio.valor.cuerpo).toContain('aviso-de-subida');
  });

  it('con un dominio que no vale tampoco lo gasta', () => {
    apuntarElAvisoDeSubida(AVISO);
    pedir(peticionReal(), 'dominio=../x');
    expect(gastarElAvisoDeSubida()).toBe(AVISO);
  });
});
