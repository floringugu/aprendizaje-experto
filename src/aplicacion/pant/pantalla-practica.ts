import type { Entorno } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import type { RespuestaPendiente } from '../diag/estado-respuestas.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import type {
  CasosDeSesiones,
  ContextoRespuesta,
  ElementoSesion,
  InstruccionPresentada,
  Sesion,
} from '../comun/sesiones.ts';
import { presentarItem } from '../recu/respuestas.ts';
import { consultarSesion } from '../recu/sesion-en-curso.ts';
import type { ModeloDePractica, PasoDePractica } from './pantallas.ts';
import { leerTemaElegido } from './selector-de-tema.ts';

// La petición de `presentarItem`, sacada de su firma como hace `respuestas.ts`.
type PeticionItem = Parameters<CasosDeSesiones['presentarItem']>[0];
type ElementoItem = Extract<ElementoSesion, { readonly tipo: 'item' }>;
type ElementoSinItem = Exclude<ElementoSesion, ElementoItem>;

/**
 * El paso que da un elemento que no es un ítem, o `undefined` si la pantalla lo salta: la instrucción con
 * `instruccionVista`, y la autoexplicación cuando la sesión no trae la instrucción de su objetivo, que no tendría
 * nada que explicar. La autoexplicación enseña esa instrucción aunque se haya saltado: sigue en la lista.
 */
function pasoSinItem(sesion: Sesion, elemento: ElementoSinItem, instruccionVista: boolean): PasoDePractica | undefined {
  switch (elemento.tipo) {
    case 'ejemplo':
      return { paso: 'ejemplo', ejemplo: elemento.ejemplo };
    case 'instruccion':
      return instruccionVista ? undefined : { paso: 'instruccion', instruccion: elemento.instruccion };
    case 'autoexplicacion': {
      const instruccion = instruccionDe(sesion, elemento.objetivo);
      return instruccion && { paso: 'autoexplicacion', instruccion };
    }
  }
}

function instruccionDe(sesion: Sesion, objetivo: string): InstruccionPresentada | undefined {
  for (const elemento of sesion.elementos) {
    if (elemento.tipo === 'instruccion' && elemento.instruccion.objetivo === objetivo) {
      return elemento.instruccion;
    }
  }
  return undefined;
}

const SIN_ITEMS: PasoDePractica = { paso: 'sin_items' };

/**
 * El modelo de la Sesión de práctica de `dominio`, con los casos de uso que ya existen:
 * - `consultarSesion` da la sesión en curso; con el diagnóstico pendiente, lo que queda del diagnóstico
 *   (DIAG-1.1), también en un dominio que aún no se ha abierto. Si rechaza porque no hay ninguna sesión en
 *   curso, el paso es `sin_items` con `sesion: 'practica'`; si rechaza por otra cosa (el dominio no se puede
 *   abrir), rechaza con su motivo.
 * - El paso sale del primer elemento de la sesión que la pantalla no salta: un `ejemplo` da el paso `ejemplo`, con el
 *   `EjemploPresentado` tal como está en la sesión; una `instruccion` da el paso `instruccion`, salvo con
 *   `instruccionVista`, que se salta las instrucciones; una `autoexplicacion` da el paso `autoexplicacion`, con la
 *   instrucción de su objetivo (la misma que está antes en la sesión, vista o no), y se salta si no la hay; un `item`
 *   da `pregunta` o `confianza`, abajo. Sin ninguno, `sin_items`.
 * - Si el ítem ya tiene una respuesta que espera la confianza (`respuestaPendiente` del estado del dominio),
 *   el paso es `confianza`, con esa respuesta y el ítem presentado; si no, `pregunta`. En los dos, el ítem
 *   sale de `presentarItem`, que lo deja en curso (MATE-7.1) y no cambia nada más si ya lo estaba. Un ejemplo y una
 *   instrucción no cambian nada al presentarse.
 * - El contexto de la `pregunta`: `diagnostico` en el diagnóstico; `reintento` si el elemento lo marca;
 *   el papel `previo` (`exploracion`, `prepregunta`) si lo lleva; `intercalado` si la sesión es intercalada;
 *   si no, el tipo de la sesión (`practica`, `repaso`, `retencion`). Un reservado lo registra
 *   `responderItem` como `transferencia` por su cuenta (MAST-8.4).
 */
export function modeloDePractica(
  entorno: Entorno,
  dominio: string,
  instruccionVista = false,
): Resultado<ModeloDePractica> {
  const consulta = consultarSesion(entorno, { dominio });
  if (!consulta.ok) {
    return sinSesionOMotivo(entorno, dominio, consulta);
  }
  const sesion = consulta.valor;
  const elemento = sesion.elementos
    .map((candidato) => (candidato.tipo === 'item' ? candidato : pasoSinItem(sesion, candidato, instruccionVista)))
    .find((candidato) => candidato !== undefined);
  if (elemento === undefined) {
    return aceptar(modelo(entorno, { dominio, sesion: sesion.tipo, paso: SIN_ITEMS }));
  }
  if ('paso' in elemento) {
    return aceptar(modelo(entorno, { dominio, sesion: sesion.tipo, paso: elemento }));
  }
  // `consultarSesion` ya comprobó que el dominio se abre, así que se puede leer su estado sin `enDominio`.
  const pendiente = entorno.persona.estadoDe(dominio).respuestas.respuestaPendiente(elemento.item.id);
  // Con una respuesta esperando la confianza, el contexto es el suyo: es con el que se respondió y, por tanto,
  // con el que `presentarItem` acepta el ítem (`motivoParaNoResponder`).
  const contexto = pendiente?.contexto ?? contextoDeLaPregunta(sesion, elemento);
  const paso = pasoDelItem(entorno, { dominio, item: elemento.item.id, contexto }, pendiente);
  return paso.ok ? aceptar(modelo(entorno, { dominio, sesion: sesion.tipo, paso: paso.valor })) : paso;
}

/** Lo que cambia de un modelo de práctica a otro; el tema elegido lo pone `modelo`. */
interface PartesDelModelo {
  readonly dominio: string;
  readonly sesion: Sesion['tipo'];
  readonly paso: PasoDePractica;
}

function modelo(entorno: Entorno, partes: PartesDelModelo): ModeloDePractica {
  return { pantalla: 'practica', tema: leerTemaElegido(entorno.dependencias.ficheros), ...partes };
}

/**
 * `consultarSesion` rechaza con el mismo tipo de resultado tanto si no hay ninguna sesión en curso como si el
 * dominio no se puede abrir, y solo su texto los distingue. No se compara ese texto (si cambiara, esta pantalla
 * dejaría de ver «sin sesión» sin que nada fallara): se mira el estado. Si el dominio se abre y no tiene sesión
 * en curso, es el primer caso, y el paso es `sin_items`; en cualquier otro caso se devuelve el rechazo original.
 */
function sinSesionOMotivo(entorno: Entorno, dominio: string, rechazo: Resultado<never>): Resultado<ModeloDePractica> {
  const sinSesion = enDominio(entorno, dominio, ({ estado }) => aceptar(estado.sesion.enCurso === undefined));
  return sinSesion.ok && sinSesion.valor
    ? aceptar(modelo(entorno, { dominio, sesion: 'practica', paso: SIN_ITEMS }))
    : rechazo;
}

/**
 * El contexto con el que se responde el ítem que toca, por este orden: el diagnóstico, el reintento, el papel
 * previo a la instrucción, la mezcla y, si ninguno, el tipo de la sesión.
 */
function contextoDeLaPregunta(sesion: Sesion, elemento: ElementoItem): ContextoRespuesta {
  if (sesion.tipo === 'diagnostico') {
    return 'diagnostico';
  }
  if (elemento.reintento === true) {
    return 'reintento';
  }
  if (elemento.previo !== undefined) {
    return elemento.previo;
  }
  return sesion.intercalada ? 'intercalado' : sesion.tipo;
}

/** El ítem, presentado (queda en curso): una `confianza` si ya hay respuesta que la espera, y si no, una `pregunta`. */
function pasoDelItem(
  entorno: Entorno,
  peticion: PeticionItem,
  pendiente: RespuestaPendiente | undefined,
): Resultado<PasoDePractica> {
  const presentado = presentarItem(entorno, peticion);
  if (!presentado.ok) {
    return presentado;
  }
  const item = presentado.valor;
  return aceptar(
    pendiente === undefined
      ? { paso: 'pregunta', item, contexto: peticion.contexto }
      : { paso: 'confianza', item, respuesta: pendiente.respuesta },
  );
}
