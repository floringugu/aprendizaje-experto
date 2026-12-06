import type { AperturaSesion, CasosDeBucle, IntencionDelPlan } from './bucle.ts';
import type { ClavePaso } from '../../dominio/bucl/pasos.ts';
import { proximoBucle, tocaElBucle } from '../../dominio/bucl/calendario.ts';
import { siguientePaso } from '../../dominio/bucl/pasos.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazar, rechazarElCampo } from '../comun/resultado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import { ejecutarBucle, empezarBucle } from './ejecucion.ts';

const SIN_BUCLE_EN_CURSO = 'No hay un bucle semanal en curso.';

/** Desde cuándo se cuenta la periodicidad: el inicio del último bucle o, si no hay, el fin del diagnóstico. */
function baseDeLaCuenta({ estado }: Situacion): Date | undefined {
  const finDelDiagnostico = estado.avance.cambiosFase.find((cambio) => cambio.anterior === 'diagnostico')?.fecha;
  return estado.bucle.ultimo?.inicio ?? finDelDiagnostico;
}

/**
 * `abrirSesion` (BUCL-1). La base de la cuenta es el inicio del último bucle y, si no hay ninguno, el fin del
 * diagnóstico (la fecha del primer cambio de fase de `estado.avance.cambiosFase` cuyo `anterior` es
 * `diagnostico`); sin ninguno de los dos, no toca nunca y `proximoBucle` es `ahora` más la periodicidad
 * (`periodicidad_bucle_dias`, leída en cada llamada). Si toca (`tocaElBucle`), empieza un bucle con
 * `empezarBucle` aunque haya otro sin terminar: lo sustituye. `bucles` es 1 si lo ha empezado y 0 si no;
 * `proximoBucle` es el del bucle recién empezado o el de la base; `bucleEnCurso` si queda alguno sin terminar.
 * No cambia nada si no toca.
 */
function abrirSesion(entorno: Entorno, peticion: PeticionDominio): Resultado<AperturaSesion> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const ahora = entorno.dependencias.reloj.ahora();
    const periodicidad = parametroNumerico(entorno.dependencias.leerParametros(), 'periodicidad_bucle_dias');
    const base = baseDeLaCuenta(situacion);
    // Sin base no toca nunca (BUCL-1.3).
    const toca = base !== undefined && tocaElBucle(base, ahora, periodicidad);
    // Empieza uno solo, aunque hayan pasado varias periodicidades: el atraso no se acumula (BUCL-1.2).
    const empezado = toca ? empezarBucle(entorno, situacion) : undefined;
    return aceptar({
      bucles: empezado === undefined ? 0 : 1,
      // Tras empezar, la cuenta parte de su inicio; sin base, de ahora.
      proximoBucle: proximoBucle(empezado?.inicio ?? base ?? ahora, periodicidad),
      bucleEnCurso: situacion.estado.bucle.enCurso !== undefined,
    });
  });
}

/**
 * `avanzarPaso`: el bucle en curso pasa al paso que sigue (`siguientePaso`) y queda guardado con
 * `estado.bucle.irAlPaso`. Rechaza, sin cambiar nada, si no hay bucle en curso («No hay un bucle semanal en
 * curso.») o si va en el último paso («El último paso se acaba con la intención de implementación.»).
 */
function avanzarPaso(entorno: Entorno, peticion: PeticionDominio): Resultado<ClavePaso> {
  return enDominio(entorno, peticion.dominio, ({ estado }) => {
    const enCurso = estado.bucle.enCurso;
    if (enCurso === undefined) return rechazar(SIN_BUCLE_EN_CURSO);
    const siguiente = siguientePaso(enCurso.paso);
    if (siguiente === undefined) return rechazar('El último paso se acaba con la intención de implementación.');
    estado.bucle.irAlPaso(siguiente);
    return aceptar(siguiente);
  });
}

/** El texto que se guarda como intención de la semana, o por qué no se puede terminar (BUCL-3.1, BUCL-3.2). */
function intencionAGuardar(pedida: IntencionDelPlan | undefined, anterior: string | undefined): Resultado<string> {
  if (pedida === undefined) {
    return rechazarElCampo(
      'intencion',
      'Escribe una intención de implementación «si X, entonces Y» para terminar el bucle.',
    );
  }
  if (pedida.accion === 'confirmar_anterior') {
    return anterior === undefined
      ? rechazarElCampo('intencion', 'No hay una intención de la semana anterior que confirmar.')
      : aceptar(anterior);
  }
  const texto = pedida.texto.trim();
  return texto === ''
    ? rechazarElCampo('intencion', 'La intención de implementación no puede estar en blanco.')
    : aceptar(texto);
}

/**
 * `terminarBucle` (BUCL-3.1, BUCL-3.2, BUCL-3.4): termina el bucle en curso con `estado.bucle.terminar`.
 * Rechaza, sin cambiar nada y con su motivo, por este orden: no hay bucle en curso; falta la intención; la
 * intención nueva es un texto en blanco; confirma la anterior y no hay ninguna. Una intención nueva se guarda
 * sin los espacios de los extremos; confirmar la anterior la deja como estaba. No toca otra parte del estado.
 */
function terminarBucle(
  entorno: Entorno,
  peticion: { readonly dominio: string; readonly intencion?: IntencionDelPlan },
): Resultado<null> {
  return enDominio(entorno, peticion.dominio, ({ estado }) => {
    if (estado.bucle.enCurso === undefined) return rechazar(SIN_BUCLE_EN_CURSO);
    const intencion = intencionAGuardar(peticion.intencion, estado.bucle.intencion);
    if (!intencion.ok) return intencion;
    estado.bucle.terminar(intencion.valor);
    return aceptar(null);
  });
}

/** Los casos del bucle de autorregulación (BUCL). `abrirTarjeta` lo conecta `bucl-cierre`. */
export const crearCasosDeBucle: (entorno: Entorno) => CasosDeBucle = (entorno) => ({
  abrirSesion: (peticion) => abrirSesion(entorno, peticion),
  ejecutarBucle: (peticion) => ejecutarBucle(entorno, peticion),
  avanzarPaso: (peticion) => avanzarPaso(entorno, peticion),
  terminarBucle: (peticion) => terminarBucle(entorno, peticion),
  abrirTarjeta: sinImplementar,
});
