import { describe, expect, it } from 'vitest';
import { EstadoPersona, enDominio, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ElementoSesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import type { NombreEIcono } from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
import { elementosDePractica } from '../../../../src/aplicacion/recu/primera-sesion.ts';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, item, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';

// La autoexplicación de la instrucción en la primera sesión de un objetivo (AYUD-6.1, 6.2, 6.6, 6.7).

const DOMINIO = 'ficticio';
// El nombre y el icono llegan ya resueltos a `elementosDePractica` (PANT-14.1): el de cada objetivo lo da quien lo llama.
const NOMBRES = new Map<string, NombreEIcono>([
  ['O1', { nombre: 'Límites', icono: 'i1' }],
  ['O2', { nombre: 'Derivadas', icono: 'i2' }],
]);
const PARAMETROS: ParametrosJson = { numero_prepreguntas: { valor: 1 } };

function entornoEn(fase: Fase): Entorno {
  const { ficheros } = ficherosEnMemoria();
  const items = [problema('P1'), item('H1'), problema('P2')];
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1', [ejemplo('E1')]), objetivo('O2')], items }), DOMINIO);
  const entorno: Entorno = {
    dependencias: dependenciasDePrueba(ficheros, () => PARAMETROS),
    persona: new EstadoPersona(),
  };
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, fase);
  return entorno;
}

function nombreDe(id: string): NombreEIcono {
  const nombre = NOMBRES.get(id);
  if (nombre === undefined) throw new Error(`El test no tiene nombre para ${id}`);
  return nombre;
}

function elementosDe(entorno: Entorno, id = 'O1'): readonly ElementoSesion[] {
  const resultado = enDominio(entorno, DOMINIO, (situacion) => {
    const delObjetivo = situacion.contenido.objetivos.find((candidato) => candidato.id === id);
    if (delObjetivo === undefined) throw new Error(`El contenido de prueba no tiene ${id}`);
    return aceptar(elementosDePractica(entorno, situacion, { ...delObjetivo, ...nombreDe(id) }));
  });
  if (!resultado.ok) throw new Error(`Se esperaba éxito y fue un rechazo: ${resultado.motivo}`);
  return resultado.valor;
}

const tipos = (elementos: readonly ElementoSesion[]): string[] => elementos.map(({ tipo }) => tipo);

describe('elementosDePractica: la autoexplicación de la instrucción', () => {
  it('@AYUD-6.1 en la fase novato no hay ninguna', () => {
    expect(tipos(elementosDe(entornoEn('novato')))).not.toContain('autoexplicacion');
  });

  it.each<Fase>(['intermedio', 'avanzado_experto'])(
    '@AYUD-6.2 @AYUD-6.7 en la fase %s va justo detrás de la instrucción y antes de cualquier ejemplo',
    (fase) => {
      const elementos = elementosDe(entornoEn(fase));
      const posicion = tipos(elementos).indexOf('instruccion');
      expect(elementos[posicion + 1]).toStrictEqual({
        tipo: 'autoexplicacion',
        objetivo: 'O1',
        nombre: 'Límites',
        icono: 'i1',
      });
      expect(tipos(elementos).indexOf('ejemplo')).toBeGreaterThan(posicion + 1);
      expect(tipos(elementos).filter((tipo) => tipo === 'autoexplicacion')).toHaveLength(1);
    },
  );

  it('@AYUD-6.5 fuera de la primera sesión del objetivo no se pide', () => {
    const entorno = entornoEn('intermedio');
    entorno.persona.estadoDe(DOMINIO).respuestas.registrarIntento({
      fecha: AHORA,
      contexto: 'practica',
      item: 'H1',
      objetivo: 'O1',
      correcta: true,
      pasosRetirados: 0,
    });
    expect(tipos(elementosDe(entorno))).not.toContain('autoexplicacion');
  });

  it('@AYUD-4.5 un objetivo dominado en el diagnóstico no la pide', () => {
    const entorno = entornoEn('intermedio');
    entorno.persona
      .estadoDe(DOMINIO)
      .avance.cambiarDominado({ fecha: AHORA, objetivo: 'O1', dominado: true, acierto: 1 });
    expect(tipos(elementosDe(entorno))).not.toContain('autoexplicacion');
  });

  it('lleva el objetivo de su sesión y no el de otro', () => {
    expect(elementosDe(entornoEn('intermedio'), 'O2')).toContainEqual({
      tipo: 'autoexplicacion',
      objetivo: 'O2',
      nombre: 'Derivadas',
      icono: 'i2',
    });
  });
});
