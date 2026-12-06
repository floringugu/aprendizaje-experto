import { describe, expect, it } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import type { SesionEnCurso } from '../../../../src/aplicacion/recu/estado-sesion.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { sesionTrasElIntento } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import { colaInicial } from '../../../../src/dominio/recu/reintentos.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

const PARAMETROS: ParametrosJson = {
  items_entre_intento_y_reintento: { valor: 3 },
  aciertos_para_cerrar_item_en_sesion: { valor: 1 },
};

const enCurso: SesionEnCurso = {
  sesion: { tipo: 'practica', intercalada: false, elementos: [] },
  cola: colaInicial(['X1', { instruccion: 'O4' }, 'I2']),
};

describe('sesionTrasElIntento: lo que se responde antes de la instrucción', () => {
  it.each<ContextoRespuesta>(['exploracion', 'prepregunta'])(
    '@AYUD-8.9 un intento de %s, falle o acierte, sale de la cola y no vuelve',
    (contexto) => {
      const entorno = {
        dependencias: dependenciasDePrueba(ficherosEnMemoria().ficheros, () => PARAMETROS),
        persona: new EstadoPersona(),
      };
      const colas = [false, true].map(
        (correcta) => sesionTrasElIntento(entorno, enCurso, { item: 'X1', contexto, correcta })?.cola.pendientes,
      );
      const sinX1 = [{ instruccion: 'O4' }, { item: 'I2', reintento: false }];
      expect(colas).toStrictEqual([sinX1, sinX1]);
    },
  );
});
