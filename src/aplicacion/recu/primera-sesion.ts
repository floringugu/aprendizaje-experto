// Lo que la sesión de práctica de un objetivo presenta, en su orden: lo que se intenta antes de la instrucción,
// la instrucción, su autoexplicación y los ejemplos alternados con los problemas (AYUD-1, AYUD-4, AYUD-5, AYUD-6, AYUD-7.1,
// AYUD-8). El
// orden lo decide `ordenarPrimeraSesion`, una regla del dominio; aquí solo se le dan los datos y se montan
// los elementos con lo que devuelve.
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { ordenarPrimeraSesion, pideAutoexplicacion } from '../../dominio/ayud/primera-sesion.ts';
import { alternarEjemplosYProblemas } from '../../dominio/recu/alternancia.ts';
import { sinReservados } from '../../dominio/mast/transferencia.ts';
import type { ItemValidado, ObjetivoContenido } from '../comun/contenido.ts';
import { itemsDelObjetivo } from '../comun/contenido.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { ElementoSesion, InstruccionPresentada, PapelPrevioALaInstruccion } from '../comun/sesiones.ts';
import type { ObjetivoConNombre } from '../mate/nombres-del-contenido.ts';
import { ejemplosVisibles } from './ejemplos.ts';
import { presentar } from './presentacion.ts';

/** Con estos contextos la persona ya ha pasado por la instrucción del objetivo: es su práctica (AYUD-4.3). */
const CONTEXTOS_DE_PRACTICA: ReadonlySet<string> = new Set(['practica', 'reintento']);

/**
 * Si es la primera sesión del objetivo: no está dominado (un objetivo dominado en el diagnóstico no muestra su
 * instrucción, AYUD-4.5) y la persona aún no lo ha practicado. Lo que se responde antes de la instrucción
 * (exploración y prepreguntas) no cuenta: si la persona lo deja a medias, la instrucción sigue pendiente.
 */
function esPrimeraSesion(situacion: Situacion, objetivo: ObjetivoContenido): boolean {
  const { avance, respuestas } = situacion.estado;
  const practicado = respuestas.intentos.some(
    (intento) => intento.objetivo === objetivo.id && CONTEXTOS_DE_PRACTICA.has(intento.contexto),
  );
  return !avance.dominados.has(objetivo.id) && !practicado;
}

/** La instrucción tal como se presenta, con su diagrama y su fuente si el contenido los lleva (AYUD-7.1). */
export function instruccionPresentada(objetivo: ObjetivoConNombre): InstruccionPresentada {
  const { nombre, icono } = objetivo;
  return {
    objetivo: objetivo.id,
    nombre,
    icono,
    texto: objetivo.instruccion,
    descripcionDelDiagrama: `Diagrama de la instrucción de ${nombre}`,
    ...sinIndefinidos({ diagrama: objetivo.diagrama, fuente: objetivo.fuente }),
  };
}

function comoPrevio(papel: PapelPrevioALaInstruccion, item: ItemValidado): ElementoSesion {
  return { tipo: 'item', item: presentar(item), previo: papel };
}

/**
 * Los elementos de la sesión de práctica de un objetivo. Las prepreguntas de la fase intermedia leen
 * `numero_prepreguntas`, y solo en la primera sesión de un objetivo en esa fase. Los ítems no incluyen
 * los reservados (@MAST-8.1). Un objetivo dominado en el diagnóstico tiene todos los pasos retirados y no
 * muestra ejemplos (@DIAG-2.5), y sin los ejemplos los problemas salen tal cual (@AYUD-1.3).
 */
export function elementosDePractica(
  entorno: Entorno,
  situacion: Situacion,
  objetivo: ObjetivoConNombre,
): readonly ElementoSesion[] {
  const { contenido, estado } = situacion;
  const { fase } = estado.avance;
  const items = itemsDelObjetivo(sinReservados(contenido.items), objetivo.id);
  const orden = ordenarPrimeraSesion({
    fase,
    esPrimeraSesion: esPrimeraSesion(situacion, objetivo),
    // Solo la fase intermedia tiene prepreguntas: en otra, el parámetro no se lee.
    numeroPrepreguntas:
      fase === 'intermedio' ? parametroNumerico(entorno.dependencias.leerParametros(), 'numero_prepreguntas') : 0,
    items,
    esProblema: (item) => item.tipo === 'problema',
    esHechoConOpciones: (item) => item.tipo === 'hecho' && 'opciones' in item.respuesta,
  });
  const ejemplos = ejemplosVisibles(objetivo, estado.ayuda.pasosRetiradosDe(objetivo.id));
  const alternados = alternarEjemplosYProblemas(ejemplos, orden.resto, (item) => item.tipo === 'problema').map(
    (pieza): ElementoSesion => (pieza.tipo === 'ejemplo' ? pieza : { tipo: 'item', item: presentar(pieza.item) }),
  );
  return [
    ...(orden.exploracion === undefined ? [] : [comoPrevio('exploracion', orden.exploracion)]),
    ...orden.prepreguntas.map((item) => comoPrevio('prepregunta', item)),
    ...(orden.instruccion ? [{ tipo: 'instruccion' as const, instruccion: instruccionPresentada(objetivo) }] : []),
    // La autoexplicación va detrás de la instrucción y antes de cualquier ejemplo (AYUD-6.2, AYUD-6.6, AYUD-6.7).
    ...(orden.instruccion && pideAutoexplicacion(fase)
      ? [{ tipo: 'autoexplicacion' as const, objetivo: objetivo.id, nombre: objetivo.nombre, icono: objetivo.icono }]
      : []),
    ...alternados,
  ];
}
