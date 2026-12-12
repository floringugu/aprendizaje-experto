import type { Dependencias } from '../../../../src/aplicacion/comun/dependencias.ts';
import type { Ficheros, ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { REGLAS_DE_PRUEBA } from './revision-fabricas.ts';

/** El momento que da el reloj de `dependenciasDePrueba`. */
export const AHORA = new Date('2026-01-01T00:00:00Z');

/**
 * Los parámetros del planificador (PLAN) y las reglas del nombre y del icono de un objetivo (MATE-10). Responder un ítem programa su repaso y eso lee la configuración, y
 * los tests de las sesiones no la traen. Llevan también las semanas de retención que lee la tarjeta de Hoy. Con SM-2 como principal, FSRS (cuyo puerto de este relleno falla si
 * se usa) sigue sin usarse; el horizonte, «1 semana», solo se lee si el ítem es un problema. Quien necesite
 * otros valores los pasa en `leer`, que gana.
 */
export const PARAMETROS_DEL_PLANIFICADOR: ParametrosJson = {
  planificador_algoritmo: { valor: { principal: 'sm2', alternativa: 'fsrs' } },
  intervalo_repaso_por_horizonte: {
    valor: [{ horizonte: '1 semana', horizonte_dias: 7, fraccion_usada: 0.3 }],
  },
  // La tarjeta de los rangos que Hoy enseña la primera vez dice las semanas de retención (PANT-12.5): sin ellas, Hoy no abre.
  retencion_diferida_semanas: { valor: [1, 4] },
  // Las pantallas de la práctica enseñan cada objetivo por su nombre y su icono (PANT-14.1): para ello leen las reglas del nombre.
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_PRUEBA.maximo },
  catalogo_iconos_objetivo: { valor: REGLAS_DE_PRUEBA.catalogo },
  // Material dice de cada PDF largo sus páginas y lo que lleva redactado (MATE-2.30): para ello lee el máximo por borrador.
  maximo_paginas_por_borrador: { valor: 20 },
  // Declarar la confianza comprueba que cae en la escala (CALI-1.2).
  escala_confianza: { valor: { minimo: 0, maximo: 100, unidad: '%' } },
};

const sinUso = (): never => {
  throw new Error('Este test no usa este puerto');
};

/**
 * Las dependencias de un test de las sesiones: solo hacen algo los ficheros, el reloj (siempre `AHORA`)
 * y los parámetros, que se leen con `leer` en cada llamada (con los del planificador de fondo, ver
 * `PARAMETROS_DEL_PLANIFICADOR`). El resto es relleno, y usarlo es un error.
 */
export function dependenciasDePrueba(ficheros: Ficheros, leer: () => ParametrosJson): Dependencias {
  return {
    ficheros,
    reloj: { ahora: () => AHORA },
    leerParametros: () => ({ ...PARAMETROS_DEL_PLANIFICADOR, ...leer() }),
    direccion: 'http://192.168.1.20:3000',
    planificadorFsrs: { programar: sinUso, recalcular: sinUso },
    sorteo: { elegir: sinUso },
    optimizadorFsrs: { optimizar: sinUso, pesosPorDefecto: sinUso },
    leerIa: () => undefined,
    leerIaDeExamenes: () => undefined,
    libreOffice: { instalado: () => Promise.resolve(false), convertirAPdf: sinUso },
    web: { descargar: () => Promise.resolve(undefined) },
    claudeCode: { iniciarSesion: sinUso, estado: () => Promise.resolve({ iniciada: false }) },
    temporizador: { programar: () => () => undefined },
  };
}
