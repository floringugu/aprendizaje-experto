import { dominioValido } from '../comun/dominio-valido.ts';
import type { Ficheros } from '../comun/puertos.ts';
import type { Resultado } from '../comun/resultado.ts';
import { codificarJson, leerJson, rutaDelAprobado } from '../mate/mesa-guardada.ts';
import type { CasosDeRevision } from '../mate/revision-del-material.ts';
import { estadoDeLaRevision } from './estado-de-la-revision.ts';
import { desenlaceDeUnRechazo, type ContextoDelServicio, type Desenlace } from './hacedores.ts';
import type { ResultadoDeRevisarEnLaNube } from './resultados.ts';
import { MOTIVO_DECISION, type PeticionDeLaNube } from './rutas.ts';

const TEXTO_DE_LA_DECISION =
  'La decisión no es una de las que se pueden aplicar: aprobar, descartar, corregir o deshacer una pieza.';

const DECISIONES = ['aprobar', 'descartar', 'corregir', 'deshacer'] as const;
type Decision = (typeof DECISIONES)[number];

/** Dónde deja el PC el desenlace de la petición `id` (MOVI-10.13): relativa a la carpeta de datos, como `contenido/`. */
const rutaDelDesenlace = (id: string): string => `movil/revisiones/${id}.json`;

/** Un campo de texto de la petición; si no lo es (la nube no lo garantiza), se lee como vacío. */
const textoDe = (campo: unknown): string => (typeof campo === 'string' ? campo : '');

const esDecision = (texto: string): texto is Decision => DECISIONES.some((decision) => decision === texto);

/**
 * Aplica en el PC una decisión de revisión que tomó la persona en el móvil (MOVI-10); no pasa por la IA. Lee `campos.dominio`,
 * `campos.decision` (`aprobar`, `descartar`, `corregir` o `deshacer`), `campos.item` (la pieza) y, si corrige, `campos.corregida`.
 *
 * Aplica la decisión una sola vez aunque el servicio se apague entre aplicarla y dejar su resultado (MOVI-10.13): antes de aplicar mira si el
 * PC ya guardó el desenlace de esta petición en `movil/revisiones/<id>.json` (`ficheros`) y, si está, lo devuelve sin aplicar nada; si no,
 * aplica con `contexto.revision` (`aprobarPieza`, `descartarPieza`, `corregirPieza` o `deshacer`) y guarda el desenlace en ese fichero
 * antes de devolverlo, para que el servicio lo escriba en la nube.
 *
 * - `hecha` con un `ResultadoDeRevisarEnLaNube`: la decisión, la pieza y el estado de la revisión del dominio otra vez calculado
 *   (`abrirRevision` sin filtro). `ofreceDeshacer` es verdadero tras aprobar, descartar o corregir, y falso tras deshacer.
 * - `error` con el rechazo de MATE tal cual (`desenlaceDeUnRechazo`: `pieza_no_encontrada`, `objetivo_pendiente`, `nada_que_deshacer`, el
 *   `campo` de una corrección sin el formato del contenido). Una decisión que no es una de las cuatro, o sin pieza, da `error` con `motivo` `decision`.
 * - Si el aprobado cambió, llama a `contexto.publicarElMaterial()` antes de devolver (MOVI-5.10). Si publicar falla, la decisión ya está
 *   aplicada y guardada: el desenlace no cambia y el fallo va a `contexto.alError`; se reintenta al arrancar el servicio (compara la huella) y
 *   en la siguiente revisión que cambie el aprobado.
 */
export async function hacerRevisar(contexto: ContextoDelServicio, peticion: PeticionDeLaNube): Promise<Desenlace> {
  const { ficheros } = contexto.dependencias;
  // Si el servicio se apagó tras aplicar la decisión y antes de escribir su resultado, vuelve aquí: no se aplica dos veces (MOVI-10.13).
  const guardado = desenlaceGuardado(ficheros, peticion.id);
  if (guardado !== undefined) {
    return guardado;
  }
  const dominio = textoDe(peticion.campos['dominio']);
  const aprobadoAntes = textoDelAprobado(ficheros, dominio);
  const desenlace = aplicarLaDecision(contexto, peticion.campos);
  // Se guarda también un error: la petición, una vez hecha, da siempre la misma respuesta. Primero el fichero y luego el resultado en la nube.
  ficheros.escribir(rutaDelDesenlace(peticion.id), codificarJson(desenlace));
  if (textoDelAprobado(ficheros, dominio) !== aprobadoAntes) {
    await publicarSinCambiarElDesenlace(contexto);
  }
  return desenlace;
}

/** Publica el material; un fallo de la nube no convierte en error una decisión que ya está aplicada: va a `contexto.alError`. */
async function publicarSinCambiarElDesenlace(contexto: ContextoDelServicio): Promise<void> {
  try {
    await contexto.publicarElMaterial();
  } catch (error) {
    contexto.alError(error);
  }
}

/** El desenlace que el PC guardó de esta petición, o `undefined` si no hay ninguno o el fichero no se puede leer (se aplica entonces). */
function desenlaceGuardado(ficheros: Ficheros, id: string): Desenlace | undefined {
  const bytes = ficheros.leer(rutaDelDesenlace(id));
  if (bytes === undefined) {
    return undefined;
  }
  try {
    const json = leerJson(bytes);
    return esUnDesenlace(json) ? json : undefined;
  } catch (error) {
    // `JSON.parse` solo lanza `SyntaxError` con un texto que no es JSON (un corte a mitad de escribirlo); otro error no es de esto.
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return undefined;
  }
}

function esUnDesenlace(json: unknown): json is Desenlace {
  if (typeof json !== 'object' || json === null || !('estado' in json) || !('resultado' in json)) {
    return false;
  }
  return (
    (json.estado === 'hecha' || json.estado === 'error') &&
    typeof json.resultado === 'object' &&
    json.resultado !== null
  );
}

/** El aprobado del dominio como texto (vacío si no existe), para saber si la decisión lo cambió. Un dominio que no cabe en una ruta no se lee. */
function textoDelAprobado(ficheros: Ficheros, dominio: string): string {
  if (!dominioValido(dominio).ok) {
    return '';
  }
  const bytes = ficheros.leer(rutaDelAprobado(dominio));
  return bytes === undefined ? '' : new TextDecoder().decode(bytes);
}

/** Lo que pide aplicar: la decisión sobre una pieza, con la pieza corregida si corrige. */
interface DecisionPedida {
  readonly decision: Decision;
  readonly dominio: string;
  readonly pieza: string;
  readonly corregida: unknown;
}

/** Valida los campos, aplica la decisión con `contexto.revision` y vuelve a calcular el estado de la revisión. */
function aplicarLaDecision(contexto: ContextoDelServicio, campos: PeticionDeLaNube['campos']): Desenlace {
  const decision = textoDe(campos['decision']);
  const pieza = textoDe(campos['item']);
  // Deshacer no nombra pieza: deshace lo último que se decidió sobre el dominio (MATE-4.9).
  if (!esDecision(decision) || (decision !== 'deshacer' && pieza === '')) {
    return { estado: 'error', resultado: { motivo: MOTIVO_DECISION, texto: TEXTO_DE_LA_DECISION } };
  }
  const dominio = textoDe(campos['dominio']);
  const aplicada = aplicarEnMate(contexto.revision, { decision, dominio, pieza, corregida: campos['corregida'] });
  if (!aplicada.ok) {
    return desenlaceDeUnRechazo(aplicada);
  }
  // Tras deshacer ya no hay nada que deshacer en el móvil; tras cualquier otra decisión, sí (MATE-4.9).
  const estado = estadoDeLaRevision(contexto, dominio, decision !== 'deshacer');
  if (!estado.ok) {
    return desenlaceDeUnRechazo(estado);
  }
  // `satisfies` comprueba la forma sin convertir la interfaz en un tipo sin índice, que `Desenlace.resultado` no admite.
  const resultado = { decision, pieza, ...estado.valor } satisfies ResultadoDeRevisarEnLaNube;
  return { estado: 'hecha', resultado };
}

function aplicarEnMate(
  revision: CasosDeRevision,
  { decision, dominio, pieza, corregida }: DecisionPedida,
): Resultado<null> {
  switch (decision) {
    case 'aprobar':
      return revision.aprobarPieza({ dominio, pieza });
    case 'descartar':
      return revision.descartarPieza({ dominio, pieza });
    case 'corregir':
      return revision.corregirPieza({ dominio, pieza, corregida });
    case 'deshacer':
      return revision.deshacer({ dominio });
  }
}
