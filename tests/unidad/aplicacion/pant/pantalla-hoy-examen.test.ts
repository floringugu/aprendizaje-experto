import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { Ficheros } from '../../../../src/aplicacion/comun/puertos.ts';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { modeloDeHoy } from '../../../../src/aplicacion/pant/pantalla-hoy.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';

// El «Examen final» en el modelo de Hoy (ticket `tare-examen-pantallas`): `examenFinal` de un dominio en curso sale de
// `consultarOfertaExamenFinal`. Va en su fichero porque `pantallas.test.ts` ya está en el límite de líneas.

const DOMINIO = 'ficticio';
const OBJETIVOS = ['O3', 'O1', 'O2'];
/** Cuántas veces lee el contenido Hoy antes de preguntar por la oferta: abrir, progreso, repasos y rango del dominio. */
const LECTURAS_ANTES_DE_LA_OFERTA = 4;
const MESA = mesaDe({}, { objetivos: OBJETIVOS.map((id) => objetivo(id)), items: [item('H1')] });

/** Un entorno con `ficticio` guardado y apuntado, y la persona en la fase `intermedio` con los objetivos dados dominados. */
function entornoConDominados(dominados: readonly string[], ficheros: Ficheros): Entorno {
  const dependencias = dependenciasDePrueba(ficheros, () => ({ retencion_diferida_semanas: { valor: [1] } }));
  const entorno: Entorno = { dependencias, persona: new EstadoPersona() };
  const { avance } = entorno.persona.estadoDe(DOMINIO);
  avance.cambiarFase(AHORA, 'intermedio');
  for (const id of dominados) {
    avance.cambiarDominado({ fecha: AHORA, objetivo: id, dominado: true, acierto: 1 });
  }
  return entorno;
}

function ficherosConElDominio(): Ficheros {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, MESA, DOMINIO);
  apuntarDominio(ficheros, DOMINIO);
  return ficheros;
}

describe('modeloDeHoy: el examen final de un dominio en curso (@TARE-2.1, @TARE-2.2)', () => {
  it('con todos los objetivos dominados se ofrece', () => {
    const entorno = entornoConDominados(OBJETIVOS, ficherosConElDominio());
    expect(modeloDeHoy(entorno).dominios).toMatchObject([{ estado: 'en_curso', examenFinal: 'ofrecido' }]);
  });

  it('con algún objetivo sin dominar, aparece al dominar todos', () => {
    const entorno = entornoConDominados(['O3', 'O1'], ficherosConElDominio());
    expect(modeloDeHoy(entorno).dominios).toMatchObject([{ estado: 'en_curso', examenFinal: 'al_dominar_todos' }]);
  });

  it('si la consulta de la oferta rechaza, el dominio sigue en curso y sale como al dominar todos', () => {
    const ficheros = ficherosConElDominio();
    // Las cuatro primeras lecturas del contenido (abrir, progreso, repasos y rango del dominio) lo ven; la de la oferta ya no.
    let lecturas = 0;
    const sinContenidoAlFinal: Ficheros = {
      leer: (ruta) => {
        lecturas += ruta === `contenido/${DOMINIO}.json` ? 1 : 0;
        return ruta === `contenido/${DOMINIO}.json` && lecturas > LECTURAS_ANTES_DE_LA_OFERTA
          ? undefined
          : ficheros.leer(ruta);
      },
      escribir: (ruta, bytes) => {
        ficheros.escribir(ruta, bytes);
      },
    };
    const entorno = entornoConDominados(OBJETIVOS, sinContenidoAlFinal);
    expect(modeloDeHoy(entorno).dominios).toMatchObject([{ estado: 'en_curso', examenFinal: 'al_dominar_todos' }]);
  });
});
