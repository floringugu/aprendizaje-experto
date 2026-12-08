import { describe, expect, it } from 'vitest';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { consultarProgreso } from '../../../../src/aplicacion/mast/progreso.ts';
import { modeloDeProgreso } from '../../../../src/aplicacion/pant/pantalla-progreso.ts';
import type { ModeloDeProgreso, ObjetivoDeProgreso } from '../../../../src/aplicacion/pant/pantallas.ts';
import { leerTemaElegido } from '../../../../src/aplicacion/pant/selector-de-tema.ts';
import { codificar, REGLAS_DE_PRUEBA } from '../comun/revision-fabricas.ts';
import {
  conO1Dominado,
  DOMINADO,
  instantanea,
  PARAMETROS,
  preparar,
  pruebaDeRetencion,
  responder,
  responderO1,
  SEMANA_1,
  SEMANA_4,
  type Preparado,
} from '../mast/preparacion-rangos.ts';
import { DOMINIO } from '../tare/preparacion-examen.ts';
import { claves } from './claves-de-un-valor.ts';

// «Progreso» de un dominio (PANT-11): cada objetivo con su parada, su rango, su barra y su próxima prueba, sobre el dominio de
// prueba de los rangos de MAST. En él O1 es el primero (abierto) y O2 y O4 van detrás, así que están cerrados mientras O1 no se
// domine. Los 20 ítems de O1 hacen que 9, 12 y 14 aciertos den 45 %, 60 % y 70 %, y 17 es el umbral del 85 %.

/** La configuración de los rangos con las reglas del nombre y del icono, que lee «Progreso» (MATE-10). */
const PARAMETROS_CON_NOMBRES: ParametrosJson = {
  ...PARAMETROS,
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_PRUEBA.maximo },
  catalogo_iconos_objetivo: { valor: REGLAS_DE_PRUEBA.catalogo },
};

const HORA_DEL_DOMINIO = 'T09:00:00.000Z';

function paraProgreso(parametros: ParametrosJson = PARAMETROS_CON_NOMBRES): Preparado {
  return preparar(parametros);
}

/** Con O1 dominado el 2 de marzo, como `conO1Dominado` pero con la configuración que necesita «Progreso». */
function dominado(parametros: ParametrosJson = PARAMETROS_CON_NOMBRES): Preparado {
  return conO1Dominado(parametros);
}

function modelo(preparado: Preparado): ModeloDeProgreso {
  const resultado = modeloDeProgreso(preparado.entorno, DOMINIO);
  if (!resultado.ok) {
    throw new Error(`Se esperaba el modelo y fue un rechazo: ${resultado.motivo}`);
  }
  return resultado.valor;
}

function fila(preparado: Preparado, objetivo: string): ObjetivoDeProgreso {
  const encontrada = modelo(preparado).objetivos.find((candidata) => candidata.objetivo === objetivo);
  if (encontrada === undefined) {
    throw new Error(`No hay fila de ${objetivo} en «Progreso»`);
  }
  return encontrada;
}

/** Cambia el contenido aprobado de O1, O2 y O4 con los nombres e iconos dados, sin tocar sus ítems. */
function ponerNombres(
  preparado: Preparado,
  nombres: Readonly<Record<string, { nombre: string; icono: string }>>,
): void {
  const { ficheros } = preparado.entorno.dependencias;
  const bytes = ficheros.leer(`contenido/${DOMINIO}.json`);
  const contenido = JSON.parse(new TextDecoder().decode(bytes)) as { objetivos: { id: string }[] };
  const objetivos = contenido.objetivos.map((objetivo) => ({ ...objetivo, ...nombres[objetivo.id] }));
  ficheros.escribir(`contenido/${DOMINIO}.json`, codificar({ ...contenido, objetivos }));
}

/** Comprueba que la fila no trae esa clave: una fila sin insignia, barra o fecha no la lleva ni vacía. */
function sinClave(filaDeProgreso: ObjetivoDeProgreso, clave: string): void {
  expect(Object.keys(filaDeProgreso)).not.toContain(clave);
}

describe('modeloDeProgreso: el dominio y sus objetivos', () => {
  it('rechaza un dominio que no existe, con el motivo de la consulta de progreso', () => {
    const { entorno } = paraProgreso();
    const resultado = modeloDeProgreso(entorno, 'otro');
    expect(resultado.ok).toBe(false);
    expect(resultado).toStrictEqual(consultarProgreso(entorno, { dominio: 'otro' }));
  });

  it('rechaza un dominio cuyo contenido no se puede leer', () => {
    const preparado = paraProgreso();
    preparado.entorno.dependencias.ficheros.escribir(`contenido/${DOMINIO}.json`, codificar({ dominio: DOMINIO }));
    const resultado = modeloDeProgreso(preparado.entorno, DOMINIO);
    expect(resultado.ok).toBe(false);
    expect(resultado.ok ? '' : resultado.motivo).toContain('no cumple el formato');
  });

  it('@PANT-11.1 lleva el dominio, el tema elegido y los objetivos en el orden del contenido', () => {
    const preparado = paraProgreso();
    const { pantalla, dominio, tema, objetivos } = modelo(preparado);
    expect([pantalla, dominio, objetivos.map(({ objetivo }) => objetivo)]).toStrictEqual([
      'progreso',
      DOMINIO,
      ['O1', 'O2', 'O4'],
    ]);
    expect(tema).toStrictEqual(leerTemaElegido(preparado.entorno.dependencias.ficheros));
  });

  it('no cambia nada del estado ni de los ficheros', () => {
    const preparado = dominado();
    const antes = instantanea(preparado);
    modelo(preparado);
    expect(instantanea(preparado)).toStrictEqual(antes);
  });

  it('@PANT-11.7 ninguna clave del modelo habla de clasificación, comparación, comunidad, racha ni puntos', () => {
    const preparado = dominado();
    // El tema se quita: son los colores de la interfaz y no pertenecen al contenido de «Progreso».
    const sinTema = { ...modelo(preparado), tema: undefined };
    expect(
      claves(sinTema).filter((clave) => /clasific|ranking|comparaci|comunidad|racha|punto/iu.test(clave)),
    ).toStrictEqual([]);
  });
});

describe('modeloDeProgreso: la parada de cada objetivo', () => {
  it('@PANT-11.2 @PANT-11.3 @PANT-11.6 sin practicar: gris, sin candado, «Sin practicar», sin insignia, sin barra ni fecha', () => {
    const o1 = fila(paraProgreso(), 'O1');
    expect(o1).toMatchObject({ color: 'sin-rango', candado: false, rango: 'Sin practicar' });
    sinClave(o1, 'insignia');
    sinClave(o1, 'barra');
    sinClave(o1, 'proximaPrueba');
  });

  it('@PANT-11.2 @PANT-11.3 @PANT-11.6 cerrado: gris, con candado, «Cerrado», sin insignia, sin barra ni fecha', () => {
    const o2 = fila(paraProgreso(), 'O2');
    expect(o2).toMatchObject({ color: 'sin-rango', candado: true, rango: 'Cerrado' });
    sinClave(o2, 'insignia');
    sinClave(o2, 'barra');
    sinClave(o2, 'proximaPrueba');
  });

  it.each([
    { aciertos: 9, nivel: 'I', rango: 'Bronce I', texto: '45 %' },
    { aciertos: 12, nivel: 'II', rango: 'Bronce II', texto: '60 %' },
    { aciertos: 14, nivel: 'III', rango: 'Bronce III', texto: '70 %' },
  ])(
    '@PANT-11.2 @PANT-11.3 @PANT-11.4 con $aciertos aciertos de 20: color y medalla de Bronce, «$rango», barra hacia el umbral',
    ({ aciertos, nivel, rango, texto }) => {
      const preparado = paraProgreso();
      responderO1(preparado, aciertos);
      const o1 = fila(preparado, 'O1');
      expect(o1).toMatchObject({
        color: 'rango-bronce',
        candado: false,
        rango,
        insignia: { forma: 'medalla', rango: 'Bronce', nivel },
        barra: { acierto: aciertos / 20, umbral: 0.85, texto },
      });
      sinClave(o1, 'proximaPrueba');
    },
  );

  it('@PANT-11.4 en Bronce sin el acierto medido, la barra empieza en 0 y dice «0 %»', () => {
    const preparado = paraProgreso();
    // Solo cinco de los veinte ítems: hay intentos pero aún no se mide el acierto sin ayuda.
    ['I1', 'I2', 'I3', 'I4', 'I5'].forEach((id) => {
      responder(preparado, { item: id, fecha: DOMINADO, correcta: true });
    });
    expect(fila(preparado, 'O1')).toMatchObject({
      rango: 'Bronce I',
      barra: { acierto: 0, umbral: 0.85, texto: '0 %' },
    });
  });

  it('@PANT-11.4 el umbral de la barra es el `umbral_dominio` de la configuración', () => {
    const preparado = paraProgreso({ ...PARAMETROS_CON_NOMBRES, umbral_dominio: { valor: 0.9 } });
    responderO1(preparado, 9);
    expect(fila(preparado, 'O1').barra).toMatchObject({ umbral: 0.9 });
  });

  it('@PANT-11.5 Plata: la próxima prueba es la primera de retención, una semana después de dominarlo', () => {
    const o1 = fila(dominado(), 'O1');
    expect(o1).toMatchObject({
      color: 'rango-plata',
      candado: false,
      rango: 'Plata',
      insignia: { forma: 'medalla', rango: 'Plata' },
      proximaPrueba: '2026-03-09',
    });
    sinClave(o1, 'barra');
  });

  it('@PANT-11.5 la fecha sale de la configuración: con 2 y 8 semanas, Plata espera a la del 2026-03-16', () => {
    const preparado = dominado({ ...PARAMETROS_CON_NOMBRES, retencion_diferida_semanas: { valor: [2, 8] } });
    expect(fila(preparado, 'O1').proximaPrueba).toBe('2026-03-16');
  });

  it('@PANT-11.5 Oro: con la primera prueba hecha, la próxima es la segunda de retención', () => {
    const preparado = dominado();
    pruebaDeRetencion(preparado, SEMANA_1);
    const o1 = fila(preparado, 'O1');
    expect(o1).toMatchObject({
      color: 'rango-oro',
      rango: 'Oro',
      insignia: { forma: 'medalla', rango: 'Oro' },
      proximaPrueba: '2026-03-30',
    });
    sinClave(o1, 'barra');
  });

  it('@PANT-11.5 una prueba con varios ítems es una sola: Oro sigue con la fecha de la segunda', () => {
    const preparado = dominado();
    for (const id of ['I1', 'I2', 'I3']) {
      pruebaDeRetencion(preparado, SEMANA_1, id);
    }
    expect(fila(preparado, 'O1')).toMatchObject({ rango: 'Oro', proximaPrueba: '2026-03-30' });
  });

  it('@PANT-11.5 con tres semanas, la prueba de la segunda ventana lleva a la fecha de la tercera', () => {
    const preparado = dominado({ ...PARAMETROS_CON_NOMBRES, retencion_diferida_semanas: { valor: [1, 4, 8] } });
    for (const id of ['I1', 'I2']) {
      pruebaDeRetencion(preparado, SEMANA_1, id);
      pruebaDeRetencion(preparado, SEMANA_4, id);
    }
    expect(fila(preparado, 'O1').proximaPrueba).toBe('2026-04-27');
  });

  it('@PANT-11.5 una prueba anterior a la primera fecha no cuenta: sigue en Plata con su primera fecha', () => {
    const preparado = dominado();
    pruebaDeRetencion(preparado, new Date(`2026-03-04${HORA_DEL_DOMINIO}`));
    expect(fila(preparado, 'O1')).toMatchObject({ rango: 'Plata', proximaPrueba: '2026-03-09' });
  });

  it('@PANT-11.6 Diamante: gema, sin barra y sin fecha de prueba', () => {
    const preparado = dominado();
    pruebaDeRetencion(preparado, SEMANA_1);
    pruebaDeRetencion(preparado, SEMANA_4);
    const o1 = fila(preparado, 'O1');
    expect(o1).toMatchObject({
      color: 'rango-diamante',
      candado: false,
      rango: 'Diamante',
      insignia: { forma: 'gema', rango: 'Diamante' },
    });
    sinClave(o1, 'barra');
    sinClave(o1, 'proximaPrueba');
  });

  it('@PANT-11.2 con O1 dominado, O2 se abre y el que sigue detrás de él sigue cerrado', () => {
    const preparado = dominado();
    expect([fila(preparado, 'O2').rango, fila(preparado, 'O4').rango]).toStrictEqual(['Sin practicar', 'Cerrado']);
  });
});

describe('modeloDeProgreso: el nombre y el icono de cada objetivo', () => {
  it('@PANT-14.2 con nombre e icono aprobados, enseña los del contenido', () => {
    const preparado = paraProgreso();
    ponerNombres(preparado, {
      O1: { nombre: 'Límites', icono: 'i1' },
      O2: { nombre: 'Derivadas', icono: 'i2' },
      O4: { nombre: 'Regla de la cadena', icono: 'i1' },
    });
    expect(modelo(preparado).objetivos.map(({ nombre, icono }) => ({ nombre, icono }))).toStrictEqual([
      { nombre: 'Límites', icono: 'i1' },
      { nombre: 'Derivadas', icono: 'i2' },
      { nombre: 'Regla de la cadena', icono: 'i1' },
    ]);
  });

  it('@PANT-14.3 sin nombre ni icono, la instrucción recortada y el icono «tema-general»', () => {
    const preparado = paraProgreso();
    expect(fila(preparado, 'O1')).toMatchObject({ nombre: 'Instrucción de O1', icono: 'tema-general' });
  });

  it('@PANT-14.3 una instrucción más larga que el máximo del nombre se recorta con «…»', () => {
    const preparado = paraProgreso();
    const { ficheros } = preparado.entorno.dependencias;
    const contenido = JSON.parse(new TextDecoder().decode(ficheros.leer(`contenido/${DOMINIO}.json`))) as {
      objetivos: { id: string }[];
    };
    const instruccion = 'Una instrucción muy larga que no cabe en el nombre del objetivo';
    const objetivos = contenido.objetivos.map((o) => (o.id === 'O1' ? { ...o, instruccion } : o));
    ficheros.escribir(`contenido/${DOMINIO}.json`, codificar({ ...contenido, objetivos }));
    expect(fila(preparado, 'O1')).toMatchObject({ nombre: 'Una instrucción muy larga que…', icono: 'tema-general' });
  });

  it('@PANT-14.3 si la mesa no se puede leer, usa el respaldo de la instrucción aunque el objetivo tenga nombre', () => {
    const preparado = paraProgreso();
    ponerNombres(preparado, { O1: { nombre: 'Límites', icono: 'i1' } });
    // Un borrador que no es JSON hace que `leerMesa` rechace; el contenido aprobado sigue siendo válido.
    preparado.entorno.dependencias.ficheros.escribir(
      `contenido/borradores/${DOMINIO}.json`,
      new TextEncoder().encode('esto no es JSON'),
    );
    expect(fila(preparado, 'O1')).toMatchObject({ nombre: 'Instrucción de O1', icono: 'tema-general' });
  });
});
