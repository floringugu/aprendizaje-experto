// Los ejemplos resueltos que ve la persona: con qué pasos y qué más lleva cada uno (AYUD-1, AYUD-3, AYUD-7.2),
// y estudiarlos (`estudiarEjemplo`).
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { colaTrasEstudiar } from '../../dominio/recu/reintentos.ts';
import type { EjemploResueltoContenido } from '../comun/contenido.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { recorridoDeRuta } from '../comun/estado.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';
import type { CasosDeSesiones, EjemploPresentado } from '../comun/sesiones.ts';
import { enDominioSegunLaRegla } from '../diag/regla-del-diagnostico.ts';
import { objetivosConNombre, type ObjetivoConNombre } from '../mate/nombres-del-contenido.ts';

/**
 * El ejemplo tal como se presenta con `pasosRetirados` pasos retirados: solo los primeros, porque se
 * retiran los últimos (AYUD-1.2); sin instrucciones de autoexplicación (AYUD-3.1); con su diagrama solo si
 * no se ha retirado ningún paso, porque el dibujo podría dar el paso retirado (AYUD-7.2, AYUD-7.3); y con su
 * fuente si el contenido la lleva. `undefined` si no le queda ningún paso a la vista (AYUD-1.3).
 */
export function ejemploPresentado(
  objetivo: ObjetivoConNombre,
  ejemplo: EjemploResueltoContenido,
  pasosRetirados: number,
): EjemploPresentado | undefined {
  if (pasosRetirados >= ejemplo.pasos.length) {
    return undefined;
  }
  return {
    id: ejemplo.id,
    objetivo: objetivo.id,
    nombre: objetivo.nombre,
    icono: objetivo.icono,
    // Se retiran los últimos pasos, así que a la vista quedan los primeros.
    pasos: ejemplo.pasos.slice(0, ejemplo.pasos.length - pasosRetirados),
    instruccionesAutoexplicacion: [],
    // `sinIndefinidos` omite el diagrama y la fuente que no hay: con `exactOptionalPropertyTypes` no pueden valer `undefined`.
    ...sinIndefinidos({
      diagrama: pasosRetirados === 0 ? ejemplo.diagrama : undefined,
      fuente: ejemplo.fuente,
    }),
  };
}

/**
 * Los ejemplos del objetivo que se ven con `pasosRetirados` pasos retirados, en el orden del contenido;
 * los que se quedan sin pasos no salen.
 */
export function ejemplosVisibles(objetivo: ObjetivoConNombre, pasosRetirados: number): readonly EjemploPresentado[] {
  return objetivo.ejemplos_resueltos.flatMap((ejemplo) => {
    const presentado = ejemploPresentado(objetivo, ejemplo, pasosRetirados);
    return presentado === undefined ? [] : [presentado];
  });
}

type PeticionEstudiar = Parameters<CasosDeSesiones['estudiarEjemplo']>[0];

/** El ejemplo del objetivo tal como se ve ahora, o el motivo por el que no se puede estudiar. */
function ejemploAEstudiar(
  objetivos: readonly ObjetivoConNombre[],
  situacion: Situacion,
  peticion: PeticionEstudiar,
): Resultado<EjemploPresentado> {
  const objetivo = objetivos.find((candidato) => candidato.id === peticion.objetivo);
  if (objetivo === undefined) {
    return rechazar(`No existe el objetivo «${peticion.objetivo}» en este dominio.`);
  }
  if (recorridoDeRuta(situacion).estados.get(objetivo.id) === 'cerrado') {
    return rechazar('Este objetivo se abre al dominar el anterior.');
  }
  const delContenido = objetivo.ejemplos_resueltos.find((candidato) => candidato.id === peticion.ejemplo);
  if (delContenido === undefined) {
    return rechazar(`El objetivo ${peticion.objetivo} no tiene el ejemplo resuelto ${peticion.ejemplo}.`);
  }
  const presentado = ejemploPresentado(objetivo, delContenido, situacion.estado.ayuda.pasosRetiradosDe(objetivo.id));
  return presentado === undefined
    ? rechazar(`El ejemplo ${peticion.ejemplo} no tiene pasos que mostrar: se han retirado todos.`)
    : aceptar(presentado);
}

/**
 * `estudiarEjemplo`: devuelve el ejemplo con los pasos que le quedan a la vista y, si está en la cola de la sesión
 * en curso, lo saca de ella. Rechaza, por este orden: dominio o diagnóstico (la regla del diagnóstico), un objetivo que no
 * existe, un objetivo cerrado («Este objetivo se abre al dominar el anterior.», como al practicarlo), un ejemplo
 * que no es del objetivo y un ejemplo sin pasos a la vista. Un rechazo no cambia la sesión en curso.
 */
export function estudiarEjemplo(
  entorno: Entorno,
  peticion: Parameters<CasosDeSesiones['estudiarEjemplo']>[0],
): Resultado<EjemploPresentado> {
  return enDominioSegunLaRegla(entorno, { dominio: peticion.dominio, lado: 'tras_el_diagnostico' }, (situacion) => {
    const objetivos = objetivosConNombre(entorno.dependencias, peticion.dominio, situacion.contenido.objetivos);
    const presentado = ejemploAEstudiar(objetivos, situacion, peticion);
    const { enCurso } = situacion.estado.sesion;
    // Solo si va bien: un rechazo no toca la sesión en curso.
    if (presentado.ok && enCurso !== undefined) {
      situacion.estado.sesion.cambiar({ ...enCurso, cola: colaTrasEstudiar(enCurso.cola, peticion.ejemplo) });
    }
    return presentado;
  });
}
