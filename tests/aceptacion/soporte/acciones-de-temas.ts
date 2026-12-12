import assert from 'node:assert/strict';
import type { ModeloDeAjustes } from '../../../src/aplicacion/pant/pantallas.ts';
import type { Tema } from '../../../src/aplicacion/pant/preferencias.ts';
import type {
  BorradorDeTema,
  CampoEditable,
  ColoresDelTema,
  NombreDeBloque,
  NombreDeTemaBase,
  OpcionDeTema,
  SelectorDeTema,
  TemaVisible,
} from '../../../src/aplicacion/pant/temas.ts';
import type { Umbrales } from './comprobacion-de-tema.ts';
import { presente } from './comprobar.ts';
import { mundo } from './mundo.ts';
import { modeloDePantalla } from './pantalla-abierta.ts';
import { BLOQUES, borradorDeFabrica, coloresDeFabrica, esTemaBase } from './temas-de-fabrica.ts';

// Lo que hacen y miran los pasos de los temas (PANT-4 a PANT-8), por los casos de uso de `Aplicacion`, pidiendo las pantallas desde el propio PC.

/**
 * Un paso «Dado» deja la acción en la cola de la preparación; uno «Cuando» la ejecuta al momento, tras la preparación. Los pasos
 * que se escriben igual en uno y en otro («empieza un tema personal a partir de…») llaman a esta función.
 */
export function ahora(accion: () => void): void {
  const actual = mundo();
  if (actual.tipoPasoActual === 'Context') {
    actual.preparar(accion);
    return;
  }
  actual.listo();
  accion();
}

/** El modelo de Ajustes que ve la persona en el propio PC. */
export function ajustes(): ModeloDeAjustes {
  const modelo = modeloDePantalla(mundo(), { nombre: 'ajustes' });
  if (modelo.pantalla !== 'ajustes') {
    throw new Error(`Se pidió Ajustes y la aplicación dio la pantalla «${modelo.pantalla}»`);
  }
  return modelo;
}

/** El selector de tema de Ajustes: sin él, todavía no hay temas que elegir. */
export function selector(): SelectorDeTema {
  return presente(ajustes().selectorDeTema, 'el selector de tema en el modelo de Ajustes');
}

export function personales(): readonly OpcionDeTema[] {
  return selector().opciones.filter((opcion) => opcion.personal);
}

/** La opción del selector con ese nombre; si no está, falla el paso. */
export function opcion(nombre: string): OpcionDeTema {
  return presente(
    selector().opciones.find((candidata) => candidata.nombre === nombre),
    `«${nombre}» en el selector de tema`,
  );
}

/** El tema personal con el que trabaja la persona; si no hay ninguno, falla el paso. */
export function ultimoNombre(): string {
  return presente(mundo().temas.ultimoNombre, 'ningún tema personal con el que trabajar');
}

const MODOS_DEL_FEATURE: Readonly<Record<string, Tema>> = {
  automático: 'automatico',
  claro: 'claro',
  oscuro: 'oscuro',
};

/** El modo tal como lo escribe el feature. */
export function aModo(texto: string): Tema {
  return presente(MODOS_DEL_FEATURE[texto], `ningún modo llamado «${texto}»`);
}

function numeroDe(parametro: string): number {
  const valor = mundo().parametros[parametro]?.valor;
  assert.equal(typeof valor, 'number', `El parámetro ${parametro} no es un número`);
  return valor as number;
}

/** Los tres números de `config/parametros/` con los que se mide un tema. */
export function umbrales(): Umbrales {
  return {
    texto: numeroDe('contraste_minimo_texto'),
    control: numeroDe('contraste_minimo_foco_y_bordes'),
    distancia: numeroDe('distancia_minima_daltonismo'),
  };
}

export function numeroDeTemas(parametro: 'tamano_maximo_fichero_tema_bytes' | 'maximo_temas_personales'): number {
  return numeroDe(parametro);
}

/** El campo del editor tal como lo escribe el feature: «el acento», «el fondo» o «el bloque «cielo»». */
export function aCampo(texto: string): CampoEditable {
  if (texto === 'el acento') {
    return 'acento';
  }
  if (texto === 'el fondo') {
    return 'fondo';
  }
  const bloque = /^el bloque «([^»]*)»$/u.exec(texto)?.[1];
  const conocido = BLOQUES.find((candidato) => candidato === bloque);
  return `bloque-${presente(conocido, `ningún campo llamado «${texto}»`)}`;
}

/** El borrador con un solo color cambiado. */
export function conCambio(borrador: BorradorDeTema, campo: CampoEditable, color: string): BorradorDeTema {
  if (campo === 'fondo' || campo === 'acento') {
    return { ...borrador, [campo]: color };
  }
  const bloque = campo.slice('bloque-'.length) as NombreDeBloque;
  return { ...borrador, bloques: { ...borrador.bloques, [bloque]: color } };
}

/** Lo que cambia la persona en un tema nuevo de fábrica: el acento. */
export function temaDeFabrica(base: NombreDeTemaBase, acento?: string): BorradorDeTema {
  const borrador = borradorDeFabrica(base);
  return acento === undefined ? borrador : { ...borrador, acento };
}

interface PeticionDeGuardado {
  readonly nombre: string;
  readonly borrador: BorradorDeTema;
  readonly reemplaza?: string | undefined;
}

/** Guarda un tema personal y recuerda lo que respondió la aplicación y, si lo aceptó, el tema tal como quedó. */
export function guardarTema(peticion: PeticionDeGuardado): void {
  const temas = mundo().temas;
  const resultado = mundo().listo().guardarTemaPersonal(peticion);
  temas.ultimo = resultado;
  if (resultado.ok) {
    temas.ultimoNombre = peticion.nombre;
    temas.guardados.set(peticion.nombre, { borrador: peticion.borrador, colores: resultado.valor.colores });
  }
}

/** Guarda un tema personal que parte de uno de fábrica y falla el paso si la aplicación no lo acepta. */
export function guardarTemaAceptado(nombre: string, borrador: BorradorDeTema): void {
  guardarTema({ nombre, borrador });
  assert.equal(mundo().temas.ultimo?.ok, true, `La aplicación no guardó el tema «${nombre}»`);
}

/** Los colores con que quedó un tema personal cuando la persona lo guardó. */
export function coloresGuardados(nombre: string): ColoresDelTema {
  return presente(mundo().temas.guardados.get(nombre), `el tema «${nombre}» guardado`).colores;
}

/** Anota cuántos temas personales hay, para ver después que no se añadió ni se quitó ninguno. */
export function anotarPersonales(): void {
  mundo().temas.personalesAntes = personales().length;
}

/** Lo que dice la última respuesta: aceptó o rechazó con esa causa. */
export function esperarRechazo(causa: string): void {
  const ultimo = presente(mundo().temas.ultimo, 'ninguna respuesta a lo último que se pidió');
  assert.deepEqual({ ok: ultimo.ok, causa: ultimo.causa }, { ok: false, causa });
}

/** Los temas con los que se pintan las tres pantallas, tal como los da cada modelo. */
export function temasDeLasPantallas(): TemaVisible[] {
  const actual = mundo();
  return [{ nombre: 'hoy' }, { nombre: 'practica', dominio: actual.dominio }, { nombre: 'ajustes' }].map((pantalla) =>
    presente(
      modeloDePantalla(actual, { nombre: pantalla.nombre as 'hoy', dominio: pantalla.dominio }).tema,
      `el tema en la pantalla «${pantalla.nombre}»`,
    ),
  );
}

/** Los colores que ha de tener un tema: los de fábrica, o los del selector si es uno personal. */
export function coloresEsperados(nombre: string): TemaVisible['colores'] {
  return esTemaBase(nombre) ? coloresDeFabrica(nombre) : opcion(nombre).colores;
}
