import type { Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import { enDominio, EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import { registrarIntentoYReevaluar } from '../../../../src/aplicacion/mast/criterio-dominio.ts';
import { consultarRangoDeObjetivo } from '../../../../src/aplicacion/mast/rangos.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo, reservado } from '../comun/revision-fabricas.ts';
import { DOMINIO } from '../tare/preparacion-examen.ts';

// El dominio de prueba de los rangos de MAST (tests de `rangos.test.ts` y de `rangos-hasta.test.ts`).

// Los rangos de MAST aplicados a la persona (MAST-9 a MAST-12): que se le den a la regla del dominio los ítems, los
// intentos y las cifras de la configuración. Los bordes de la regla los prueban los tests del dominio.

export const DOMINADO = new Date('2026-03-02T09:00:00Z');
export const SEMANA_1 = new Date('2026-03-09T10:00:00Z');
export const SEMANA_4 = new Date('2026-03-30T10:00:00Z');
export const HOY = new Date('2026-04-06T10:00:00Z');

/** Los 20 ítems de O1. */
export const ITEMS_DE_O1 = Array.from({ length: 20 }, (_, posicion) => `I${String(posicion + 1)}`);

export const PARAMETROS: ParametrosJson = {
  umbral_dominio: { valor: 0.85 },
  acierto_examen_final: { valor: 0.85 },
  corte_bronce_ii: { valor: 0.5 },
  corte_bronce_iii: { valor: 0.7 },
  retencion_diferida_semanas: { valor: [1, 4] },
};

export interface Preparado {
  readonly entorno: Entorno;
  readonly contenidos: Map<string, Uint8Array>;
  readonly estado: ReturnType<EstadoPersona['estadoDe']>;
  readonly fijarAhora: (ahora: Date) => void;
}

/**
 * O1 con 20 ítems, O2 con uno que nunca se responde (así O1 dominado no cambia la fase) y otro reservado, y O4 con uno
 * de exploración.
 */
export function preparar(parametros: ParametrosJson = PARAMETROS): Preparado {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const items = [
    ...ITEMS_DE_O1.map((id) => item(id)),
    item('J1', undefined, 'O2'),
    reservado(item('R1', undefined, 'O2')),
    item('K1', undefined, 'O4'),
  ];
  const aprobado = { objetivos: [objetivo('O1'), objetivo('O2'), objetivo('O4')], items };
  escribirMesa(ficheros, mesaDe({}, aprobado), DOMINIO);
  let reloj = DOMINADO;
  const dependencias = { ...dependenciasDePrueba(ficheros, () => parametros), reloj: { ahora: () => reloj } };
  const entorno: Entorno = { dependencias, persona: new EstadoPersona() };
  const estado = entorno.persona.estadoDe(DOMINIO);
  // Fuera del diagnóstico, para que cada intento reevalúe su objetivo.
  estado.avance.cambiarFase(DOMINADO, 'novato');
  return {
    entorno,
    contenidos,
    estado,
    fijarAhora: (ahora) => {
      reloj = ahora;
    },
  };
}

export interface Respuesta {
  readonly item: string;
  readonly objetivo?: string;
  readonly fecha: Date;
  readonly correcta: boolean;
  readonly contexto?: ContextoRespuesta;
}

/** La persona responde el ítem; sin más datos, en la práctica y en O1. Su objetivo se reevalúa, y se fecha con el reloj. */
export function responder(preparado: Preparado, respuesta: Respuesta): void {
  preparado.fijarAhora(respuesta.fecha);
  const { entorno } = preparado;
  enDominio(entorno, DOMINIO, (situacion) => {
    registrarIntentoYReevaluar(entorno, situacion, {
      item: respuesta.item,
      objetivo: respuesta.objetivo ?? 'O1',
      fecha: respuesta.fecha,
      correcta: respuesta.correcta,
      contexto: respuesta.contexto ?? 'practica',
    });
    return aceptar(null);
  });
}

/** Responde los 20 ítems de O1 ese día y acierta los `aciertos` primeros. */
export function responderO1(preparado: Preparado, aciertos: number, fecha: Date = DOMINADO): void {
  ITEMS_DE_O1.forEach((id, posicion) => {
    responder(preparado, { item: id, fecha, correcta: posicion < aciertos });
  });
}

/** Un dominio con O1 dominado el `DOMINADO` (17 de 20 ya es el 85 %). */
export function conO1Dominado(parametros: ParametrosJson = PARAMETROS): Preparado {
  const preparado = preparar(parametros);
  responderO1(preparado, 17);
  return preparado;
}

/** La prueba de retención de O1: acierta ese ítem en esa fecha. */
export function pruebaDeRetencion(preparado: Preparado, fecha: Date, id = 'I1'): void {
  responder(preparado, { item: id, fecha, correcta: true, contexto: 'retencion' });
}

/** El rango de O1 en la fecha dada, con la forma que devuelve la consulta. */
export function rangoDeO1(preparado: Preparado, hoy: Date = HOY): unknown {
  preparado.fijarAhora(hoy);
  const resultado = consultarRangoDeObjetivo(preparado.entorno, { dominio: DOMINIO, objetivo: 'O1' });
  return resultado.ok ? resultado.valor : resultado;
}

/** Lo que una consulta no debe cambiar: el avance, los intentos, los cambios de la persona y los ficheros. */
export function instantanea(preparado: Preparado) {
  return {
    dominados: [...preparado.estado.avance.dominados],
    cambiosFase: preparado.estado.avance.cambiosFase.length,
    intentos: preparado.estado.respuestas.intentos.length,
    cambiosDeLaPersona: preparado.entorno.persona.cambios,
    ficheros: new Map(preparado.contenidos),
  };
}
