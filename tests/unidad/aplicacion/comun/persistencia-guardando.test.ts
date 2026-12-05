import { describe, expect, it } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso, guardandoProgreso, guardarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import type { Ficheros } from '../../../../src/aplicacion/comun/puertos.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import { LUNES, intento, personaConDeTodo } from './persistencia-fabricas.ts';

// `guardandoProgreso` (PANT-2): guarda `progreso.json` cuando un caso de uso ha cambiado el progreso. Aquí se
// prueba con casos de uso inventados, que cambian o no la persona; con la aplicación de verdad, en
// persistencia-aplicacion.test.ts.

/** Los ficheros en memoria, con las escrituras contadas y la posibilidad de hacer fallar al disco. */
function discoDePrueba() {
  const { ficheros: enMemoria, contenidos } = ficherosEnMemoria();
  const estado = { escrituras: 0, discoLleno: false };
  const ficheros: Ficheros = {
    leer: (ruta) => enMemoria.leer(ruta),
    escribir: (ruta, bytes) => {
      if (estado.discoLleno) {
        throw new Error('disco lleno');
      }
      estado.escrituras += 1;
      enMemoria.escribir(ruta, bytes);
    },
  };
  return { ficheros, contenidos, estado };
}

/** Los ítems de los intentos que hay en `progreso.json` ahora, en orden. */
function itemsGuardados(ficheros: Ficheros): string[] {
  const persona = cargarProgreso(ficheros);
  if (!persona.ok) {
    throw new Error(`progreso.json no se puede cargar: ${persona.motivo}`);
  }
  return persona.valor.estadoDe('ficticio').respuestas.intentos.map((registrado) => registrado.item);
}

/** Unos casos de uso de prueba sobre `persona`: unos cambian su progreso y otros no, síncronos o asíncronos. */
function casosSobre(persona: EstadoPersona) {
  const { respuestas } = persona.estadoDe('ficticio');
  const registrar = (item: string): string => {
    respuestas.registrarIntento(intento(item));
    return `registrado ${item}`;
  };
  return {
    nombre: 'casos de prueba',
    limite: 5,
    registrar,
    registrarTres: (): number => {
      ['I1', 'I2', 'I3'].forEach(registrar);
      return respuestas.intentos.length;
    },
    mirar: (): number => respuestas.intentos.length,
    presentar: (item: string): void => {
      respuestas.marcarEnCurso(item);
      respuestas.guardarRespuesta(item, { fecha: LUNES, contexto: 'practica', respuesta: 'a' });
    },
    eco: (primero: unknown, segundo: unknown): readonly unknown[] => [primero, segundo],
    cambiarYFallar: (): never => {
      registrar('I1');
      throw new Error('falló tras cambiar');
    },
    fallarSinCambiar: (): never => {
      throw new Error('falló sin cambiar');
    },
    registrarMasTarde: async (): Promise<string> => {
      await Promise.resolve();
      registrar('I1');
      await Promise.resolve();
      registrar('I2');
      return 'listo';
    },
    registrarYRechazar: async (): Promise<never> => {
      await Promise.resolve();
      registrar('I1');
      return Promise.reject(new Error('rechazó tras cambiar'));
    },
    mirarMasTarde: async (): Promise<number> => {
      await Promise.resolve();
      return respuestas.intentos.length;
    },
  };
}

/** Los casos de uso de prueba envueltos con una persona nueva y un disco que cuenta sus escrituras. */
function montar() {
  const persona = new EstadoPersona();
  const disco = discoDePrueba();
  const casos = guardandoProgreso(casosSobre(persona), persona, disco.ficheros);
  return { persona, casos, ...disco };
}

describe('guardandoProgreso: guarda cuando un caso de uso cambia el progreso', () => {
  it('@PANT-2.2 guarda el intento antes de devolver el resultado del caso de uso', () => {
    const { casos, ficheros, estado } = montar();
    expect(casos.registrar('I1')).toBe('registrado I1');
    expect(estado.escrituras).toBe(1);
    expect(itemsGuardados(ficheros)).toStrictEqual(['I1']);
  });

  it('un caso de uso que solo mira no escribe nada', () => {
    const { casos, estado, contenidos } = montar();
    expect(casos.mirar()).toBe(0);
    expect(estado.escrituras).toBe(0);
    expect(contenidos.size).toBe(0);
  });

  it('lo que no se guarda no cuenta: presentar un ítem y guardar su respuesta pendiente no escribe', () => {
    const { casos, estado } = montar();
    casos.presentar('I1');
    expect(estado.escrituras).toBe(0);
  });

  it('varios cambios en un mismo caso de uso se guardan con una sola escritura', () => {
    const { casos, estado, ficheros } = montar();
    expect(casos.registrarTres()).toBe(3);
    expect(estado.escrituras).toBe(1);
    expect(itemsGuardados(ficheros)).toStrictEqual(['I1', 'I2', 'I3']);
  });

  it('cada caso que cambia escribe una vez y el que no cambia no escribe', () => {
    const { casos, estado, ficheros } = montar();
    casos.registrar('I1');
    casos.mirar();
    casos.registrar('I2');
    casos.mirar();
    casos.presentar('I3');
    expect(estado.escrituras).toBe(2);
    expect(itemsGuardados(ficheros)).toStrictEqual(['I1', 'I2']);
  });

  it('lo que ya había al envolver los casos no se escribe hasta que un caso cambia algo, y entonces va todo', () => {
    const persona = new EstadoPersona();
    persona.estadoDe('ficticio').respuestas.registrarIntento(intento('I0'));
    const { ficheros, estado } = discoDePrueba();
    const casos = guardandoProgreso(casosSobre(persona), persona, ficheros);
    casos.mirar();
    expect(estado.escrituras).toBe(0);
    casos.registrar('I1');
    expect(estado.escrituras).toBe(1);
    expect(itemsGuardados(ficheros)).toStrictEqual(['I0', 'I1']);
  });

  it('la persona cargada de progreso.json no se vuelve a escribir al abrirla, con todo lo que se recargó', () => {
    const { ficheros, estado } = discoDePrueba();
    guardarProgreso(ficheros, personaConDeTodo());
    estado.escrituras = 0;
    const cargada = cargarProgreso(ficheros);
    if (!cargada.ok) throw new Error(cargada.motivo);
    const casos = guardandoProgreso(casosSobre(cargada.valor), cargada.valor, ficheros);
    casos.mirar();
    expect(estado.escrituras).toBe(0);
    casos.registrar('I9');
    expect(estado.escrituras).toBe(1);
  });

  it('los casos originales no cambian: llamarlos sin envolver no escribe', () => {
    const persona = new EstadoPersona();
    const { ficheros, estado } = discoDePrueba();
    const originales = casosSobre(persona);
    guardandoProgreso(originales, persona, ficheros);
    originales.registrar('I1');
    expect(estado.escrituras).toBe(0);
  });
});

describe('guardandoProgreso: lo que no es una llamada normal', () => {
  it('un caso asíncrono guarda cuando termina, no al empezar, y quien espera ya lo ve escrito', async () => {
    const { casos, estado, ficheros } = montar();
    const promesa = casos.registrarMasTarde();
    expect(estado.escrituras).toBe(0);
    const visto = await promesa.then((resultado) => ({ resultado, escrituras: estado.escrituras }));
    expect(visto).toStrictEqual({ resultado: 'listo', escrituras: 1 });
    expect(itemsGuardados(ficheros)).toStrictEqual(['I1', 'I2']);
  });

  it('un caso asíncrono que rechaza guarda lo que cambió y deja que el rechazo siga, con su mismo error', async () => {
    const { casos, estado, ficheros } = montar();
    const rechazo = await casos.registrarYRechazar().then(
      () => undefined,
      (error: unknown) => ({ error, escrituras: estado.escrituras }),
    );
    expect(rechazo?.escrituras).toBe(1);
    expect(rechazo?.error).toStrictEqual(new Error('rechazó tras cambiar'));
    expect(itemsGuardados(ficheros)).toStrictEqual(['I1']);
  });

  it('un caso asíncrono que no cambia nada no escribe y devuelve su resultado', async () => {
    const { casos, estado } = montar();
    expect(await casos.mirarMasTarde()).toBe(0);
    expect(estado.escrituras).toBe(0);
  });

  it('un caso que lanza tras cambiar guarda lo cambiado y el error sigue su camino', () => {
    const { casos, estado, ficheros } = montar();
    expect(() => casos.cambiarYFallar()).toThrow('falló tras cambiar');
    expect(estado.escrituras).toBe(1);
    expect(itemsGuardados(ficheros)).toStrictEqual(['I1']);
  });

  it('un caso que lanza sin cambiar nada no escribe y el error sigue su camino', () => {
    const { casos, estado } = montar();
    expect(() => casos.fallarSinCambiar()).toThrow('falló sin cambiar');
    expect(estado.escrituras).toBe(0);
  });

  it('si el disco falla al guardar, el error sube y el caso siguiente, aunque solo mire, lo vuelve a intentar', () => {
    const { casos, estado, ficheros } = montar();
    estado.discoLleno = true;
    expect(() => casos.registrar('I1')).toThrow('disco lleno');
    estado.discoLleno = false;
    casos.mirar();
    expect(estado.escrituras).toBe(1);
    expect(itemsGuardados(ficheros)).toStrictEqual(['I1']);
    casos.mirar();
    expect(estado.escrituras).toBe(1);
  });
});

describe('guardandoProgreso: lo que pasa por los casos de uso sin cambiar', () => {
  it('las propiedades que no son funciones se copian tal cual, y no falta ninguna', () => {
    const { casos, persona, ficheros } = montar();
    expect(casos.nombre).toBe('casos de prueba');
    expect(casos.limite).toBe(5);
    expect(Object.keys(casos)).toStrictEqual(Object.keys(casosSobre(persona)));
    expect(typeof casos.registrar).toBe('function');
    expect(ficheros.leer('progreso.json')).toBeUndefined();
  });

  it('una propiedad que es un objeto se copia por referencia, sin envolverla', () => {
    const persona = new EstadoPersona();
    const { ficheros } = discoDePrueba();
    const configuracion = { clave: 'valor' };
    const casos = guardandoProgreso({ configuracion }, persona, ficheros);
    expect(casos.configuracion).toBe(configuracion);
  });

  it('los argumentos llegan al caso y su resultado vuelve, los dos tal cual', () => {
    const { casos } = montar();
    const primero = { uno: 1 };
    const segundo = ['dos'];
    const resultado = casos.eco(primero, segundo);
    expect(resultado[0]).toBe(primero);
    expect(resultado[1]).toBe(segundo);
    expect(resultado).toHaveLength(2);
  });

  it('un caso sin argumentos se llama sin argumentos', () => {
    const persona = new EstadoPersona();
    const { ficheros } = discoDePrueba();
    const casos = guardandoProgreso({ cuantos: (...recibidos: unknown[]) => recibidos.length }, persona, ficheros);
    expect(casos.cuantos()).toBe(0);
    expect(casos.cuantos(1, 2, 3)).toBe(3);
  });
});
