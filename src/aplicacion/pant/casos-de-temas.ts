import { calcularColores } from '../../dominio/pant/calculo-de-tema.ts';
import { comprobarTema, type Umbrales } from '../../dominio/pant/comprobacion-de-tema.ts';
import { proponerColores } from '../../dominio/pant/propuesta-de-color.ts';
import { borradorDeFabrica, BLOQUES, esTemaBase, MODOS } from '../../dominio/pant/temas-de-fabrica.ts';
import type { Dependencias } from '../comun/dependencias.ts';
import type { Entorno } from '../comun/estado.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import { aceptar, rechazarElCampo, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import { leerBorrador } from './borrador-de-tema.ts';
import { codificarFicheroDeTema, decodificarFicheroDeTema } from './fichero-de-tema.ts';
import { nombreDeFicheroSeguro, rechazoDeNombre } from './nombre-de-tema.ts';
import { leerTemaElegido, selectorDeTema, temaPersonalVisible, temaVisibleDe } from './selector-de-tema.ts';
import {
  guardarTemasGuardados,
  leerTemasGuardados,
  TEMAS_POR_DEFECTO,
  type TemaPersonalGuardado,
  type TemasGuardados,
} from './temas-guardados.ts';
import type {
  BorradorDeTema,
  CasosDeTemas,
  EditorDeTema,
  FicheroDeTema,
  LecturaDeFichero,
  RevisionDeTema,
  SelectorDeTema,
  TemaVisible,
} from './temas.ts';

/** Lo que los casos de los temas necesitan de las dependencias: los ficheros de preferencias y los parámetros. */
type Acceso = Pick<Dependencias, 'ficheros' | 'leerParametros'>;

/** Un rechazo de la lectura de un fichero: lo que no es `ok` de `LecturaDeFichero`. */
type LecturaRechazada = Extract<LecturaDeFichero, { readonly ok: false }>;

/** El nombre de la vista previa de un borrador: todavía no tiene el que le dará la persona al guardarlo. */
const NOMBRE_DE_LA_VISTA_PREVIA = 'Vista previa';

// --- Lo que se lee de `config/parametros/` -------------------------------------------------------

function umbralesDe(acceso: Acceso): Umbrales {
  const parametros = acceso.leerParametros();
  return {
    texto: parametroNumerico(parametros, 'contraste_minimo_texto'),
    control: parametroNumerico(parametros, 'contraste_minimo_foco_y_bordes'),
    distancia: parametroNumerico(parametros, 'distancia_minima_daltonismo'),
  };
}

function maximoDeTemas(acceso: Acceso): number {
  return parametroNumerico(acceso.leerParametros(), 'maximo_temas_personales');
}

// --- Buscar un tema personal ---------------------------------------------------------------------

function noEncontrado(nombre: string): Resultado<never> {
  return rechazarPorCausa('tema_no_encontrado', `No hay ningún tema personal llamado «${nombre}».`);
}

function personalLlamado(temas: TemasGuardados, nombre: string): TemaPersonalGuardado | undefined {
  return temas.personales.find((personal) => personal.nombre === nombre);
}

/** El tema personal que se va a borrar, renombrar o exportar: los de fábrica (PANT-8.5) y los que no existen se rechazan. */
function personalAlQueSeActua(temas: TemasGuardados, nombre: string): Resultado<TemaPersonalGuardado> {
  if (esTemaBase(nombre)) {
    return rechazarPorCausa(
      'tema_base',
      `«${nombre}» es un tema de fábrica: no se borra, ni se renombra, ni se exporta.`,
    );
  }
  const personal = personalLlamado(temas, nombre);
  return personal === undefined ? noEncontrado(nombre) : aceptar(personal);
}

/**
 * Los temas con `nuevo` en lugar del personal llamado `viejo`, en su misma posición. Si `viejo` era el elegido, el elegido pasa
 * a llamarse como `nuevo`: guardar o renombrar el tema que se usa no cambia de tema.
 */
function conElTemaCambiado(temas: TemasGuardados, viejo: string, nuevo: TemaPersonalGuardado): TemasGuardados {
  return {
    elegido: temas.elegido === viejo ? nuevo.nombre : temas.elegido,
    personales: temas.personales.map((personal) => (personal.nombre === viejo ? nuevo : personal)),
  };
}

// --- El editor y la vista previa -----------------------------------------------------------------

function editorDe(borrador: BorradorDeTema): EditorDeTema {
  return {
    borrador,
    camposEditables: ['fondo', 'acento', ...BLOQUES.map((bloque) => `bloque-${bloque}` as const)],
    modosDeLaVistaPrevia: MODOS,
    pideConfirmarAlSalir: false,
  };
}

/** La vista previa y la comprobación de un borrador que ya se sabe bien formado. */
function revisionDe(acceso: Acceso, borrador: BorradorDeTema): RevisionDeTema {
  const colores = calcularColores(borrador);
  const umbrales = umbralesDe(acceso);
  const avisos = comprobarTema(colores, umbrales);
  return {
    vistaPrevia: { nombre: NOMBRE_DE_LA_VISTA_PREVIA, base: borrador.base, personal: true, colores },
    avisos,
    propuestas: proponerColores(borrador, colores, umbrales.texto),
    puedeGuardarse: avisos.length === 0,
  };
}

function revisar(acceso: Acceso, borrador: BorradorDeTema): Resultado<RevisionDeTema> {
  const leido = leerBorrador(borrador);
  return leido.ok ? aceptar(revisionDe(acceso, leido.valor)) : rechazarElCampo(leido.campo, leido.motivo);
}

// --- Guardar -------------------------------------------------------------------------------------

/** Lo que pide guardar un tema personal, con el nombre ya sin espacios al principio ni al final. */
interface PeticionDeGuardado {
  readonly nombre: string;
  readonly borrador: BorradorDeTema;
  readonly reemplaza?: string | undefined;
}

/**
 * Lo que rechaza un guardado antes de mirar los colores, en este orden: el tema que se reemplaza no existe, `sin_nombre`,
 * `nombre_repetido` y `maximo_de_temas` (solo un tema nuevo: reemplazar no añade ninguno).
 */
function rechazoDeGuardado(
  temas: TemasGuardados,
  pedido: PeticionDeGuardado,
  maximo: number,
): Resultado<never> | undefined {
  const { nombre, reemplaza } = pedido;
  if (reemplaza !== undefined && personalLlamado(temas, reemplaza) === undefined) {
    return noEncontrado(reemplaza);
  }
  const rechazoDelNombre = rechazoDeNombre(temas, nombre, reemplaza);
  if (rechazoDelNombre !== undefined) {
    return rechazoDelNombre;
  }
  return reemplaza === undefined && temas.personales.length >= maximo
    ? rechazarPorCausa(
        'maximo_de_temas',
        `Ya hay ${String(maximo)} temas personales, el máximo: borra alguno para guardar otro.`,
      )
    : undefined;
}

function guardar(acceso: Acceso, peticion: PeticionDeGuardado): Resultado<TemaVisible> {
  const temas = leerTemasGuardados(acceso.ficheros);
  const pedido = { ...peticion, nombre: peticion.nombre.trim() };
  const rechazo = rechazoDeGuardado(temas, pedido, maximoDeTemas(acceso));
  if (rechazo !== undefined) {
    return rechazo;
  }
  const leido = leerBorrador(pedido.borrador);
  if (!leido.ok) {
    return rechazarElCampo(leido.campo, leido.motivo);
  }
  const { avisos } = revisionDe(acceso, leido.valor);
  if (avisos.length > 0) {
    return rechazarPorCausa(
      'no_se_lee',
      `Todavía no se puede guardar: la comprobación de los colores tiene ${String(avisos.length)} avisos por corregir.`,
    );
  }
  const nuevo = { nombre: pedido.nombre, borrador: leido.valor };
  guardarTemasGuardados(
    acceso.ficheros,
    pedido.reemplaza === undefined
      ? { ...temas, personales: [...temas.personales, nuevo] }
      : conElTemaCambiado(temas, pedido.reemplaza, nuevo),
  );
  return aceptar(temaPersonalVisible(nuevo));
}

// --- Elegir, renombrar, borrar y exportar --------------------------------------------------------

function elegir(acceso: Acceso, nombre: string): Resultado<TemaVisible> {
  const temas = leerTemasGuardados(acceso.ficheros);
  const tema = temaVisibleDe(temas, nombre);
  if (tema === undefined) {
    return rechazarPorCausa('tema_no_encontrado', `No hay ningún tema llamado «${nombre}».`);
  }
  guardarTemasGuardados(acceso.ficheros, { ...temas, elegido: nombre });
  return aceptar(tema);
}

function renombrar(acceso: Acceso, nombre: string, nuevoNombre: string): Resultado<TemaVisible> {
  const temas = leerTemasGuardados(acceso.ficheros);
  const personal = personalAlQueSeActua(temas, nombre);
  if (!personal.ok) {
    return personal;
  }
  const nuevo = nuevoNombre.trim();
  const rechazo = rechazoDeNombre(temas, nuevo, nombre);
  if (rechazo !== undefined) {
    return rechazo;
  }
  const renombrado = { nombre: nuevo, borrador: personal.valor.borrador };
  guardarTemasGuardados(acceso.ficheros, conElTemaCambiado(temas, nombre, renombrado));
  return aceptar(temaPersonalVisible(renombrado));
}

function borrar(acceso: Acceso, nombre: string): Resultado<SelectorDeTema> {
  const temas = leerTemasGuardados(acceso.ficheros);
  const personal = personalAlQueSeActua(temas, nombre);
  if (!personal.ok) {
    return personal;
  }
  const quedan: TemasGuardados = {
    // El modo no se toca: vive en otras claves de `preferencias.json`.
    elegido: temas.elegido === nombre ? TEMAS_POR_DEFECTO.elegido : temas.elegido,
    personales: temas.personales.filter((otro) => otro.nombre !== nombre),
  };
  guardarTemasGuardados(acceso.ficheros, quedan);
  return aceptar(selectorDeTema(quedan));
}

function exportar(acceso: Acceso, nombre: string): Resultado<FicheroDeTema> {
  const personal = personalAlQueSeActua(leerTemasGuardados(acceso.ficheros), nombre);
  return personal.ok
    ? aceptar({
        nombreDeFichero: nombreDeFicheroSeguro(nombre),
        bytes: codificarFicheroDeTema(nombre, personal.valor.borrador),
      })
    : personal;
}

// --- Importar ------------------------------------------------------------------------------------

function lecturaRechazada(causa: LecturaRechazada['causa'], motivo: string, avisos: LecturaRechazada['avisos']) {
  return { ok: false, causa, motivo, avisos } as const;
}

/**
 * Lee un fichero sin guardar nada. Rechaza, en este orden: `fichero_demasiado_grande` y `fichero_no_valido` (los de
 * `decodificarFicheroDeTema`), `maximo_de_temas` y `no_se_lee`, este con los avisos y sin propuestas (PANT-7.5).
 */
function leerFichero(acceso: Acceso, bytes: Uint8Array): LecturaDeFichero {
  const tamanoMaximo = parametroNumerico(acceso.leerParametros(), 'tamano_maximo_fichero_tema_bytes');
  const leido = decodificarFicheroDeTema(bytes, tamanoMaximo);
  if (!leido.ok) {
    return lecturaRechazada(leido.causa, leido.motivo, []);
  }
  const maximo = maximoDeTemas(acceso);
  if (leerTemasGuardados(acceso.ficheros).personales.length >= maximo) {
    return lecturaRechazada(
      'maximo_de_temas',
      `Ya hay ${String(maximo)} temas personales, el máximo: borra alguno para importar otro.`,
      [],
    );
  }
  const { avisos } = revisionDe(acceso, leido.borrador);
  if (avisos.length > 0) {
    return lecturaRechazada(
      'no_se_lee',
      `El tema del fichero no se lee bien: ${String(avisos.length)} avisos.`,
      avisos,
    );
  }
  return { ok: true, valor: { nombre: leido.nombre, borrador: leido.borrador } };
}

/** Los casos de los temas (PANT-4 a PANT-8). */
export const crearCasosDeTemas: (entorno: Entorno) => CasosDeTemas = (entorno) => {
  const acceso = entorno.dependencias;

  return {
    consultarTemaElegido: () => leerTemaElegido(acceso.ficheros),
    elegirTema: ({ nombre }) => elegir(acceso, nombre),
    empezarTemaPersonal: ({ base }) =>
      esTemaBase(base)
        ? aceptar(editorDe(borradorDeFabrica(base)))
        : rechazarElCampo('base', 'La base tiene que ser uno de los temas de fábrica: Base, Mar, Arcilla o Prado.'),
    editarTemaPersonal: ({ nombre }) => {
      const personal = personalLlamado(leerTemasGuardados(acceso.ficheros), nombre);
      return personal === undefined ? noEncontrado(nombre) : aceptar(editorDe(personal.borrador));
    },
    revisarTemaPersonal: (borrador) => revisar(acceso, borrador),
    guardarTemaPersonal: (peticion) => guardar(acceso, peticion),
    renombrarTemaPersonal: ({ nombre, nuevoNombre }) => renombrar(acceso, nombre, nuevoNombre),
    borrarTemaPersonal: ({ nombre }) => borrar(acceso, nombre),
    exportarTemaPersonal: ({ nombre }) => exportar(acceso, nombre),
    leerFicheroDeTema: ({ bytes }) => leerFichero(acceso, bytes),
  };
};
