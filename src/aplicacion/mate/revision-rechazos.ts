import { fallaNombreEIcono, type ReglasDeNombre } from '../../dominio/mate/nombre-e-icono.ts';
import {
  esRegistro,
  falloDeLaPiezaSuelta,
  lugarDelFallo,
  type FalloDeFormato,
  type Registro,
} from '../comun/formato-contenido.ts';
import { rechazarElCampo, type Resultado } from '../comun/resultado.ts';
import type { Mesa, Pendiente } from './mesa.ts';

// Lo que se comprueba antes de guardar la corrección de una pieza de la revisión (MATE-4.8, MATE-10.5): el orden
// y los motivos están en el comentario de `aplicar` (revision.ts), que es quien las llama.

/** Lo que da una comprobación previa a un cambio: el rechazo, o `undefined` si la pieza la pasa. */
export type Rechazo = Resultado<never> | undefined;

/**
 * La corrección de una pieza: `recibida` es lo que llega, y `validada`, lo que se comprueba contra el
 * formato. Solo se distinguen en un ejemplo, que se valida con el `objetivo` de la pieza que sustituye,
 * venga o no en `recibida`; en las demás piezas son lo mismo. `reglas` son las del nombre y el icono de un objetivo.
 */
export interface Correccion {
  readonly recibida: unknown;
  readonly validada: unknown;
  readonly reglas: ReglasDeNombre;
}

/**
 * El primer rechazo de la corrección, en el orden del plan (formato, `id`, nombre e icono, `objetivo`, `categoria` y
 * `antes_de`), o `undefined` si pasa todos. Los ids repetidos se miran después, sobre la mesa ya corregida.
 */
export function primerRechazoDeLaCorreccion(mesa: Mesa, pendiente: Pendiente, correccion: Correccion): Rechazo {
  const fallo = falloDeLaPiezaSuelta(pendiente.tipo, correccion.validada, pendiente.pieza.id);
  if (fallo !== undefined) {
    return rechazoDeFormato(fallo);
  }
  const id = pendiente.pieza.id;
  const { recibida } = correccion;
  if (!esRegistro(recibida) || recibida['id'] !== id) {
    return rechazarElCampo('id', `No se guarda la corrección: no se puede cambiar el id de «${id}».`);
  }
  return (
    rechazoDeNombreEIcono(pendiente, correccion) ??
    rechazoDeReferenciaDelItem(mesa, pendiente, recibida) ??
    rechazoDeAntesDeInexistente(mesa, pendiente, recibida)
  );
}

/**
 * El nombre y el icono de un objetivo corregido tienen que valer (@MATE-10.5). Solo se miran si el objetivo del
 * borrador o el corregido llevan alguno de los dos: un borrador de antes de MATE-10, sin ninguno, se corrige como siempre.
 */
function rechazoDeNombreEIcono(pendiente: Pendiente, correccion: Correccion): Rechazo {
  const { recibida, reglas } = correccion;
  if (pendiente.tipo !== 'objetivo' || !esRegistro(recibida)) {
    return undefined;
  }
  const llevaNombreOIcono = (campos: Registro): boolean =>
    campos['nombre'] !== undefined || campos['icono'] !== undefined;
  if (!llevaNombreOIcono(recibida) && !llevaNombreOIcono({ ...pendiente.pieza })) {
    return undefined;
  }
  const fallo = fallaNombreEIcono(recibida['nombre'], recibida['icono'], reglas);
  return fallo === undefined
    ? undefined
    : rechazarElCampo(fallo.falta, `No se guarda la corrección: ${fallo.motivo ?? `le falta el ${fallo.falta}`}.`);
}

/**
 * Un ítem que pasa a colgar de un objetivo, o de una categoría, que no está ni en el borrador ni en el
 * aprobado nunca se podría aprobar. Primero se mira el objetivo. El formato ya ha comprobado que `objetivo`
 * y `categoria` son textos no vacíos si vienen; sin `categoria` no hay a qué apuntar.
 */
function rechazoDeReferenciaDelItem(mesa: Mesa, pendiente: Pendiente, corregida: Registro): Rechazo {
  const { borrador, aprobado } = mesa;
  // Lo que no es un texto no es una referencia: el formato ya ha dejado pasar solo textos en estas propiedades.
  const sinDestino = (campo: string, nombre: string, piezas: readonly { readonly id: string }[]) =>
    typeof corregida[campo] !== 'string' || piezas.some(({ id }) => id === corregida[campo])
      ? undefined
      : rechazarElCampo(
          campo,
          `No se guarda la corrección: ${nombre} «${corregida[campo]}» no está ni en el borrador ni en el aprobado.`,
        );
  return pendiente.tipo !== 'item'
    ? undefined
    : (sinDestino('objetivo', 'el objetivo', [...borrador.objetivos, ...aprobado.objetivos]) ??
        sinDestino('categoria', 'la categoría', [...borrador.categorias, ...aprobado.categorias]));
}

/**
 * Una tarea con un `antes_de` que es su propio id, o que no es el de ninguna tarea del borrador ni del
 * aprobado, deja la cadena apuntando a ninguna parte. El formato no mira `antes_de`, que es solo del
 * borrador: lo que no sea un texto tampoco coincide con ningún id y se rechaza aquí.
 */
function rechazoDeAntesDeInexistente(mesa: Mesa, pendiente: Pendiente, corregida: Registro): Rechazo {
  const antesDe = corregida['antes_de'];
  if (pendiente.tipo !== 'tarea' || antesDe === undefined) {
    return undefined;
  }
  const otras = [...mesa.borrador.tareas, ...mesa.aprobado.tareas].filter(({ id }) => id !== pendiente.pieza.id);
  return otras.some(({ id }) => id === antesDe)
    ? undefined
    : rechazarElCampo(
        'antes_de',
        `No se guarda la corrección: «antes_de» tiene que ser el id de otra tarea, del borrador o del aprobado, y ${JSON.stringify(antesDe)} no lo es.`,
      );
}

function rechazoDeFormato(fallo: FalloDeFormato): Resultado<never> {
  return rechazarElCampo(fallo.falta, `No se guarda la corrección: falta o no es válido ${lugarDelFallo(fallo)}.`);
}
