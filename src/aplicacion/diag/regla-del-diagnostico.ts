import type { Entorno, EstadoDominio, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import type { Resultado } from '../comun/resultado.ts';
import { rechazar } from '../comun/resultado.ts';

// La regla del diagnóstico (@DIAG-1.1): hasta que la persona termina el diagnóstico de un dominio, en él solo
// hace el diagnóstico; después, ya no lo repite. Este módulo es el único que la comprueba y el único que dice
// por qué rechaza. Los casos de uso declaran de qué lado de la regla están y no repiten la comprobación.

// Las dos frases con las que la regla rechaza. Solo salen de aquí, por `motivoDeLaRegla`.
const MOTIVO_DIAGNOSTICO_PENDIENTE = 'Primero hay que terminar el diagnóstico.';
const MOTIVO_DIAGNOSTICO_TERMINADO = 'El diagnóstico de este dominio ya está terminado.';

/** De qué lado de la regla está lo que pide un caso de uso. */
export type LadoDeLaRegla = 'en_el_diagnostico' | 'tras_el_diagnostico';

/**
 * ¿Sigue pendiente el diagnóstico de este dominio? Para los casos que no rechazan, sino que cambian lo que hacen
 * o lo que devuelven (`abrirDominio`, `consultarSesion`, `registrarIntentoYReevaluar`).
 */
export function diagnosticoPendiente(estado: EstadoDominio): boolean {
  return estado.avance.fase === 'diagnostico';
}

/**
 * El motivo para no hacer en este estado algo del `lado` dado, o `undefined` si la regla lo permite:
 * «Primero hay que terminar el diagnóstico.» si pide `tras_el_diagnostico` y sigue pendiente, y «El diagnóstico
 * de este dominio ya está terminado.» si pide `en_el_diagnostico` y ya no lo está.
 */
export function motivoDeLaRegla(estado: EstadoDominio, lado: LadoDeLaRegla): string | undefined {
  const pendiente = diagnosticoPendiente(estado);
  if (pendiente && lado === 'tras_el_diagnostico') {
    return MOTIVO_DIAGNOSTICO_PENDIENTE;
  }
  if (!pendiente && lado === 'en_el_diagnostico') {
    return MOTIVO_DIAGNOSTICO_TERMINADO;
  }
  return undefined;
}

/** En qué dominio y de qué lado de la regla actúa un caso de uso. */
interface DondeActua {
  readonly dominio: string;
  readonly lado: LadoDeLaRegla;
}

/**
 * Como `enDominio`, y además rechaza con `motivoDeLaRegla` antes de llamar a `caso` si la regla no permite el
 * `lado` dado. El orden de los rechazos es el de antes: primero el dominio y su contenido, después la regla.
 */
export function enDominioSegunLaRegla<T>(
  entorno: Entorno,
  donde: DondeActua,
  caso: (situacion: Situacion) => Resultado<T>,
): Resultado<T> {
  return enDominio(entorno, donde.dominio, (situacion) => {
    const motivo = motivoDeLaRegla(situacion.estado, donde.lado);
    return motivo === undefined ? caso(situacion) : rechazar(motivo);
  });
}
