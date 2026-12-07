// La instrucción de un objetivo nuevo que ve la persona en su primera sesión (AYUD-4), y darla por estudiada
// (`estudiarInstruccion`, como `estudiarEjemplo` con un ejemplo, `ejemplos.ts`).
import { colaTrasEstudiarInstruccion } from '../../dominio/recu/reintentos.ts';
import type { Entorno } from '../comun/estado.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazarElCampo } from '../comun/resultado.ts';
import type { CasosDeSesiones } from '../comun/sesiones.ts';
import { enDominioSegunLaRegla } from '../diag/regla-del-diagnostico.ts';

type PeticionEstudiar = Parameters<CasosDeSesiones['estudiarInstruccion']>[0];

/**
 * `estudiarInstruccion`: el contrato está en `CasosDeSesiones`. Con `enDominioSegunLaRegla` (`lado:
 * 'tras_el_diagnostico'`) rechaza el dominio y el diagnóstico pendiente; después, un objetivo que no está en el
 * contenido con `rechazarElCampo('objetivo', 'No existe el objetivo «<objetivo>» en este dominio.')`, como
 * `escribirAutoexplicacion`. Si va bien, y solo entonces, con una sesión en curso la cambia con
 * `colaTrasEstudiarInstruccion` (solo la cola) y acepta `null`.
 */
export function estudiarInstruccion(entorno: Entorno, peticion: PeticionEstudiar): Resultado<null> {
  return enDominioSegunLaRegla(entorno, { dominio: peticion.dominio, lado: 'tras_el_diagnostico' }, (situacion) => {
    if (!situacion.contenido.objetivos.some((objetivo) => objetivo.id === peticion.objetivo)) {
      return rechazarElCampo('objetivo', `No existe el objetivo «${peticion.objetivo}» en este dominio.`);
    }
    const { enCurso } = situacion.estado.sesion;
    // Solo si va bien, y solo la cola: la sesión (lo que se presenta) queda como estaba (AYUD-4).
    if (enCurso !== undefined) {
      situacion.estado.sesion.cambiar({
        ...enCurso,
        cola: colaTrasEstudiarInstruccion(enCurso.cola, peticion.objetivo),
      });
    }
    return aceptar(null);
  });
}
