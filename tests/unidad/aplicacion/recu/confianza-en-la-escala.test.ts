import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { iniciarSesion } from '../../../../src/aplicacion/recu/practica.ts';
import { declararConfianza, responderItem } from '../../../../src/aplicacion/recu/respuestas.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';

// `declararConfianza` rechaza una confianza fuera de `escala_confianza` y deja la respuesta pendiente (CALI-1.2).

const DOMINIO = 'ficticio';
const peticion = { dominio: DOMINIO } as const;
const PARAMETROS: ParametrosJson = {
  umbral_dominio: { valor: 0.85 },
  items_entre_intento_y_reintento: { valor: 3 },
  aciertos_para_cerrar_item_en_sesion: { valor: 1 },
};

/** Un entorno con un ítem, el diagnóstico terminado y una sesión de práctica con su respuesta ya dada («b»), a la espera de la confianza. */
function conRespuestaPendiente(parametros: ParametrosJson = PARAMETROS): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(
    ficheros,
    mesaDe({}, { objetivos: [objetivo('O1', [ejemplo('E1')])], items: [problema('I1')] }),
    DOMINIO,
  );
  const entorno = { dependencias: dependenciasDePrueba(ficheros, () => parametros), persona: new EstadoPersona() };
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
  aceptado(iniciarSesion(entorno, { ...peticion, tipo: 'practica', objetivo: 'O1' }));
  aceptado(responderItem(entorno, { ...peticion, item: 'I1', contexto: 'practica', respuesta: 'b' }));
  return entorno;
}

function aceptado<T>(resultado: Resultado<T>): T {
  if (!resultado.ok) throw new Error(`Se esperaba éxito y fue un rechazo: ${resultado.motivo}`);
  return resultado.valor;
}

const intentos = (entorno: Entorno) => entorno.persona.estadoDe(DOMINIO).respuestas.intentos;

describe('declararConfianza: la escala', () => {
  it('@CALI-1.2 una confianza fuera de la escala se rechaza y la respuesta sigue pendiente', () => {
    const entorno = conRespuestaPendiente();
    for (const confianza of [-1, 101]) {
      expect(declararConfianza(entorno, { ...peticion, item: 'I1', confianza })).toStrictEqual({
        ok: false,
        motivo: 'La confianza va de 0 a 100 %.',
      });
    }
    expect(intentos(entorno)).toHaveLength(0);
    expect(entorno.persona.estadoDe(DOMINIO).respuestas.respuestaPendiente('I1')).toBeDefined();
    aceptado(declararConfianza(entorno, { ...peticion, item: 'I1', confianza: 100 }));
    expect(intentos(entorno)).toHaveLength(1);
  });

  it('@CALI-1.2 la escala se lee de `escala_confianza`, no es fija', () => {
    const entorno = conRespuestaPendiente({
      ...PARAMETROS,
      escala_confianza: { valor: { minimo: 1, maximo: 5, unidad: 'puntos' } },
    });
    expect(declararConfianza(entorno, { ...peticion, item: 'I1', confianza: 6 })).toStrictEqual({
      ok: false,
      motivo: 'La confianza va de 1 a 5 puntos.',
    });
    expect(declararConfianza(entorno, { ...peticion, item: 'I1', confianza: 0 })).toMatchObject({ ok: false });
    aceptado(declararConfianza(entorno, { ...peticion, item: 'I1', confianza: 5 }));
    expect(intentos(entorno)).toHaveLength(1);
  });
});
