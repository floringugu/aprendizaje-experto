import { describe, expect, it } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { LUNES, MARTES, MEMORIA, intento, personaConDeTodo, recargada } from './persistencia-fabricas.ts';

// `EstadoPersona.cambios` (PANT-2): la suma de lo que cuentan las partes que se guardan en progreso.json. Quien
// guarda lo compara con el valor del último guardado para saber si hay algo nuevo (regla que la feature no cubre).

describe('EstadoPersona.cambios: lo que cuenta para guardar progreso.json', () => {
  it('una persona nueva no tiene cambios, y abrir dominios tampoco los crea', () => {
    const persona = new EstadoPersona();
    expect(persona.cambios).toBe(0);
    persona.estadoDe('ficticio');
    persona.estadoDe('otro');
    expect(persona.cambios).toBe(0);
  });

  it('cada intento registrado suma uno', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').respuestas.registrarIntento(intento('I1'));
    expect(persona.cambios).toBe(1);
    persona.estadoDe('ficticio').respuestas.registrarIntento(intento('I2'));
    expect(persona.cambios).toBe(2);
  });

  it('cada cambio de dominado y cada cambio de fase suman uno, y el que no cambia nada no suma', () => {
    const persona = new EstadoPersona();
    const { avance } = persona.estadoDe('ficticio');
    avance.cambiarFase(LUNES, 'novato');
    avance.cambiarDominado({ fecha: LUNES, objetivo: 'O1', dominado: true, acierto: 1 });
    expect(persona.cambios).toBe(2);
    avance.cambiarFase(MARTES, 'novato');
    avance.cambiarDominado({ fecha: MARTES, objetivo: 'O1', dominado: true, acierto: 1 });
    expect(persona.cambios).toBe(2);
  });

  it('cada vez que se fijan pasos retirados suma uno, aunque dejen lo que había', () => {
    const persona = new EstadoPersona();
    const { ayuda } = persona.estadoDe('ficticio');
    ayuda.fijar(new Map([['O1', 2]]));
    expect(persona.cambios).toBe(1);
    ayuda.fijar(new Map([['O1', 2]]));
    ayuda.fijar(new Map());
    expect(persona.cambios).toBe(3);
  });

  it('elegir el horizonte y programar un repaso suman uno cada vez, aunque repitan', () => {
    const persona = new EstadoPersona();
    const { repasos } = persona.estadoDe('ficticio');
    repasos.elegirHorizonte('1 semana');
    repasos.elegirHorizonte('1 semana');
    repasos.programar('I1', { fecha: LUNES, sm2: MEMORIA });
    repasos.programar('I1', { fecha: LUNES, sm2: MEMORIA });
    expect(persona.cambios).toBe(4);
  });

  it('suma los cambios de todos los dominios, y los de uno no se pierden al abrir otro', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').respuestas.registrarIntento(intento('I1'));
    persona.estadoDe('otro').respuestas.registrarIntento(intento('J1'));
    persona.estadoDe('otro').repasos.elegirHorizonte('1 mes');
    persona.estadoDe('tercero');
    expect(persona.cambios).toBe(3);
  });

  it('presentar un ítem, guardar su respuesta pendiente y la sesión en curso no cuentan: no se guardan', () => {
    const persona = new EstadoPersona();
    const { respuestas, sesion } = persona.estadoDe('ficticio');
    respuestas.marcarEnCurso('I1');
    respuestas.guardarRespuesta('I1', { fecha: LUNES, contexto: 'practica', respuesta: 'a' });
    respuestas.olvidarLoQueEstaEnCurso();
    sesion.cambiar(undefined);
    expect(persona.cambios).toBe(0);
  });

  it('con una persona con de todo, suma las cuatro partes de todos los dominios', () => {
    // «ficticio»: 3 intentos, 3 cambios de dominado, 2 de fase, 2 fijados de pasos, 1 horizonte y 3 repasos
    // programados; «otro»: 1 intento.
    expect(personaConDeTodo().cambios).toBe(3 + 3 + 2 + 2 + 1 + 3 + 1);
  });

  it('PANT-2 cargar los pasos retirados guardados no cuenta como cambio: la persona recargada tiene los mismos pasos y 0 cambios de ayuda', () => {
    const persona = personaConDeTodo();
    const vuelta = recargada(persona);
    expect(vuelta.estadoDe('ficticio').ayuda.cambios).toBe(0);
    expect([...vuelta.estadoDe('ficticio').ayuda.todos]).toStrictEqual([...persona.estadoDe('ficticio').ayuda.todos]);
  });

  it('solo crece: leer el estado no lo cambia', () => {
    const persona = personaConDeTodo();
    const antes = persona.cambios;
    persona.estadoDe('ficticio').avance.recorrerRuta(['O1', 'O2']);
    persona.estadoDe('ficticio').respuestas.ultimoIntentoDeCadaItem();
    expect(persona.cambios).toBe(antes);
  });
});
