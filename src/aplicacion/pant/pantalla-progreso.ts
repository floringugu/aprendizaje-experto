import { CENTESIMAS_POR_UNIDAD } from '../../dominio/comun/unidades.ts';
import { fechasDeRetencion, pruebaDeRetencionEnCurso } from '../../dominio/mast/criterio-dominio.ts';
import { ICONO_DE_RESPALDO } from '../../dominio/mate/nombre-e-icono.ts';
import { nombreDeRespaldo } from '../../dominio/pant/nombre-de-respaldo.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import { parametroListaNumerica, parametroNumerico } from '../comun/parametros.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar } from '../comun/resultado.ts';
import type { ProgresoObjetivo } from '../mast/dominio.ts';
import { consultarProgreso } from '../mast/progreso.ts';
import { rangoDelObjetivo } from '../mast/rangos.ts';
import { leerMesa } from '../mate/mesa-guardada.ts';
import { reglasDeNombre } from '../mate/nombres-de-objetivos.ts';
import { nombresDeLosObjetivos, type NombreEIcono } from '../mate/propuestas-de-nombre.ts';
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
    const nombres = nombresDeLosObjetivosDe(entorno, situacion, dominio);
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
  readonly nombres: ReadonlyMap<string, NombreEIcono>;
}

// El nombre y el icono de cada objetivo (PANT-14.2). Con la mesa leída, los de `nombresDeLosObjetivos` (que ya llevan el respaldo
// de los objetivos sin nombre). Si la mesa no se puede leer (por ejemplo, un borrador roto), el mapa va vacío y cada fila usa el
// respaldo de su instrucción (PANT-14.3): «Progreso» no se cae por un fichero de la revisión de MATE.
function nombresDeLosObjetivosDe(
  entorno: Entorno,
  situacion: Situacion,
  dominio: string,
): ReadonlyMap<string, NombreEIcono> {
  const maximo = maximoDelNombre(entorno);
  const mesa = leerMesa(entorno.dependencias.ficheros, dominio);
  if (!mesa.ok) {
    return new Map(situacion.contenido.objetivos.map(({ id, instruccion }) => [id, respaldoDe(instruccion, maximo)]));
  }
  return new Map(nombresDeLosObjetivos(mesa.valor.mesa, maximo).map(({ objetivo, ...nombre }) => [objetivo, nombre]));
}

function maximoDelNombre(entorno: Entorno): number {
  return reglasDeNombre(entorno.dependencias.leerParametros()).maximo;
}

function respaldoDe(instruccion: string, maximo: number): NombreEIcono {
  return { nombre: nombreDeRespaldo(instruccion, maximo), icono: ICONO_DE_RESPALDO };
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
    // Todo objetivo del contenido tiene entrada en el mapa; el respaldo evita un `undefined` si el contenido y la mesa discreparan.
    ...(nombres.get(objetivo) ?? respaldoDe(objetivo, maximoDelNombre(entorno))),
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
