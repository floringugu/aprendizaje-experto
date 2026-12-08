import { describe, expect, it } from 'vitest';
import { dependenciasDePrueba, AHORA } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo, tarea } from '../comun/revision-fabricas.ts';
import type { Fuente } from '../../../../src/aplicacion/comun/contenido.ts';
import { EstadoPersona, type Entorno, type EstadoDominio } from '../../../../src/aplicacion/comun/estado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { crearCasosDeTareas } from '../../../../src/aplicacion/tare/casos-de-tareas.ts';
import { CAUSA_TAREA_DESCONOCIDA, CAUSA_TAREA_NO_PRACTICADA } from '../../../../src/aplicacion/tare/corregir-tarea.ts';
import type { CasosDeTareas, TareaPresentada } from '../../../../src/aplicacion/tare/tareas.ts';

// Volver a ver una tarea ya practicada (TARE-1.1, ticket `tare-practica-pantallas`): `consultarTarea` la presenta igual
// que `pedirTarea`, sin marcar nada y sin mirar la fase.

const DOMINIO = 'ficticio';
const FUENTE_DEL_INFORME: Fuente = { documento: 'informe-2025.pdf', lugar: 'página 3', fragmento: 'un texto' };

/** Un entorno con el contenido de prueba: objetivo O1 y tareas aprobadas T1 a T3 (T3 con fuente). La persona sigue en la fase inicial. */
function preparar(): { casos: CasosDeTareas; estado: EstadoDominio } {
  const { ficheros } = ficherosEnMemoria();
  const tareas = [tarea('T1'), tarea('T2'), tarea('T3', FUENTE_DEL_INFORME)];
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1')], tareas }), DOMINIO);
  const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
  return { casos: crearCasosDeTareas(entorno), estado: entorno.persona.estadoDe(DOMINIO) };
}

function presentada(resultado: Resultado<TareaPresentada>): TareaPresentada {
  if (resultado.ok) {
    return resultado.valor;
  }
  throw new Error(`Se esperaba una tarea y se rechazó: ${resultado.motivo}`);
}

describe('consultarTarea: vuelve a presentar una tarea ya practicada', () => {
  it('@TARE-1.1 una practicada sale igual que la presentó pedirTarea, con su fuente si la tiene', () => {
    const { casos, estado } = preparar();
    estado.avance.cambiarFase(AHORA, 'avanzado_experto');
    const pedidas = [1, 2, 3].map(() => presentada(casos.pedirTarea({ dominio: DOMINIO })));
    for (const pedida of pedidas) {
      expect(presentada(casos.consultarTarea({ dominio: DOMINIO, tarea: pedida.tarea }))).toStrictEqual(pedida);
    }
    expect(pedidas[2]).toHaveProperty('fuente', FUENTE_DEL_INFORME);
    expect(pedidas[0]).not.toHaveProperty('fuente');
  });

  it('@TARE-1.1 no marca nada: consultar no cambia las practicadas', () => {
    const { casos, estado } = preparar();
    estado.tareas.marcar('T1');
    casos.consultarTarea({ dominio: DOMINIO, tarea: 'T1' });
    casos.consultarTarea({ dominio: DOMINIO, tarea: 'T2' });
    expect([...estado.tareas.practicadas]).toStrictEqual(['T1']);
  });

  it('@TARE-1.1 no exige la fase avanzado_experto', () => {
    const { casos, estado } = preparar();
    estado.tareas.marcar('T2');
    const valor = presentada(casos.consultarTarea({ dominio: DOMINIO, tarea: 'T2' }));
    expect(valor).toMatchObject({ tarea: 'T2', enunciado: 'Enunciado de T2', pideAutoevaluacion: false });
  });

  it('@TARE-1.1 una tarea que no existe rechaza con CAUSA_TAREA_DESCONOCIDA', () => {
    const { casos } = preparar();
    expect(casos.consultarTarea({ dominio: DOMINIO, tarea: 'T9' })).toStrictEqual({
      ok: false,
      causa: CAUSA_TAREA_DESCONOCIDA,
      motivo: 'La tarea T9 no existe en este dominio.',
    });
  });

  it('@TARE-1.1 una tarea aún no practicada rechaza con CAUSA_TAREA_NO_PRACTICADA', () => {
    const { casos } = preparar();
    expect(casos.consultarTarea({ dominio: DOMINIO, tarea: 'T1' })).toStrictEqual({
      ok: false,
      causa: CAUSA_TAREA_NO_PRACTICADA,
      motivo: 'La tarea T1 aún no se te ha presentado: no puedes entregarla.',
    });
  });
});
