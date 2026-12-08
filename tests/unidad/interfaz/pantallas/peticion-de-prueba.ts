// Una petición de pantalla con la aplicación de verdad, en memoria y con un móvil ya emparejado. No es un
// fichero de tests: vitest solo recoge los *.test.ts.
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ItemContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { Ficheros, ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { BorradorDominio } from '../../../../src/aplicacion/mate/mesa.ts';
import type { ModeloDePantalla } from '../../../../src/aplicacion/pant/pantallas.ts';
import type {
  ArchivoSubido,
  Pagina,
  PantallaWeb,
  PeticionDePantalla,
} from '../../../../src/interfaz/render/pantalla-web.ts';
import { dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo, REGLAS_DE_PRUEBA } from '../../aplicacion/comun/revision-fabricas.ts';

/** El dominio que tiene la aplicación de las pruebas: un objetivo, `O1`, y los ítems de `ITEMS_DE_PRUEBA`. */
export const DOMINIO_DE_PRUEBA = 'ficticio';

/**
 * I1 e I2 son del diagnóstico; I3, no. Todos con las opciones «a» (la correcta) y «b» y el feedback «Feedback»: lo
 * que escriben las pruebas de las sesiones de `tests/unidad/aplicacion/pant/pantallas-practica.test.ts`.
 */
export const ITEMS_DE_PRUEBA: readonly ItemContenido[] = [
  { ...item('I1'), diagnostico: true },
  { ...item('I2'), diagnostico: true },
  item('I3'),
];

/** Los valores de `config/parametros/` que usan las sesiones: un solo ítem entre un intento y su reintento. */
export const PARAMETROS_DE_PRUEBA: ParametrosJson = {
  umbral_dominio: { valor: 0.85 },
  items_entre_intento_y_reintento: { valor: 1 },
  aciertos_para_cerrar_item_en_sesion: { valor: 1 },
  tolerancia_numerica_relativa: { valor: 0.01 },
  // El del bucle semanal: `abrirSesion` lo lee al empezar una sesión de práctica.
  periodicidad_bucle_dias: { valor: 7 },
  // Los de los temas, de `config/parametros/`: guardar un tema personal los lee.
  contraste_minimo_texto: { valor: 4.5 },
  contraste_minimo_foco_y_bordes: { valor: 3 },
  distancia_minima_daltonismo: { valor: 8 },
  tamano_maximo_fichero_tema_bytes: { valor: 4096 },
  maximo_temas_personales: { valor: 12 },
  // El de la Revisión, que lee al abrirse: también un dominio nuevo, sin nada aprobado, la abre desde Material.
  minimo_problemas_reservados: { valor: 1 },
  // Los del nombre y el icono de un objetivo: corregir y aprobar una pieza del borrador los leen.
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_PRUEBA.maximo },
  catalogo_iconos_objetivo: { valor: REGLAS_DE_PRUEBA.catalogo },
};

/** Escribe en `ficheros` el dominio de las pruebas, con esos ítems; o el dominio `dominio`, con los mismos ítems. */
export function escribirDominioDePrueba(
  ficheros: Ficheros,
  items: readonly ItemContenido[] = ITEMS_DE_PRUEBA,
  dominio = DOMINIO_DE_PRUEBA,
): void {
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1')], items: [...items] }), dominio);
}

/**
 * Lo que recibe una pantalla del servidor: `parametros` es la consulta de un `GET` o el cuerpo de un `POST`. La
 * aplicación es la de verdad, con el dominio `DOMINIO_DE_PRUEBA` y los `items` dados, y con los `otrosDominios`
 * que se pidan, cada uno con esos mismos ítems.
 */
export function peticionEmparejada(
  parametros = '',
  items: readonly ItemContenido[] = ITEMS_DE_PRUEBA,
  otrosDominios: readonly string[] = [],
): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  for (const dominio of [DOMINIO_DE_PRUEBA, ...otrosDominios]) {
    escribirDominioDePrueba(ficheros, items, dominio);
  }
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => PARAMETROS_DE_PRUEBA));
  return { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams(parametros) };
}

/** Empareja un móvil más en `aplicacion`, como lo haría el QR, y devuelve su token. */
export function emparejarOtroMovil(aplicacion: Aplicacion): string {
  const clave = aplicacion.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
  const emparejado = aplicacion.emparejar({ clave });
  if (!emparejado.ok) {
    throw new Error('No se pudo emparejar el móvil de prueba');
  }
  return emparejado.valor.dispositivo;
}

/** Una petición de un dispositivo que no está emparejado: la aplicación la rechaza. */
export function peticionSinEmparejar(): PeticionDePantalla {
  return { ...peticionEmparejada(), dispositivo: 'desconocido' };
}

/** La misma petición, con una aplicación cuyo `abrirPantalla` devuelve siempre `modelo`, sea de la pantalla que sea. */
export function conModelo(peticion: PeticionDePantalla, modelo: ModeloDePantalla): PeticionDePantalla {
  return { ...peticion, aplicacion: { ...peticion.aplicacion, abrirPantalla: () => aceptar(modelo) } };
}

/** La misma petición con algunos casos de uso de la aplicación cambiados: la prueba decide qué devuelve cada uno. */
export function conCasos(peticion: PeticionDePantalla, casos: Partial<Aplicacion>): PeticionDePantalla {
  return { ...peticion, aplicacion: { ...peticion.aplicacion, ...casos } };
}

/**
 * La misma petición como el `POST` de un formulario: sus campos y, si los hay, los ficheros de un `multipart`. Cada
 * campo admite un fichero suelto o una lista; se guardan siempre como lista, igual que el servidor.
 */
export function conFormulario(
  peticion: PeticionDePantalla,
  campos: Readonly<Record<string, string>>,
  archivos?: Readonly<Record<string, ArchivoSubido | readonly ArchivoSubido[]>>,
): PeticionDePantalla {
  const parametros = new URLSearchParams(campos);
  if (archivos === undefined) {
    return { ...peticion, parametros };
  }
  const listas = Object.entries(archivos).map(([campo, valor]): [string, readonly ArchivoSubido[]] => [
    campo,
    esLista(valor) ? valor : [valor],
  ]);
  return { ...peticion, parametros, archivos: new Map(listas) };
}

/** Si el valor de un campo de ficheros es una lista y no un fichero suelto. */
function esLista(valor: ArchivoSubido | readonly ArchivoSubido[]): valor is readonly ArchivoSubido[] {
  return Array.isArray(valor);
}

/** Corre la acción `POST` de `ruta` de la pantalla y devuelve adónde redirige; falla si la pantalla no tiene esa acción. */
export async function enviarAccion(pantalla: PantallaWeb, ruta: string, peticion: PeticionDePantalla): Promise<string> {
  const accion = pantalla.acciones?.[ruta];
  if (accion === undefined) {
    throw new Error(`La pantalla ${pantalla.ruta} no tiene la acción ${ruta}`);
  }
  return await accion(peticion);
}

/**
 * La página de una pantalla que no espera a la aplicación (todas menos Ajustes): falla si devuelve una promesa, para que
 * un test síncrono no dé por buena una página sin mirarla.
 */
export function paginaSincrona(pantalla: PantallaWeb, peticion: PeticionDePantalla): Resultado<Pagina> {
  const pagina = pantalla.pagina(peticion);
  if (pagina instanceof Promise) {
    throw new Error(`La pantalla ${pantalla.ruta} espera a la aplicación: pídela con await pantalla.pagina(...)`);
  }
  return pagina;
}

/** El cuerpo de la página de la pantalla para `GET <ruta>?dominio=<dominio>`; falla si la pantalla la rechaza. */
export function cuerpoDelDominio(pantalla: PantallaWeb, peticion: PeticionDePantalla, dominio: string): string {
  const pagina = paginaSincrona(pantalla, { ...peticion, parametros: new URLSearchParams({ dominio }) });
  if (!pagina.ok) {
    throw new Error(pagina.motivo);
  }
  return pagina.valor.cuerpo;
}

/** Una aplicación de verdad sobre estos ficheros y un móvil emparejado; sus parámetros llevan el mínimo de reservados que lee la Revisión. */
export function peticionConFicheros(ficheros: Ficheros): PeticionDePantalla {
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => PARAMETROS_DE_PRUEBA));
  return { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams() };
}

/** Una aplicación de verdad con este borrador en `dominio` (y O1 aprobado, del que cuelgan sus ítems) y un móvil emparejado. */
export function peticionConBorrador(dominio: string, borrador: Partial<BorradorDominio>): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe(borrador, { objetivos: [objetivo('O1')] }), dominio);
  return peticionConFicheros(ficheros);
}

/** Cómo se pide la página de una pantalla en los tests: `pedir` da el resultado entero y `cuerpoDe`, el cuerpo (falla si rechaza). */
export function paginasDe(pantalla: PantallaWeb): {
  readonly pedir: (peticion: PeticionDePantalla, consulta: string) => Resultado<Pagina>;
  readonly cuerpoDe: (peticion: PeticionDePantalla, consulta: string) => string;
} {
  const pedir = (peticion: PeticionDePantalla, consulta: string): Resultado<Pagina> =>
    paginaSincrona(pantalla, { ...peticion, parametros: new URLSearchParams(consulta) });
  return {
    pedir,
    cuerpoDe: (peticion, consulta) => {
      const pagina = pedir(peticion, consulta);
      if (!pagina.ok) {
        throw new Error(pagina.motivo);
      }
      return pagina.valor.cuerpo;
    },
  };
}
