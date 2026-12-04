import { medirAcierto } from '../../dominio/mast/acierto.ts';
import { objetivosPendientes } from '../../dominio/mast/ruta.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { sinReservados } from '../../dominio/mast/transferencia.ts';
import { itemsDelObjetivo } from '../comun/contenido.ts';
import type { Progreso, ProgresoObjetivo } from './dominio.ts';
import type { Entorno } from '../comun/estado.ts';
import { enDominio, recorridoDeRuta } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';

/**
 * Fase, ruta y estado de cada objetivo. El acierto sin ayuda es el mismo que decide el dominio: sale
 * del último intento de cada ítem no reservado, sin los reintentos de la misma sesión (@MAST-1.2,
 * @MAST-1.8, @MAST-8.2), y no se informa mientras falte alguno (@MAST-1.3). Los pasos retirados salen
 * del diagnóstico (@DIAG-2.5).
 */
export function consultarProgreso(entorno: Entorno, peticion: PeticionDominio): Resultado<Progreso> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const { contenido, estado } = situacion;
    const ids = contenido.objetivos.map((objetivo) => objetivo.id);
    const recorrido = recorridoDeRuta(situacion);
    const ultimoIntento = estado.respuestas.ultimoIntentoDeCadaItem();
    const objetivos = Array.from(recorrido.estados, ([objetivo, estadoEnRuta]): ProgresoObjetivo => ({
      objetivo,
      estado: estadoEnRuta,
      ...medirAcierto(
        itemsDelObjetivo(sinReservados(contenido.items), objetivo).map((item) => item.id),
        ultimoIntento,
      ),
      pasosRetirados: estado.ayuda.pasosRetiradosDe(objetivo),
      // Un objetivo abierto es uno que toca practicar, también si perdió el dominio (@MAST-4.1).
      enColaDePractica: estadoEnRuta === 'abierto',
    }));
    return aceptar(
      sinIndefinidos({
        fase: estado.avance.fase,
        objetivos,
        ruta: objetivosPendientes(ids, estado.avance.dominados),
        objetivoActual: recorrido.actual,
      }),
    );
  });
}
