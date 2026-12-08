import { CENTESIMAS_POR_UNIDAD } from '../../dominio/comun/unidades.ts';
import { fechasDeRetencion, pruebaDeRetencionEnCurso } from '../../dominio/mast/criterio-dominio.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import { parametroListaNumerica, parametroNumerico } from '../comun/parametros.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import type { ProgresoObjetivo } from '../mast/dominio.ts';
import { consultarProgreso } from '../mast/progreso.ts';
import { rangoDelObjetivo } from '../mast/rangos.ts';
import { nombreEIconoDeCadaObjetivo } from '../mate/nombres-del-contenido.ts';
import type { NombreEIcono } from '../mate/propuestas-de-nombre.ts';
import type { ModeloDeProgreso, ObjetivoDeProgreso } from './pantallas.ts';
import { paradaDeUnObjetivo } from './rangos-visibles.ts';
import { leerTemaElegido } from './selector-de-tema.ts';

/**
 * El modelo de «Progreso» de un dominio (PANT-11): sus objetivos en el orden del contenido, sin cambiar nada del estado.
 * Rechaza un dominio que no existe o cuyo contenido no se puede leer, con el motivo de `consultarProgreso`. Para cada objetivo:
 * - `nombre` e `icono`: los de `nombresDeLosObjetivos(mesa, maximo)` (`src/aplicacion/mate/propuestas-de-nombre.ts`), con la mesa de
 *   `leerMesa` y `reglasDeNombre(leerParametros()).maximo`; el respaldo ya va dentro. Si `leerMesa` rechaza, se usa el nombre de
 *   respaldo con el icono `ICONO_DE_RESPALDO` de la instrucción del contenido;
 * - `color`, `candado`, `rango` e `insignia`: `paradaDeUnObjetivo(estado en la ruta, rangoDelObjetivo(...))`, con `rangoDelObjetivo` de
 *   `src/aplicacion/mast/rangos.ts` llamado dentro de `enDominio`;
 * - `barra`: solo en Bronce (en los tres niveles). `acierto` es el acierto sin ayuda de `consultarProgreso` (0 si aún no se mide),
 *   `umbral` es `umbral_dominio` y `texto` el acierto en porcentaje entero con «%» tras un espacio: «45 %» (PANT-11.4);
 * - `proximaPrueba`: solo en Plata y en Oro, `AAAA-MM-DD` (en UTC) de la primera de `fechasDeRetencion(dominadoDesde, semanas)` cuya
 *   ventana no tiene prueba del objetivo (la ventana de cada intento de retención la da `pruebaDeRetencionEnCurso`, como en
 *   `src/dominio/mast/rangos.ts`; los ítems de una misma prueba cuentan una vez): Plata, la primera; Oro, la segunda (PANT-11.5).
 *   Sin la fecha, la clave no sale.
 * El modelo lleva el tema elegido (`leerTemaElegido`) y ninguna clave de clasificación, comparación, comunidad, racha ni puntos (PANT-11.7).
 */
export function modeloDeProgreso(entorno: Entorno, dominio: string): Resultado<ModeloDeProgreso> {
  const progreso = consultarProgreso(entorno, { dominio });
  if (!progreso.ok) {
    return progreso;
  }
  // `consultarProgreso` ya comprobó que el dominio existe y se lee, así que `enDominio` no rechaza aquí: se usa para tener
  // la situación (contenido y estado) que piden `rangoDelObjetivo` y la fecha de la próxima prueba.
  return enDominio(entorno, dominio, (situacion) => {
    const nombres = nombreEIconoDeCadaObjetivo(entorno.dependencias, dominio, situacion.contenido.objetivos);
    return aceptar({
      pantalla: 'progreso',
      tema: leerTemaElegido(entorno.dependencias.ficheros),
      dominio,
      objetivos: progreso.valor.objetivos.map((fila) => filaDeProgreso({ entorno, situacion, nombres }, fila)),
    });
  });
}

/** Lo que comparten todas las filas de «Progreso»: el entorno, la situación del dominio y el nombre e icono de cada objetivo. */
interface ContextoDeProgreso {
  readonly entorno: Entorno;
  readonly situacion: Situacion;
  readonly nombres: (objetivo: string) => NombreEIcono;
}

// Una fila de «Progreso»: el objetivo con su nombre, su icono, su parada y, según su rango, la barra o la fecha de su próxima
// prueba. Cada clave opcional se añade solo si tiene valor (`exactOptionalPropertyTypes`).
function filaDeProgreso(contexto: ContextoDeProgreso, fila: ProgresoObjetivo): ObjetivoDeProgreso {
  const { entorno, situacion, nombres } = contexto;
  const { objetivo } = fila;
  const calculado = rangoDelObjetivo(entorno, situacion, { objetivo });
  const parada = paradaDeUnObjetivo(fila.estado, calculado);
  const barra = barraDeBronce(entorno, fila, parada.insignia?.rango);
  const proxima = proximaPrueba(contexto, objetivo, parada.insignia?.rango);
  return {
    objetivo,
    ...nombres(objetivo),
    ...parada,
    ...(barra === undefined ? {} : { barra }),
    ...(proxima === undefined ? {} : { proximaPrueba: proxima }),
  };
}

// La barra hacia el umbral de dominio, solo en Bronce (PANT-11.4). Sin acierto medido todavía, empieza en 0.
function barraDeBronce(
  entorno: Entorno,
  fila: ProgresoObjetivo,
  rango: string | undefined,
): ObjetivoDeProgreso['barra'] {
  if (rango !== 'Bronce') {
    return undefined;
  }
  const acierto = fila.aciertoSinAyuda ?? 0;
  return {
    acierto,
    umbral: parametroNumerico(entorno.dependencias.leerParametros(), 'umbral_dominio'),
    texto: `${String(Math.round(acierto * CENTESIMAS_POR_UNIDAD))} %`,
  };
}

// La fecha, `AAAA-MM-DD` en UTC, de la próxima prueba de retención, solo en Plata y en Oro (PANT-11.5): la primera de las fechas de
// retención en cuya ventana aún no hay ninguna prueba; si ya las tienen todas, no hay fecha.
function proximaPrueba(contexto: ContextoDeProgreso, objetivo: string, rango: string | undefined): string | undefined {
  if (rango !== 'Plata' && rango !== 'Oro') {
    return undefined;
  }
  const { estado } = contexto.situacion;
  const dominadoDesde = estado.avance.dominadoDesde(objetivo);
  if (dominadoDesde === undefined) {
    return undefined;
  }
  const semanas = parametroListaNumerica(contexto.entorno.dependencias.leerParametros(), 'retencion_diferida_semanas');
  const fechas = fechasDeRetencion(dominadoDesde, semanas);
  // Como en `rangoDeObjetivo`: una prueba cuenta en la ventana que le toca, y una anterior a la primera fecha no cuenta. Una prueba
  // presenta todos los ítems del objetivo y cada uno es un intento: se cuentan ventanas, no intentos.
  const conPrueba = new Set(
    estado.respuestas.intentos
      .filter((intento) => intento.objetivo === objetivo && intento.contexto === 'retencion')
      .map((intento) => pruebaDeRetencionEnCurso(fechas, intento.fecha)),
  );
  return fechas
    .find((_, posicion) => !conPrueba.has(posicion))
    ?.toISOString()
    .split('T', 1)[0];
}
