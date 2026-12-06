import { fechasDeRetencion, pruebaDeRetencionEnCurso } from '../../dominio/mast/criterio-dominio.ts';
import { esReservado, reservadosDeRetencion, sinReservados } from '../../dominio/mast/transferencia.ts';
import type { ItemContenido } from '../comun/contenido.ts';
import { itemsDelObjetivo } from '../comun/contenido.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { recorridoDeRuta } from '../comun/estado.ts';
import { parametroListaNumerica } from '../comun/parametros.ts';
import { mezclaDelGrupo, primerGrupoConMezcla } from '../inte/intercalado.ts';
import { elementosDePractica } from './primera-sesion.ts';
import { presentar } from './presentacion.ts';
import { enDominioSegunLaRegla } from '../diag/regla-del-diagnostico.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';
import type { CasosDeSesiones, ElementoSesion, Sesion } from '../comun/sesiones.ts';
import { sesionEnCursoDe } from './sesion-en-curso.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';

// La petición, sacada de la firma del caso de uso.
type PeticionSesion = Parameters<CasosDeSesiones['iniciarSesion']>[0];
// La petición de un tipo que se inicia aquí: el diagnóstico aún no se inicia con `iniciarSesion`.
type PeticionQueSeInicia = PeticionSesion & { readonly tipo: 'practica' | 'repaso' | 'retencion' };

function comoElementos(items: readonly ItemContenido[]): ElementoSesion[] {
  return items.map((item) => ({ tipo: 'item', item: presentar(item) }));
}

/** Un objetivo se practica solo cuando está abierto o dominado: uno cerrado se abre al dominar el anterior (@MAST-2.2). */
function sesionDePractica(entorno: Entorno, situacion: Situacion, idObjetivo: string | undefined): Resultado<Sesion> {
  const { contenido } = situacion;
  const objetivo = contenido.objetivos.find((candidato) => candidato.id === idObjetivo);
  if (objetivo === undefined) {
    return rechazar('Hay que elegir un objetivo del dominio para practicarlo.');
  }
  if (recorridoDeRuta(situacion).estados.get(objetivo.id) === 'cerrado') {
    return rechazar('Este objetivo se abre al dominar el anterior.');
  }
  return aceptar({
    tipo: 'practica',
    intercalada: false,
    elementos: elementosDePractica(entorno, situacion, objetivo),
  });
}

/** Un reservado se presenta una sola vez: después de su intento ya no es un caso nuevo (@MAST-8.5). */
function sinGastar(situacion: Situacion, items: readonly ItemContenido[]): readonly ItemContenido[] {
  const respondidos = situacion.estado.respuestas.ultimoIntentoDeCadaItem();
  return items.filter((item) => !esReservado(item) || !respondidos.has(item.id));
}

/** Los ítems con esos ids, en el orden de la lista. */
function itemsPorId(items: readonly ItemContenido[], ids: readonly string[]): readonly ItemContenido[] {
  const porId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => porId.get(id) ?? []);
}

/**
 * La sesión de un grupo de parecidas que pide la persona. Si la regla de INTE da una mezcla, se intercala,
 * con los reservados que aún no se han respondido al final (@MAST-8.3, @INTE-5). Si no da nada (la persona
 * no está en la fase de intercalado, o aún no domina ningún objetivo del grupo), el grupo se presenta por
 * bloques, sin mezclar y con los reservados sin responder al final, y la sesión no es intercalada (@INTE-1).
 */
function sesionIntercalada(entorno: Entorno, situacion: Situacion, grupo: string): Resultado<Sesion> {
  const mezcla = itemsPorId(situacion.contenido.items, mezclaDelGrupo(entorno, situacion, grupo));
  if (mezcla.length > 0) {
    return aceptar({ tipo: 'practica', intercalada: true, elementos: comoElementos(mezcla) });
  }
  const estados = recorridoDeRuta(situacion).estados;
  const delGrupo = new Set(
    situacion.contenido.categorias.filter((categoria) => categoria.grupo_parecidas === grupo).map((c) => c.id),
  );
  const problemas = sinGastar(
    situacion,
    situacion.contenido.items.filter(
      (item) =>
        item.tipo === 'problema' &&
        item.categoria !== undefined &&
        delGrupo.has(item.categoria) &&
        estados.get(item.objetivo) !== 'cerrado',
    ),
  );
  // Los reservados van tras los demás, como en la mezcla (@INTE-5.1).
  const porBloques = [
    ...enBloquesDeCategoria(problemas.filter((item) => !esReservado(item))),
    ...problemas.filter(esReservado),
  ];
  if (porBloques.length === 0) {
    return rechazar(`El grupo ${grupo} no tiene problemas que practicar ahora.`);
  }
  return aceptar({ tipo: 'practica', intercalada: false, elementos: comoElementos(porBloques) });
}

/** Los ítems agrupados por categoría, cada una en un solo tramo, en el orden en que aparece cada una (@INTE-2.2). */
function enBloquesDeCategoria(items: readonly ItemContenido[]): readonly ItemContenido[] {
  const categorias = [...new Set(items.map((item) => item.categoria))];
  return categorias.flatMap((categoria) => items.filter((item) => item.categoria === categoria));
}

/**
 * La práctica de una categoría, por bloques y sin mezclarla con otras (@INTE-2.2): sus ítems no reservados,
 * de los objetivos que ya se pueden practicar.
 */
function sesionDeCategoria(situacion: Situacion, categoria: string): Resultado<Sesion> {
  const estados = recorridoDeRuta(situacion).estados;
  const items = sinReservados(situacion.contenido.items).filter(
    (item) => item.categoria === categoria && estados.get(item.objetivo) !== 'cerrado',
  );
  if (items.length === 0) {
    return rechazar(`La categoría ${categoria} no tiene nada que practicar ahora.`);
  }
  return aceptar({ tipo: 'practica', intercalada: false, elementos: comoElementos(items) });
}

/**
 * La práctica sin que la persona elija nada. En la fase de intercalado, la mezcla del primer grupo que la
 * tenga (@INTE-1.1); en otra (o sin nada que mezclar), por bloques: el objetivo actual y, con todos
 * dominados, los ítems de todos por categoría (@INTE-1.1, @INTE-1.2).
 */
function sesionPorDefecto(entorno: Entorno, situacion: Situacion): Resultado<Sesion> {
  const grupo = primerGrupoConMezcla(entorno, situacion);
  if (grupo !== undefined) {
    return sesionIntercalada(entorno, situacion, grupo);
  }
  const { actual } = recorridoDeRuta(situacion);
  if (actual !== undefined) {
    return sesionDePractica(entorno, situacion, actual);
  }
  const items = enBloquesDeCategoria(sinReservados(situacion.contenido.items));
  return items.length === 0
    ? rechazar('No hay nada que practicar todavía.')
    : aceptar({ tipo: 'practica', intercalada: false, elementos: comoElementos(items) });
}

/** La práctica que pide la petición: de un objetivo, de una categoría, de un grupo o la que toca ahora. */
function sesionDePracticaPedida(
  entorno: Entorno,
  situacion: Situacion,
  peticion: PeticionQueSeInicia,
): Resultado<Sesion> {
  if (peticion.objetivo !== undefined) {
    return sesionDePractica(entorno, situacion, peticion.objetivo);
  }
  if (peticion.categoria !== undefined) {
    return sesionDeCategoria(situacion, peticion.categoria);
  }
  return peticion.grupo === undefined
    ? sesionPorDefecto(entorno, situacion)
    : sesionIntercalada(entorno, situacion, peticion.grupo);
}

/**
 * Los ítems no reservados que la persona ya ha respondido, del objetivo si se pide uno (@MAST-8.1).
 * Es lo mínimo para MAST: qué ítems tocan cada día lo decide el planificador (PLAN).
 */
function sesionDeRepaso(situacion: Situacion, objetivo: string | undefined): Resultado<Sesion> {
  const { contenido, estado } = situacion;
  const respondidos = estado.respuestas.ultimoIntentoDeCadaItem();
  const candidatos = sinReservados(contenido.items).filter(
    (item) => objetivo === undefined || item.objetivo === objetivo,
  );
  const items = candidatos.filter((item) => respondidos.has(item.id));
  if (items.length === 0) {
    return rechazar('No hay nada que repasar todavía.');
  }
  return aceptar({ tipo: 'repaso', intercalada: false, elementos: comoElementos(items) });
}

/**
 * La prueba de retención que toca ahora de un objetivo dominado (@MAST-7.1): sus ítems no reservados
 * y los reservados que el reparto da a esa prueba y aún no se han respondido (@MAST-8.3, @MAST-8.5),
 * en el orden del contenido. Lee solo el contenido aprobado: nada del borrador (@MAST-7.4).
 */
function pruebaDeRetencion(entorno: Entorno, situacion: Situacion, idObjetivo: string | undefined): Resultado<Sesion> {
  const { contenido, estado } = situacion;
  const objetivo = contenido.objetivos.find((candidato) => candidato.id === idObjetivo);
  if (objetivo === undefined) {
    return rechazar('Hay que elegir un objetivo del dominio para su prueba de retención.');
  }
  const dominadoEl = estado.avance.dominadoDesde(objetivo.id);
  if (dominadoEl === undefined) {
    return rechazar('Solo se mide la retención de un objetivo dominado.');
  }
  const semanas = parametroListaNumerica(entorno.dependencias.leerParametros(), 'retencion_diferida_semanas');
  const fechas = fechasDeRetencion(dominadoEl, semanas);
  const prueba = pruebaDeRetencionEnCurso(fechas, entorno.dependencias.reloj.ahora());
  if (prueba === undefined) {
    return rechazar(`Todavía no toca ninguna prueba de retención de ${objetivo.id}.`);
  }
  const delObjetivo = itemsDelObjetivo(contenido.items, objetivo.id);
  const deEstaPrueba = new Set(reservadosDeRetencion(delObjetivo, contenido.categorias, fechas.length)[prueba]);
  const items = sinGastar(
    situacion,
    delObjetivo.filter((item) => !esReservado(item) || deEstaPrueba.has(item.id)),
  );
  return aceptar({ tipo: 'retencion', intercalada: false, elementos: comoElementos(items) });
}

/** La sesión que pide cada tipo de petición. */
function sesionDelTipo(entorno: Entorno, situacion: Situacion, peticion: PeticionQueSeInicia): Resultado<Sesion> {
  switch (peticion.tipo) {
    case 'practica':
      return sesionDePracticaPedida(entorno, situacion, peticion);
    case 'repaso':
      return sesionDeRepaso(situacion, peticion.objetivo);
    case 'retencion':
      return pruebaDeRetencion(entorno, situacion, peticion.objetivo);
  }
}

/**
 * Hasta terminar el diagnóstico no se empieza ninguna sesión (@DIAG-1.1). Un reservado solo se
 * presenta donde se mide la transferencia: en la mezcla y en las pruebas de retención (@MAST-8.1).
 * La sesión que se acepta pasa a ser la sesión en curso y sustituye a la anterior: lo que quedaba por
 * volver de ella no pasa a la nueva (@RECU-6.7). Un rechazo no guarda nada, y la anterior sigue.
 */
export function iniciarSesion(entorno: Entorno, peticion: PeticionSesion): Resultado<Sesion> {
  const { tipo } = peticion;
  if (tipo === 'diagnostico') {
    return sinImplementar();
  }
  return enDominioSegunLaRegla(entorno, { dominio: peticion.dominio, lado: 'tras_el_diagnostico' }, (situacion) => {
    const sesion = sesionDelTipo(entorno, situacion, { ...peticion, tipo });
    if (sesion.ok) {
      situacion.estado.sesion.cambiar(sesionEnCursoDe(sesion.valor));
    }
    return sesion;
  });
}
