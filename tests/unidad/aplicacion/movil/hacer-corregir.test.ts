import { describe, expect, it } from 'vitest';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { hacerCorregir } from '../../../../src/aplicacion/movil/hacer-corregir.ts';
import type { ResultadoDeCorregirEnLaNube } from '../../../../src/aplicacion/movil/resultados.ts';
import { ABIERTA, RESPUESTA_DE_LA_ABIERTA, iaQueDa } from '../recu/preguntas-abiertas-ayudantes.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { codificar, objetivo, problema } from '../comun/revision-fabricas.ts';
import { contextoDePrueba, peticionDe } from './contexto-de-prueba.ts';

const DOMINIO = 'ficticio';

/** Los valores de config/parametros/ que usa la corrección: 3 pasadas y 1 nivel de diferencia como mucho. */
const PARAMETROS: ParametrosJson = {
  correcciones_por_pregunta_abierta: { valor: 3 },
  diferencia_maxima_nota_dudosa: { valor: 1 },
};

/** Un dominio aprobado con la pregunta abierta A1 y un problema cerrado, X1. */
function ficherosConAbierta() {
  const memoria = ficherosEnMemoria();
  const contenido = {
    dominio: DOMINIO,
    objetivos: [objetivo('O1')],
    categorias: [],
    items: [{ ...problema(ABIERTA), respuesta: RESPUESTA_DE_LA_ABIERTA }, problema('X1')],
    tareas: [],
  };
  memoria.ficheros.escribir(`contenido/${DOMINIO}.json`, codificar(contenido));
  return memoria;
}

const corregir = (campos: Readonly<Record<string, unknown>> = {}) =>
  peticionDe('p1', 'corregir', {
    dominio: DOMINIO,
    item: ABIERTA,
    respuesta: 'Mi respuesta',
    confianza: 3,
    respondida: '2026-03-09',
    ...campos,
  });

describe('hacerCorregir', () => {
  it('@MOVI-3.2 corrige con la IA y devuelve la corrección de RECU-7.9, no el intento', async () => {
    const ia = iaQueDa(2, 2, 2);
    const { contexto } = contextoDePrueba({ ficheros: ficherosConAbierta(), ia, parametros: () => PARAMETROS });

    const desenlace = await hacerCorregir(contexto, corregir());

    expect(desenlace.estado).toBe('hecha');
    const { correccion } = desenlace.resultado as unknown as ResultadoDeCorregirEnLaNube;
    expect(correccion.item).toBe(ABIERTA);
    expect(correccion.resultado).toBe('acertada');
    expect(correccion.notaDudosa).toBe(false);
    expect(correccion.respuestaDeReferencia).toBe(RESPUESTA_DE_LA_ABIERTA.referencia);
    expect(correccion.avisos).toHaveLength(1);
    expect(ia.peticiones).toHaveLength(3);
    expect(ia.peticiones[0]?.respuesta).toBe('Mi respuesta');
    // La IA no sabe qué nivel basta: la rúbrica que recibe va sin `nivel_que_basta` (RECU-7.1).
    expect(JSON.stringify(ia.peticiones[0])).not.toContain('nivel_que_basta');
  });

  it('@MOVI-3.2 un fallo y una nota dudosa salen como la corrección, no como error', async () => {
    const memoria = ficherosConAbierta();
    const fallo = contextoDePrueba({ ficheros: memoria, ia: iaQueDa(1, 1, 1), parametros: () => PARAMETROS });
    const dudosa = contextoDePrueba({ ficheros: memoria, ia: iaQueDa(0, 2, 1), parametros: () => PARAMETROS });

    const caso = async (contexto: typeof fallo.contexto) =>
      ((await hacerCorregir(contexto, corregir())).resultado as unknown as ResultadoDeCorregirEnLaNube).correccion;

    expect((await caso(fallo.contexto)).resultado).toBe('fallada');
    const dudosaCorregida = await caso(dudosa.contexto);
    expect(dudosaCorregida.resultado).toBe('dudosa');
    expect(dudosaCorregida.notaDudosa).toBe(true);
  });

  it('@RECU-7.11 lee las cifras de la corrección en cada petición', async () => {
    let pasadas = 3;
    const ia = iaQueDa(2, 2, 2);
    const { contexto } = contextoDePrueba({
      ficheros: ficherosConAbierta(),
      ia,
      parametros: () => ({ ...PARAMETROS, correcciones_por_pregunta_abierta: { valor: pasadas } }),
    });

    await hacerCorregir(contexto, corregir());
    pasadas = 1;
    await hacerCorregir(contexto, corregir());

    // Tres pasadas la primera vez y una la segunda.
    expect(ia.peticiones).toHaveLength(4);
  });

  it('@RECU-7.2 una respuesta en blanco es un error respuesta_en_blanco y no llama a la IA', async () => {
    const ia = iaQueDa(2, 2, 2);
    const { contexto } = contextoDePrueba({ ficheros: ficherosConAbierta(), ia, parametros: () => PARAMETROS });

    for (const respuesta of ['', '  \n\t ', 7]) {
      const desenlace = await hacerCorregir(contexto, corregir({ respuesta }));

      expect(desenlace).toEqual({
        estado: 'error',
        resultado: {
          motivo: 'respuesta_en_blanco',
          texto: 'La respuesta al ítem A1 está en blanco: escribe algo antes de enviarla.',
        },
      });
    }
    expect(ia.peticiones).toHaveLength(0);
  });

  it('@MOVI-3.3 sin IA configurada, error ia_no_pudo con la frase de RECU-7.8', async () => {
    const { contexto } = contextoDePrueba({ ficheros: ficherosConAbierta(), parametros: () => PARAMETROS });

    const desenlace = await hacerCorregir(contexto, corregir());

    expect(desenlace).toEqual({
      estado: 'error',
      resultado: { motivo: 'ia_no_pudo', texto: 'La IA no ha podido corregir el ítem A1.' },
    });
  });

  it('@MOVI-3.3 si ninguna pasada se pudo leer, error ia_no_pudo', async () => {
    const { contexto } = contextoDePrueba({
      ficheros: ficherosConAbierta(),
      ia: iaQueDa(),
      parametros: () => PARAMETROS,
    });

    const desenlace = await hacerCorregir(contexto, corregir());

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado['motivo']).toBe('ia_no_pudo');
  });

  it('@MOVI-3.3 un ítem que no existe o no es abierto da pieza_no_encontrada, sin llamar a la IA', async () => {
    const ia = iaQueDa(2, 2, 2);
    const { contexto } = contextoDePrueba({ ficheros: ficherosConAbierta(), ia, parametros: () => PARAMETROS });

    const cerrado = await hacerCorregir(contexto, corregir({ item: 'X1' }));
    const inexistente = await hacerCorregir(contexto, corregir({ item: 'Z9' }));

    for (const desenlace of [cerrado, inexistente]) {
      expect(desenlace.estado).toBe('error');
      expect(desenlace.resultado['motivo']).toBe('pieza_no_encontrada');
      expect(desenlace.resultado['texto']).toEqual(expect.stringContaining('no es una pregunta abierta'));
    }
    expect(ia.peticiones).toHaveLength(0);
  });

  it('@MOVI-3.3 un dominio que no cabe en una ruta se rechaza con su campo, sin leer nada', async () => {
    const { contexto } = contextoDePrueba({ ficheros: ficherosConAbierta(), ia: iaQueDa(2, 2, 2) });

    const desenlace = await hacerCorregir(contexto, corregir({ dominio: '../fuera' }));

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado['motivo']).toBe('dominio');
  });

  it('@MOVI-3.3 un aprobado que no se puede leer devuelve el rechazo de MATE tal cual', async () => {
    const memoria = ficherosEnMemoria();
    memoria.ficheros.escribir(`contenido/${DOMINIO}.json`, new TextEncoder().encode('esto no es JSON'));
    const { contexto } = contextoDePrueba({ ficheros: memoria, ia: iaQueDa(2, 2, 2) });

    const desenlace = await hacerCorregir(contexto, corregir());

    expect(desenlace.estado).toBe('error');
    expect(desenlace.resultado['texto']).toEqual(expect.stringContaining('No se puede leer contenido/ficticio.json'));
  });
});
