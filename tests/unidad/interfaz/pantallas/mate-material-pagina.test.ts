import { describe, expect, it } from 'vitest';
import { aceptar, rechazar, rechazarElCampo } from '../../../../src/aplicacion/comun/resultado.ts';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { cuerpoDeMaterial, pantalla } from '../../../../src/interfaz/pantallas/mate-material.ts';
import type { VistaDeMaterial } from '../../../../src/interfaz/pantallas/mate-material.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe } from '../../aplicacion/comun/revision-fabricas.ts';
import {
  conCasos,
  DOMINIO_DE_PRUEBA,
  emparejarOtroMovil,
  escribirDominioDePrueba,
  PARAMETROS_DE_PRUEBA,
  peticionSinEmparejar,
} from './peticion-de-prueba.ts';

// `GET /material` (PANT, `pant-pantallas-material`): cómo reúne la vista con los casos de uso de MATE y el modelo de Hoy.
// La página de elegir dominio aún no está hecha (decisión del dueño pendiente): `cuerpoDeElegirDominio` lanza con la
// vista como `cause`, y es lo que se lee aquí para comprobar la vista de esa rama.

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
  // `abrirRevision` lee este umbral de los problemas reservados, que `PARAMETROS_DE_PRUEBA` no trae.
  const parametros = { ...PARAMETROS_DE_PRUEBA, minimo_problemas_reservados: { valor: 1 } };
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => parametros));
  return { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams() };
}

function pedir(peticion: PeticionDePantalla, consulta: string) {
  return pantalla.pagina({ ...peticion, parametros: new URLSearchParams(consulta) });
}

/** La vista con la que `GET /material` llega a la página de elegir dominio, que de momento lanza con ella en `cause`. */
function vistaDeElegirDominio(peticion: PeticionDePantalla, consulta: string): unknown {
  try {
    pedir(peticion, consulta);
  } catch (error) {
    if (error instanceof Error) {
      return error.cause;
    }
  }
  throw new Error('La página de elegir dominio debía lanzar mientras no esté hecha');
}

describe('GET /material?dominio=<dominio>', () => {
  it('es la página de Material, con su título y su pestaña, con el cuerpo de la vista del dominio', () => {
    const peticion = conCasos(peticionReal(), { listarMaterial: () => aceptar(['apuntes.pdf']) });
    const vista: VistaDeMaterial = {
      dominio: 'ficticio',
      dominios: [],
      documentos: ['apuntes.pdf'],
      borrador: SIN_BORRADOR,
    };
    expect(pedir(peticion, 'dominio=ficticio')).toEqual(
      aceptar({ titulo: 'Material', cuerpo: cuerpoDeMaterial(vista), pestana: 'material' }),
    );
  });

  it('pide el material del dominio de la consulta', () => {
    const consultados: string[] = [];
    const peticion = conCasos(peticionReal(), {
      listarMaterial: ({ dominio }) => {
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
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<div id="aviso-del-borrador"></div>');
  });

  it('un rechazo que no es del dominio se devuelve tal cual: el servidor contesta 404', () => {
    const rechazo = rechazar('No se puede listar.');
    expect(pedir(conCasos(peticionReal(), { listarMaterial: () => rechazo }), 'dominio=x')).toBe(rechazo);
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
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<div id="aviso-del-borrador"></div>');
  });

  it('si la revisión rechaza, no hay aviso', () => {
    const peticion = conCasos(peticionReal(), { abrirRevision: () => rechazar('Sin contenido.') });
    const pagina = pedir(peticion, 'dominio=ficticio');
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<div id="aviso-del-borrador"></div>');
  });

  it('con la aplicación de verdad, un borrador guardado con piezas avisa de que hay que revisar', () => {
    const pagina = pedir(peticionReal([], true), 'dominio=conborrador');
    expect(pagina.ok && pagina.valor.cuerpo).toContain('<p>Tiene piezas pendientes de revisar.</p>');
  });
});

describe('GET /material sin un dominio que valga', () => {
  const SIN_DOMINIO = { dominios: ['ficticio', 'otro'], documentos: [], borrador: SIN_BORRADOR };

  it('sin dominio es la vista de elegir, con los dominios del índice de Hoy', () => {
    expect(vistaDeElegirDominio(peticionReal(['ficticio', 'otro']), '')).toEqual(SIN_DOMINIO);
  });

  it('con un dominio que no vale, la misma vista con el motivo en errorDelDominio, no un 404', () => {
    const vista = vistaDeElegirDominio(peticionReal(['ficticio', 'otro']), 'dominio=../x');
    expect(vista).toEqual({
      ...SIN_DOMINIO,
      errorDelDominio:
        'El nombre del dominio solo puede llevar letras minúsculas sin tilde, números, «_» y «-», y empezar por una letra o un número.',
    });
  });

  it('el campo de un rechazo de listarMaterial decide: con campo dominio es el motivo de la vista', () => {
    const peticion = conCasos(peticionReal(), { listarMaterial: () => rechazarElCampo('dominio', 'No vale.') });
    expect(vistaDeElegirDominio(peticion, 'dominio=x')).toMatchObject({ errorDelDominio: 'No vale.' });
  });

  it('si Hoy rechaza (dispositivo sin emparejar), no hay dominios que elegir', () => {
    expect(vistaDeElegirDominio(peticionSinEmparejar(), '')).toEqual({ ...SIN_DOMINIO, dominios: [] });
  });
});
