import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { consultarSesion, sesionEnCursoDe } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { colaInicial, colaTrasEstudiar } from '../../../../src/dominio/recu/reintentos.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';

const DOMINIO = 'ficticio';

/** Un entorno con el diagnóstico ya terminado, que es cuando hay sesiones. */
function entornoDePractica(): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(
    ficheros,
    mesaDe({}, { objetivos: [objetivo('O1', [ejemplo('E1')])], items: [item('I1'), item('I2')] }),
    DOMINIO,
  );
  const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
  return entorno;
}

/** Lo que queda por presentar de la sesión en curso. */
function porPresentar(entorno: Entorno) {
  const sesion = consultarSesion(entorno, { dominio: DOMINIO });
  expect(sesion.ok).toBe(true);
  return sesion.ok ? sesion.valor.elementos : [];
}

describe('la sesión en curso con ejemplos resueltos', () => {
  const presentadoE1 = {
    id: 'E1',
    objetivo: 'O1',
    nombre: 'Nombre de O1',
    icono: 'i1',
    pasos: ['P1'],
    instruccionesAutoexplicacion: [],
  };
  const presentadoI1 = { id: 'I1', enunciado: 'a', acciones: ['responder'] } as const;
  const presentadoI2 = { id: 'I2', enunciado: 'b', acciones: ['responder'] } as const;
  const sesion: Sesion = {
    tipo: 'practica',
    intercalada: false,
    elementos: [
      { tipo: 'ejemplo', ejemplo: presentadoE1 },
      { tipo: 'item', item: presentadoI1 },
      { tipo: 'ejemplo', ejemplo: presentadoE1 },
      { tipo: 'item', item: presentadoI2 },
    ],
  };

  it('@AYUD-1.1 la cola de la sesión recién iniciada lleva los ejemplos donde estaban', () => {
    expect(sesionEnCursoDe(sesion).cola.pendientes).toStrictEqual([
      { ejemplo: 'E1' },
      { item: 'I1', reintento: false },
      { ejemplo: 'E1' },
      { item: 'I2', reintento: false },
    ]);
  });

  it('@AYUD-1.1 consultarSesion devuelve ejemplos e ítems en el orden de la cola', () => {
    const entorno = entornoDePractica();
    entorno.persona.estadoDe(DOMINIO).sesion.cambiar(sesionEnCursoDe(sesion));
    expect(porPresentar(entorno)).toStrictEqual(sesion.elementos);
  });

  it('@AYUD-1.1 un ejemplo estudiado ya no queda por presentar y los ítems siguen donde estaban', () => {
    const entorno = entornoDePractica();
    const estado = entorno.persona.estadoDe(DOMINIO).sesion;
    const enCurso = sesionEnCursoDe(sesion);
    estado.cambiar({ ...enCurso, cola: colaTrasEstudiar(enCurso.cola, 'E1') });
    expect(porPresentar(entorno)).toStrictEqual([
      { tipo: 'item', item: presentadoI1 },
      { tipo: 'ejemplo', ejemplo: presentadoE1 },
      { tipo: 'item', item: presentadoI2 },
    ]);
  });

  it('@AYUD-1.1 un ítem y un ejemplo con el mismo id se presentan cada uno como lo que es', () => {
    const entorno = entornoDePractica();
    const mismoId = { ...presentadoI1, id: 'E1' };
    const conMismoId: Sesion = {
      ...sesion,
      elementos: [
        { tipo: 'ejemplo', ejemplo: presentadoE1 },
        { tipo: 'item', item: mismoId },
      ],
    };
    entorno.persona.estadoDe(DOMINIO).sesion.cambiar(sesionEnCursoDe(conMismoId));
    expect(porPresentar(entorno)).toStrictEqual(conMismoId.elementos);
  });

  it('@AYUD-1.1 un ejemplo de la cola que no es de la sesión no sale', () => {
    const entorno = entornoDePractica();
    entorno.persona.estadoDe(DOMINIO).sesion.cambiar({ sesion, cola: colaInicial([{ ejemplo: 'E9' }, 'I1']) });
    expect(porPresentar(entorno)).toStrictEqual([{ tipo: 'item', item: presentadoI1 }]);
  });
});
