import { describe, expect, it } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import { cargarProgreso, guardarProgreso } from '../../../../src/aplicacion/comun/persistencia.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import {
  DOMINIO_VACIO,
  LUNES,
  MARTES,
  MEMORIA,
  PROGRESO_CON_DE_TODO,
  RUTA,
  escrito,
  guardada,
  intento,
  personaConDeTodo,
  recargada,
  resumen,
} from './persistencia-fabricas.ts';

/** El fichero de una persona con un solo dominio, «ficticio», con lo que cambie `cambios` de un dominio vacío. */
const fichero = (cambios: object) => ({ version: 1, dominios: { ficticio: { ...DOMINIO_VACIO, ...cambios } } });

/** Una persona con el dominio «ficticio» abierto y nada más. */
function personaConFicticio(): EstadoPersona {
  const persona = new EstadoPersona();
  persona.estadoDe('ficticio');
  return persona;
}

describe('guardarProgreso: el formato de progreso.json (regla que la feature no cubre)', () => {
  it('escribe la versión y, por su nombre, cada dominio con sus intentos, cambios, pasos retirados y repasos', () => {
    expect(guardada(personaConDeTodo())).toStrictEqual(PROGRESO_CON_DE_TODO);
  });

  it('una persona sin dominios deja la versión y ningún dominio', () => {
    expect(guardada(new EstadoPersona())).toStrictEqual({ version: 1, dominios: {} });
  });

  it('un dominio recién abierto deja sus listas y sus pasos retirados vacíos, y sin horizonte', () => {
    expect(guardada(personaConFicticio())).toStrictEqual(fichero({}));
  });

  it('un intento sin confianza no lleva la propiedad, y uno con confianza 0 la lleva con su 0', () => {
    const persona = personaConFicticio();
    persona.estadoDe('ficticio').respuestas.registrarIntento(intento('I1'));
    persona.estadoDe('ficticio').respuestas.registrarIntento(intento('I2', { confianza: 0 }));
    const sinConfianza = {
      fecha: LUNES.toISOString(),
      contexto: 'practica',
      item: 'I1',
      objetivo: 'O1',
      correcta: true,
      pasosRetirados: 0,
    };
    expect(guardada(persona)).toStrictEqual(
      fichero({ intentos: [sinConfianza, { ...sinConfianza, item: 'I2', confianza: 0 }] }),
    );
  });

  it('un repaso sin tarjeta ni memoria solo lleva su ítem y su fecha, y sin horizonte no lo hay en el fichero', () => {
    const persona = personaConFicticio();
    persona.estadoDe('ficticio').repasos.programar('I1', { fecha: MARTES });
    expect(guardada(persona)).toStrictEqual(
      fichero({ repasos: { items: [{ item: 'I1', fecha: MARTES.toISOString() }] } }),
    );
  });

  it('el horizonte, la tarjeta y la memoria de SM-2 van en su sitio cuando los hay', () => {
    const persona = personaConFicticio();
    const { repasos } = persona.estadoDe('ficticio');
    repasos.elegirHorizonte('1 mes');
    repasos.programar('I1', { fecha: LUNES, sm2: MEMORIA });
    expect(guardada(persona)).toStrictEqual(
      fichero({ repasos: { horizonte: '1 mes', items: [{ item: 'I1', fecha: LUNES.toISOString(), sm2: MEMORIA }] } }),
    );
  });

  it('los pasos retirados van en un objeto por objetivo', () => {
    const persona = personaConFicticio();
    persona.estadoDe('ficticio').ayuda.fijar(
      new Map([
        ['O2', 1],
        ['O1', 0],
      ]),
    );
    expect(guardada(persona)).toStrictEqual(fichero({ pasosRetirados: { O2: 1, O1: 0 } }));
  });

  it('el fichero va sangrado con dos espacios, para poder abrirlo y leerlo a mano', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardarProgreso(ficheros, new EstadoPersona());
    const bytes = contenidos.get(RUTA) ?? new Uint8Array();
    expect(new TextDecoder().decode(bytes)).toBe('{\n  "version": 1,\n  "dominios": {}\n}');
  });

  it('cada vez escribe el fichero entero con lo último: no deja nada de lo guardado antes', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    const persona = personaConFicticio();
    persona.estadoDe('ficticio').respuestas.registrarIntento(intento('I1'));
    guardarProgreso(ficheros, persona);
    persona.estadoDe('otro');
    persona.estadoDe('ficticio').respuestas.registrarIntento(intento('I2'));
    guardarProgreso(ficheros, persona);
    expect(contenidos.size).toBe(1);
    const guardado = escrito(contenidos);
    expect(guardado).toStrictEqual({
      version: 1,
      dominios: {
        ficticio: {
          ...DOMINIO_VACIO,
          intentos: [
            expect.objectContaining({ item: 'I1' }) as unknown,
            expect.objectContaining({ item: 'I2' }) as unknown,
          ],
        },
        otro: DOMINIO_VACIO,
      },
    });
  });

  it('guardar no cambia a la persona', () => {
    const persona = personaConDeTodo();
    const antes = resumen(persona);
    const cambios = persona.cambios;
    guardada(persona);
    expect(resumen(persona)).toStrictEqual(antes);
    expect(persona.cambios).toBe(cambios);
  });
});

describe('cargarProgreso: sin fichero y con lo guardado', () => {
  it('sin progreso.json es una persona nueva, sin dominios, y no escribe nada', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    const resultado = cargarProgreso(ficheros);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resumen(resultado.valor)).toStrictEqual([]);
    expect(contenidos.size).toBe(0);
  });

  it('@PANT-2.1 cargar lo guardado da los mismos intentos, cambios, pasos y repasos, y en el mismo orden', () => {
    const persona = personaConDeTodo();
    expect(resumen(recargada(persona))).toStrictEqual(resumen(persona));
  });

  it('@PANT-2.1 la fase y los objetivos dominados siguen siendo los de antes de guardar', () => {
    const { avance } = recargada(personaConDeTodo()).estadoDe('ficticio');
    expect(avance.fase).toBe('intermedio');
    expect([...avance.dominados]).toStrictEqual(['O2']);
    expect(avance.cambiosFase.map((cambio) => [cambio.anterior, cambio.nueva])).toStrictEqual([
      ['diagnostico', 'novato'],
      ['novato', 'intermedio'],
    ]);
  });

  it('@PANT-2.1 el horizonte, los pasos retirados y cada repaso vuelven como estaban', () => {
    const { repasos, ayuda } = recargada(personaConDeTodo()).estadoDe('ficticio');
    expect(repasos.horizonte).toBe('1 semana');
    expect([...repasos.todos.keys()]).toStrictEqual(['I2', 'I1']);
    expect(repasos.de('I1')?.sm2).toStrictEqual(MEMORIA);
    expect(repasos.de('I2')).toStrictEqual({ fecha: new Date('2026-03-04T09:00:00Z'), sm2: MEMORIA });
    expect(ayuda.pasosRetiradosDe('O1')).toBe(3);
    expect(ayuda.pasosRetiradosDe('O2')).toBe(1);
  });

  it('@PANT-2.1 los dominios vuelven en el orden en que se abrieron, también el que no tiene nada', () => {
    const persona = new EstadoPersona();
    ['zeta', 'alfa', 'media'].forEach((dominio) => persona.estadoDe(dominio));
    persona.estadoDe('alfa').respuestas.registrarIntento(intento('I1'));
    const recargadaPersona = recargada(persona);
    expect([...recargadaPersona.todosLosDominios.keys()]).toStrictEqual(['zeta', 'alfa', 'media']);
    expect(recargadaPersona.estadoDe('zeta').avance.fase).toBe('diagnostico');
    expect(recargadaPersona.estadoDe('alfa').respuestas.intentos).toHaveLength(1);
  });

  it('un intento sin confianza vuelve sin ella, y uno con confianza 0 la conserva', () => {
    const { intentos } = recargada(personaConDeTodo()).estadoDe('ficticio').respuestas;
    expect(intentos.map((cargado) => cargado.confianza)).toStrictEqual([0.8, undefined, 0]);
    expect(Object.hasOwn(intentos[1] ?? {}, 'confianza')).toBe(false);
  });

  it('la tarjeta de FSRS vuelve tal cual, sin que la aplicación la interprete', () => {
    const persona = personaConFicticio();
    const tarjeta = { cualquier: { cosa: [1, 'dos', null] } };
    persona.estadoDe('ficticio').repasos.programar('I1', { fecha: LUNES, fsrs: tarjeta });
    expect(recargada(persona).estadoDe('ficticio').repasos.de('I1')?.fsrs).toStrictEqual(tarjeta);
  });

  it('la persona cargada sigue funcionando: lo nuevo se añade a lo cargado y la fase parte de la cargada', () => {
    const persona = recargada(personaConDeTodo());
    const { respuestas, avance } = persona.estadoDe('ficticio');
    respuestas.registrarIntento(intento('I4'));
    avance.cambiarFase(MARTES, 'avanzado_experto');
    expect(respuestas.intentos.map((registrado) => registrado.item)).toStrictEqual(['I1', 'I2', 'I3', 'I4']);
    expect(avance.cambiosFase.at(-1)).toStrictEqual({
      fecha: MARTES,
      anterior: 'intermedio',
      nueva: 'avanzado_experto',
    });
  });

  it('guardar lo recién cargado deja el mismo fichero que lo guardado', () => {
    const persona = personaConDeTodo();
    expect(guardada(recargada(persona))).toStrictEqual(guardada(persona));
  });

  it('lee un fichero escrito a mano: el orden de las propiedades y las fechas con otra zona no importan', () => {
    const { ficheros } = ficherosEnMemoria();
    const escritoAMano = {
      dominios: {
        ficticio: {
          repasos: { items: [{ fecha: '2026-03-02T10:00:00+01:00', item: 'I1' }] },
          pasosRetirados: {},
          cambiosFase: [],
          cambiosDominado: [],
          intentos: [],
        },
      },
      version: 1,
    };
    ficheros.escribir(RUTA, new TextEncoder().encode(JSON.stringify(escritoAMano)));
    const resultado = cargarProgreso(ficheros);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(resultado.valor.estadoDe('ficticio').repasos.de('I1')).toStrictEqual({ fecha: LUNES });
  });
});
