import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { comprobarExamen, type ContextoDelExamen, type Falta } from '../../dominio/tare/examen-final.ts';
import { enDominio, type Entorno, type Situacion } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type {
  Ficheros,
  IaDeExamenes,
  LecturaDelDocumento,
  ModeloReconocido,
  PeticionDeExamen,
} from '../comun/puertos.ts';
import { aceptar, rechazar, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import { CAUSA_SIN_IA } from '../mate/material.ts';
import { documentosDelMaterial, lecturaDelDocumento } from '../mate/material-guardado.ts';
import {
  entregarSiSeAcabo,
  presentar,
  todosDominados,
  type FaltaPresentada,
  type ResultadoDeEmpezar,
} from './examen-final.ts';
import { soloElDia } from './formato-de-datos.ts';

// Empezar el «Examen final»: la IA reconoce los exámenes del material, escribe el examen con ellos de modelo (o
// con los que busque en internet, si no hay ninguno), y la aplicación lo comprueba antes de presentarlo (TARE-2.3
// a TARE-2.9, TARE-3.3). Las preguntas no pasan por el borrador ni por la revisión del material (TARE-2.6).

/**
 * En este orden:
 * 1. Rechaza, como `enDominio`, un dominio que no existe; entrega el examen en curso si se acabó su tiempo
 *    (`entregarSiSeAcabo`).
 * 2. Rechaza si no `todosDominados` (el examen aparece al dominarlos), si hay un examen en curso o si hay uno por
 *    corregir (`porCorregir`).
 * 3. Rechaza con `causa` `sin_ia` si `leerIaDeExamenes` falta o da `undefined`.
 * 4. Lee los documentos del material (`documentosDelMaterial` y `lecturaDelDocumento`; los que no se pueden leer se
 *    saltan) y, si hay alguno, pide a la IA que reconozca cuáles son exámenes (`reconocerExamenes`).
 * 5. Pide el examen (`escribirExamen`) con los objetivos (id e instrucción) en el orden del contenido, los
 *    modelos reconocidos y la lectura de cada uno (`documentosDeLosModelos`), `puedeBuscarEnInternet` solo si no hay ninguno, y como `enunciadosVistos` los de los ítems
 *    del contenido y luego los de las preguntas de los exámenes entregados.
 * 6. Si la IA da `null` (no encontró modelos en internet): no presentado, con la falta `sin_modelos` y la oferta
 *    `subir_examen_al_material` (TARE-2.5).
 * 7. Lo comprueba con `comprobarExamen` (los mismos enunciados, separados en los del contenido y los de los
 *    exámenes; a estos últimos, con la fecha en que se entregó su examen, `entregadoEn`, que la IA no recibe). Con
 *    faltas: no presentado, con ellas y la oferta `pedirlo_otra_vez` (TARE-2.7, TARE-3.3). Cada falta lleva sus
 *    números (`abiertas`, `minimo` y `maximo` en `abiertas_fuera_de_proporcion`) y, en
 *    `repite_enunciado_de_examen_anterior`, `examenDel`: el día AAAA-MM-DD (UTC) del examen más reciente con ese
 *    enunciado (`soloElDia`).
 * 8. Si no, empieza el examen con la hora del reloj y lo presenta (`presentar`, sin respuestas).
 * Si la IA rechaza su promesa, la promesa de este caso se rechaza con el mismo error, sin cambiar nada: la pantalla
 * dice el motivo, como en la redacción del material.
 */
export function empezarExamenFinal(
  entorno: Entorno,
  peticion: PeticionDominio,
): Promise<Resultado<ResultadoDeEmpezar>> {
  const puede = quienPuedeEmpezar(entorno, peticion.dominio);
  return puede.ok ? pedirYPresentar(entorno, puede.valor) : Promise.resolve(puede);
}

const MOTIVO_SIN_IA = 'Para escribir el examen final hay que configurar una IA en Ajustes.';
const MOTIVO_SIN_TODOS_DOMINADOS = 'El examen final aparece al dominar todos los objetivos del dominio.';
const MOTIVO_YA_EN_CURSO = 'Ya hay un examen final en curso: termínalo antes de empezar otro.';
const MOTIVO_POR_CORREGIR = 'El examen final anterior aún se está corrigiendo: espera a su resultado.';

/** Sin exámenes de modelo ni en el material ni en internet no hay con qué imitar: se ofrece subir uno (TARE-2.5). */
const SIN_MODELOS: ResultadoDeEmpezar = {
  presentado: false,
  faltas: [{ codigo: 'sin_modelos' }],
  ofrece: 'subir_examen_al_material',
};

/** Un documento del material tal como lo lee la IA, con su nombre. */
type DocumentoLeido = LecturaDelDocumento & { readonly documento: string };

/** Lo que sabe quien puede empezar el examen (pasos 1 a 3, que no esperan a la IA): se construye una sola vez. */
interface PuedeEmpezar {
  readonly dominio: string;
  readonly situacion: Situacion;
  readonly ia: IaDeExamenes;
  readonly contexto: ContextoDelExamen;
}

/** Quién puede empezar, pasos 1 a 3: el dominio, que se pueda empezar y que haya IA. */
function quienPuedeEmpezar(entorno: Entorno, dominio: string): Resultado<PuedeEmpezar> {
  return enDominio(entorno, dominio, (situacion) => {
    entregarSiSeAcabo(entorno, situacion);
    if (!todosDominados(situacion)) {
      return rechazar(MOTIVO_SIN_TODOS_DOMINADOS);
    }
    if (situacion.estado.examen.enCurso !== undefined) {
      return rechazar(MOTIVO_YA_EN_CURSO);
    }
    // Hasta que se corrija, el anterior no está entre los entregados: sus enunciados aún no cuentan como vistos.
    if (situacion.estado.examen.porCorregir !== undefined) {
      return rechazar(MOTIVO_POR_CORREGIR);
    }
    const ia = entorno.dependencias.leerIaDeExamenes();
    return ia === undefined
      ? rechazarPorCausa(CAUSA_SIN_IA, MOTIVO_SIN_IA)
      : aceptar({ dominio, situacion, ia, contexto: contextoDelExamen(situacion) });
  });
}

/**
 * Los pasos 4 a 8 en dos partes: lo que se pide a la IA y, si escribió el examen, cómo se comprueba y presenta. Si la
 * IA rechaza una de sus promesas no se captura: este caso se rechaza igual y el estado queda como estaba.
 */
async function pedirYPresentar(entorno: Entorno, puede: PuedeEmpezar): Promise<Resultado<ResultadoDeEmpezar>> {
  const examen = await pedirElExamen(entorno, puede);
  // `null` solo lo da la IA que debía buscar modelos en internet y no halló ninguno (TARE-2.5).
  return examen === null ? aceptar(SIN_MODELOS) : comprobarYEmpezar(entorno, puede, examen);
}

/** Los pasos 4 y 5: reconoce los modelos del material y pide el examen a la IA; `null` si no halló modelos. */
async function pedirElExamen(entorno: Entorno, puede: PuedeEmpezar): Promise<unknown> {
  const documentos = documentosLegibles(entorno.dependencias.ficheros, puede.dominio);
  const modelos = await reconocerModelos(puede.ia, documentos);
  return puede.ia.escribirExamen(peticionDeExamen(puede, modelos));
}

/** Los documentos del material que se pueden leer; uno cuyo fichero ya no está se salta, como si no existiera. */
function documentosLegibles(ficheros: Ficheros, dominio: string): readonly DocumentoLeido[] {
  return documentosDelMaterial(ficheros, dominio).flatMap((documento) => {
    const lectura = lecturaDelDocumento(ficheros, dominio, documento);
    return lectura.ok ? [{ documento, ...lectura.valor }] : [];
  });
}

/** Un modelo que reconoció la IA, con lo que leyó de su documento. */
interface ModeloConLectura {
  readonly modelo: ModeloReconocido;
  readonly lectura: DocumentoLeido;
}

/**
 * Los exámenes del material, según la IA. Sin documentos no se le pregunta. Un modelo que no es de ninguno de los
 * documentos que se le dieron no se puede leer ni citar, así que no cuenta.
 */
async function reconocerModelos(
  ia: IaDeExamenes,
  documentos: readonly DocumentoLeido[],
): Promise<readonly ModeloConLectura[]> {
  if (documentos.length === 0) {
    return [];
  }
  const reconocidos = await ia.reconocerExamenes(documentos);
  return reconocidos.flatMap((modelo) => {
    const lectura = documentos.find(({ documento }) => documento === modelo.documento);
    return lectura === undefined ? [] : [{ modelo, lectura }];
  });
}

/**
 * Lo que ya ha visto la persona (los ítems del contenido y los exámenes entregados, cada enunciado con la fecha de su
 * examen) y lo que el examen tiene que cubrir.
 */
function contextoDelExamen({ contenido, estado }: Situacion): ContextoDelExamen {
  return {
    objetivos: contenido.objetivos.map(({ id }) => id),
    enunciadosDelContenido: contenido.items.map(({ enunciado }) => enunciado),
    enunciadosDeExamenes: estado.examen.entregados.flatMap(({ entregadoEn, preguntas }) =>
      preguntas.map(({ enunciado }) => ({ enunciado, entregadoEn })),
    ),
  };
}

/** El paso 5: lo que se le pide a la IA. */
function peticionDeExamen(
  { situacion, contexto }: PuedeEmpezar,
  modelos: readonly ModeloConLectura[],
): PeticionDeExamen {
  const { enunciadosDelContenido, enunciadosDeExamenes } = contexto;
  return {
    objetivos: situacion.contenido.objetivos.map(({ id, instruccion }) => ({ id, instruccion })),
    modelos: modelos.map(({ modelo }) => modelo),
    documentosDeLosModelos: modelos.map(({ lectura }) => lectura),
    // Con algún modelo en el material, la IA no busca otros fuera (TARE-2.3, TARE-2.4).
    puedeBuscarEnInternet: modelos.length === 0,
    // A la IA solo le llegan los textos: la fecha de cada examen es para las líneas de las faltas, no para ella.
    enunciadosVistos: [...enunciadosDelContenido, ...enunciadosDeExamenes.map(({ enunciado }) => enunciado)],
  };
}

/** Una falta del dominio como la ve la pantalla: con `examenDel` (si lo tiene) como día AAAA-MM-DD en UTC, no como `Date`. */
function faltaPresentada({ examenDel, ...resto }: Falta): FaltaPresentada {
  return { ...resto, ...sinIndefinidos({ examenDel: examenDel === undefined ? undefined : soloElDia(examenDel) }) };
}

/** Los pasos 7 y 8: lo comprueba y, si cumple, empieza a contar el tiempo desde ahora y lo presenta. */
function comprobarYEmpezar(
  entorno: Entorno,
  { situacion, contexto }: PuedeEmpezar,
  examen: unknown,
): Resultado<ResultadoDeEmpezar> {
  const lectura = comprobarExamen(examen, contexto);
  if (!lectura.ok) {
    return aceptar({ presentado: false, faltas: lectura.faltas.map(faltaPresentada), ofrece: 'pedirlo_otra_vez' });
  }
  // La hora se lee ahora y no al empezar: lo que tarda la IA en escribir el examen no cuenta como tiempo de la persona.
  const empezadoEn = entorno.dependencias.reloj.ahora();
  situacion.estado.examen.empezar(lectura.examen, empezadoEn);
  return aceptar({ presentado: true, examen: presentar(lectura.examen, empezadoEn, new Map()) });
}
