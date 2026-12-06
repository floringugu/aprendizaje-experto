import { colaTrasAutoexplicar } from '../../dominio/recu/reintentos.ts';
import type { Entorno } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazarElCampo } from '../comun/resultado.ts';
import type { CasosDeAutoexplicaciones } from './autoexplicaciones.ts';

type Peticion = Parameters<CasosDeAutoexplicaciones['escribirAutoexplicacion']>[0];

/**
 * `escribirAutoexplicacion`: rechaza un dominio que no se abre, un objetivo que no existe en él (`campo` `objetivo`) y
 * un texto vacío o de solo espacios (`campo` `texto`, AYUD-6.8), por este orden y sin tocar nada. Si no, apunta la
 * autoexplicación con la fecha del reloj y el texto tal cual (AYUD-6.3) y saca de la cola de la sesión en curso la petición de
 * ese objetivo, si la tiene. No escribe ninguna respuesta ni cambia los pasos retirados, el dominio ni la fase, y no
 * devuelve ningún feedback (AYUD-6.4).
 */
function escribir(entorno: Entorno, peticion: Peticion): Resultado<null> {
  return enDominio(entorno, peticion.dominio, ({ contenido, estado }) => {
    if (!contenido.objetivos.some((objetivo) => objetivo.id === peticion.objetivo)) {
      return rechazarElCampo('objetivo', `No existe el objetivo «${peticion.objetivo}» en este dominio.`);
    }
    if (peticion.texto.trim() === '') {
      return rechazarElCampo('texto', 'Escribe algo con tus palabras para seguir.');
    }
    estado.autoexplicaciones.registrar({
      fecha: entorno.dependencias.reloj.ahora(),
      objetivo: peticion.objetivo,
      texto: peticion.texto,
    });
    const { enCurso } = estado.sesion;
    if (enCurso !== undefined) {
      estado.sesion.cambiar({ ...enCurso, cola: colaTrasAutoexplicar(enCurso.cola, peticion.objetivo) });
    }
    return aceptar(null);
  });
}

/** Los casos de las autoexplicaciones de la persona (AYUD-6). */
export const crearCasosDeAutoexplicaciones: (entorno: Entorno) => CasosDeAutoexplicaciones = (entorno) => ({
  escribirAutoexplicacion: (peticion) => escribir(entorno, peticion),
});
