// El nivel experto lo dan los exámenes finales aprobados (TARE-3), que todavía no se implementan. Lo
// que ya se sabe es que el criterio de dominio no basta: dominar todos los objetivos, aun en la fase
// avanzado/experto, no da el nivel experto (@MAST-6.5).
import type { Entorno } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import type { NivelExperto } from './tareas.ts';

/** Mientras no haya exámenes finales, nadie cumple la definición operativa. */
export function evaluarNivelExperto(entorno: Entorno, peticion: PeticionDominio): Resultado<NivelExperto> {
  return enDominio(entorno, peticion.dominio, () =>
    aceptar({
      cumpleDefinicionOperativa: false,
      avisos: ['nivel_experto_lo_dan_examenes_finales'],
      otroAprobadoDesde: undefined,
    }),
  );
}
