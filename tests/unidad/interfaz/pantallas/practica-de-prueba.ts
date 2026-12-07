// Las piezas que comparten los tests de la Sesión de práctica: ítems presentados, el modelo de un paso y la cabecera de
// las maquetas. No es un fichero de tests: vitest solo recoge los *.test.ts.
import type { Feedback, ItemPresentado, Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import type { ModeloDePractica, PasoDePractica } from '../../../../src/aplicacion/pant/pantallas.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/pant-practica.ts';
import type { FeedbackGuardado } from '../../../../src/interfaz/pantallas/pant-practica.ts';
import type { Pagina, PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { Mesa } from '../../../../src/aplicacion/mate/mesa.ts';
import { dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { escribirMesa } from '../../aplicacion/comun/revision-fabricas.ts';
import { DOMINIO_DE_PRUEBA, PARAMETROS_DE_PRUEBA, emparejarOtroMovil, paginaSincrona } from './peticion-de-prueba.ts';
import { TEMA_BASE } from '../../aplicacion/pant/tema-de-prueba.ts';

/** Un texto con los cinco caracteres que el HTML escapa, y cómo queda ya escapado. */
export const RARO = `a<"&'>b`;
export const RARO_ESCAPADO = 'a&lt;&quot;&amp;&#39;&gt;b';

/** Un ítem de elegir entre las opciones «a» y «b», como el que presenta la aplicación (sin la respuesta correcta). */
export const ITEM_CON_OPCIONES: ItemPresentado = {
  id: 'I1',
  enunciado: 'Enunciado de I1',
  opciones: ['a', 'b'],
  acciones: ['responder'],
};

/** Los ítems numéricos: con unidad se escribe el número y la unidad; sin ella, solo el número. */
export const ITEM_NUMERICO_CON_UNIDAD: ItemPresentado = {
  id: 'N1',
  enunciado: '¿Cuánto vale g?',
  entrada: 'numero_con_unidad',
  acciones: ['responder'],
};
export const ITEM_NUMERICO: ItemPresentado = { ...ITEM_NUMERICO_CON_UNIDAD, id: 'N2', entrada: 'numero' };

/** Un ítem de respuesta escrita: ni opciones ni entrada numérica. */
export const ITEM_ESCRITO: ItemPresentado = { id: 'E1', enunciado: 'Define R1', acciones: ['responder'] };

/** El título de la cabecera de cada sesión. */
export const TITULO_DE_LA_SESION: Readonly<Record<Sesion['tipo'], string>> = {
  diagnostico: 'Diagnóstico',
  practica: 'Sesión de práctica',
  repaso: 'Repaso',
  retencion: 'Prueba de retención',
};

/** El modelo de la práctica de `DOMINIO_DE_PRUEBA`, en ese paso, de una sesión de práctica salvo que se diga otra. */
export function modeloDePractica(paso: PasoDePractica, sesion: Sesion['tipo'] = 'practica'): ModeloDePractica {
  return { pantalla: 'practica', tema: TEMA_BASE, dominio: DOMINIO_DE_PRUEBA, sesion, paso };
}

/** El feedback de la aplicación para un ítem de opciones: `correcta` es «a». */
export function feedbackDe(correcta: boolean, parte: Partial<Feedback> = {}): Feedback {
  return { correcta, respuestaCorrecta: 'a', explicacion: 'Porque a cumple la regla R1.', ...parte };
}

/** Lo que guarda la pantalla tras responder `respuesta` al ítem de opciones. */
export function guardadoDe(
  respuesta: string,
  feedback: Feedback,
  sesion: Sesion['tipo'] = 'practica',
): FeedbackGuardado {
  return { item: ITEM_CON_OPCIONES, respuesta, feedback, sesion };
}

/** La cabecera de las maquetas, con el título de la sesión. */
export function cabecera(sesion: Sesion['tipo']): string {
  return (
    '<div class="cabecera"><a class="boton boton--secundario boton--icono" href="/" aria-label="Terminar la sesión">' +
    '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>' +
    `<h1 class="titulo-barra">${TITULO_DE_LA_SESION[sesion]}</h1></div>`
  );
}

/** Lo que la pantalla da en un `GET`: `consulta` es la parte de la URL tras `?`, como `dominio=ficticio`. */
export function pedir(base: PeticionDePantalla, consulta: string): Resultado<Pagina> {
  return paginaSincrona(pantalla, { ...base, parametros: new URLSearchParams(consulta) });
}

/** Envía el formulario `campos` a la acción `ruta` y devuelve la ruta a la que redirige. */
export function enviar(base: PeticionDePantalla, ruta: string, campos: Readonly<Record<string, string>>): string {
  const accion = pantalla.acciones?.[ruta];
  if (accion === undefined) {
    throw new Error(`La pantalla no tiene la acción ${ruta}`);
  }
  const destino = accion({ ...base, parametros: new URLSearchParams(campos) });
  if (typeof destino !== 'string') {
    throw new Error(`La acción ${ruta} es asíncrona: este ayudante es solo para las síncronas`);
  }
  return destino;
}

/** La ruta de la práctica del dominio de las pruebas, y la misma con el feedback guardado. */
export const RUTA_DE_LA_PRACTICA = `/practica?dominio=${DOMINIO_DE_PRUEBA}`;
export const RUTA_DEL_FEEDBACK = `${RUTA_DE_LA_PRACTICA}&paso=feedback`;

/** El cuerpo de `GET /practica?<consulta>`, por defecto el del dominio de las pruebas; falla si la pantalla rechaza. */
export function cuerpoDe(base: PeticionDePantalla, consulta = `dominio=${DOMINIO_DE_PRUEBA}`): string {
  const pagina = pedir(base, consulta);
  if (!pagina.ok) {
    throw new Error(`La pantalla rechazó ${consulta}: ${pagina.motivo}`);
  }
  return pagina.valor.cuerpo;
}

/** El ítem que la práctica presenta ahora (el del `<input name="item">`), o `undefined` si no presenta ninguno. */
export function itemActual(base: PeticionDePantalla): string | undefined {
  return /name="item" value="([^"]*)"/.exec(cuerpoDe(base))?.[1];
}

/** La ruta de la acción que da por estudiada la instrucción de un objetivo. */
export const INSTRUCCION_ESTUDIADA = '/practica/instruccion-estudiada';

/** La persona estudia la instrucción de `objetivo` en `DOMINIO_DE_PRUEBA`; devuelve la ruta a la que redirige. */
export function estudiarLaInstruccion(base: PeticionDePantalla, objetivo = 'O1'): string {
  return enviar(base, INSTRUCCION_ESTUDIADA, { dominio: DOMINIO_DE_PRUEBA, objetivo });
}

/** Responde `item` y declara toda la confianza, con los dos formularios seguidos; devuelve la ruta que da el segundo. */
export function responderYDeclarar(base: PeticionDePantalla, item: string, respuesta: string): string {
  const campos = { dominio: DOMINIO_DE_PRUEBA, item };
  enviar(base, '/practica/responder', { ...campos, respuesta });
  return enviar(base, '/practica/confianza', { ...campos, confianza: '100' });
}

/**
 * Responde con `respuesta` los dos ítems del diagnóstico (I1 e I2) con toda la confianza y lo cierra. Con «a», la
 * correcta, el objetivo O1 queda dominado; con «b», sigue por trabajar.
 */
export function cerrarElDiagnostico(base: PeticionDePantalla, respuesta: string): void {
  for (const item of ['I1', 'I2']) {
    responderYDeclarar(base, item, respuesta);
  }
  enviar(base, '/practica/terminar-diagnostico', { dominio: DOMINIO_DE_PRUEBA });
}

/**
 * Escribe `mesa` como el contenido de `DOMINIO_DE_PRUEBA`, cierra el diagnóstico fallando («b») y empieza la práctica:
 * la petición que sigue es la de una persona con la primera sesión recién abierta.
 */
export function peticionConLaPracticaEmpezada(mesa: Mesa): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesa, DOMINIO_DE_PRUEBA);
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => PARAMETROS_DE_PRUEBA));
  const base = { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams() };
  cerrarElDiagnostico(base, 'b');
  enviar(base, '/practica/empezar', { dominio: DOMINIO_DE_PRUEBA });
  return base;
}
