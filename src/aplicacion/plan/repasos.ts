// Los repasos programados de un dominio: las pruebas de retención de los objetivos dominados (MAST-7) y
// el siguiente repaso de cada ítem, que programa el planificador al responder (PLAN, planificador.ts).
//
// Las pruebas no se guardan: se calculan al consultarlas, con la fecha en que cada objetivo quedó
// dominado y las semanas que dice ahora la configuración. Así un cambio en la configuración cuenta
// enseguida, y un objetivo que pierde el dominio deja de tener pruebas sin que nadie las borre.
import { fechasDeRetencion } from '../../dominio/mast/criterio-dominio.ts';
import { esReservado } from '../../dominio/mast/transferencia.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import { parametroListaNumerica } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import type { Repaso } from '../comun/sesiones.ts';

/**
 * Una prueba de retención de cada objetivo dominado por cada valor de `retencion_diferida_semanas`,
 * contada desde que quedó dominado (@MAST-7.1, @MAST-7.3), también si fue en el diagnóstico. Contarla
 * desde esa fecha es extrapolación del autor: el informe da las semanas, pero no desde cuándo.
 *
 * Después, un `Repaso` de clase `repaso` por cada ítem programado (`estado.repasos.todos`), con su
 * objetivo, en el orden en que se programaron. Solo los ítems que siguen en el contenido aprobado y no son
 * reservados: nada del borrador (@PLAN-4.1) ni de lo que se quitó del contenido.
 */
export function consultarRepasos(entorno: Entorno, peticion: PeticionDominio): Resultado<readonly Repaso[]> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const semanas = parametroListaNumerica(entorno.dependencias.leerParametros(), 'retencion_diferida_semanas');
    return aceptar([...pruebasDeRetencion(situacion, semanas), ...repasosDeItems(situacion)]);
  });
}

function pruebasDeRetencion({ contenido, estado }: Situacion, semanas: readonly number[]): readonly Repaso[] {
  return contenido.objetivos.flatMap((objetivo) => {
    const dominadoEl = estado.avance.dominadoDesde(objetivo.id);
    if (dominadoEl === undefined) {
      return [];
    }
    return fechasDeRetencion(dominadoEl, semanas).map((fecha): Repaso => ({
      clase: 'retencion',
      objetivo: objetivo.id,
      fecha,
    }));
  });
}

/**
 * El siguiente repaso de cada ítem programado, en el orden en que se programaron. Un ítem que ya no está
 * en el contenido aprobado, o que es reservado, no sale: el estado puede guardar un repaso que el contenido
 * ya no respalda.
 */
function repasosDeItems({ contenido, estado }: Situacion): readonly Repaso[] {
  return [...estado.repasos.todos].flatMap(([id, repaso]) => {
    const item = contenido.items.find((candidato) => candidato.id === id);
    if (item === undefined || esReservado(item)) {
      return [];
    }
    return [{ clase: 'repaso', objetivo: item.objetivo, item: item.id, fecha: repaso.fecha } satisfies Repaso];
  });
}
