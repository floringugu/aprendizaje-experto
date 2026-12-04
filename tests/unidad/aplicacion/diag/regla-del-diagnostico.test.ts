import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona, enDominio, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import {
  diagnosticoPendiente,
  enDominioSegunLaRegla,
  motivoDeLaRegla,
  type LadoDeLaRegla,
} from '../../../../src/aplicacion/diag/regla-del-diagnostico.ts';
import { aceptar, type Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo } from '../comun/revision-fabricas.ts';

const DOMINIO = 'ficticio';
const PENDIENTE = 'Primero hay que terminar el diagnóstico.';
const TERMINADO = 'El diagnóstico de este dominio ya está terminado.';

/** Un entorno con el dominio guardado y a la persona recién llegada: el diagnóstico está pendiente. */
function crearEntorno(): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1')] }), DOMINIO);
  return { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
}

/** Un entorno donde la persona está ya en la fase dada; el diagnóstico solo se pasa si no es `diagnostico`. */
function entornoEnFase(fase: Fase): Entorno {
  const entorno = crearEntorno();
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, fase);
  return entorno;
}

const estadoDe = (entorno: Entorno) => entorno.persona.estadoDe(DOMINIO);

describe('diagnosticoPendiente', () => {
  it('@DIAG-1.1 un dominio recién abierto tiene el diagnóstico pendiente', () => {
    expect(diagnosticoPendiente(estadoDe(crearEntorno()))).toBe(true);
  });

  it.each(['novato', 'intermedio', 'avanzado_experto'] as const)(
    '@DIAG-1.1 en la fase %s el diagnóstico ya no está pendiente',
    (fase) => {
      expect(diagnosticoPendiente(estadoDe(entornoEnFase(fase)))).toBe(false);
    },
  );
});

describe('motivoDeLaRegla', () => {
  it('@DIAG-1.1 con el diagnóstico pendiente, lo de después se rechaza con la frase de «primero el diagnóstico»', () => {
    expect(motivoDeLaRegla(estadoDe(crearEntorno()), 'tras_el_diagnostico')).toBe(PENDIENTE);
  });

  it('@DIAG-1.1 con el diagnóstico pendiente, hacer el diagnóstico se permite', () => {
    expect(motivoDeLaRegla(estadoDe(crearEntorno()), 'en_el_diagnostico')).toBeUndefined();
  });

  it('@DIAG-1.1 con el diagnóstico terminado, repetirlo se rechaza con la frase de «ya está terminado»', () => {
    expect(motivoDeLaRegla(estadoDe(entornoEnFase('novato')), 'en_el_diagnostico')).toBe(TERMINADO);
  });

  it('@DIAG-1.1 con el diagnóstico terminado, lo de después se permite', () => {
    expect(motivoDeLaRegla(estadoDe(entornoEnFase('novato')), 'tras_el_diagnostico')).toBeUndefined();
  });
});

describe('enDominioSegunLaRegla', () => {
  /** Un caso de uso de prueba que anota que se ha llamado y acepta con un valor reconocible. */
  const casoQueAcepta = () => vi.fn((): Resultado<string> => aceptar('hecho'));

  it('@DIAG-1.1 rechaza con la frase de la regla, sin llamar al caso, si el diagnóstico sigue pendiente', () => {
    const caso = casoQueAcepta();

    const resultado = enDominioSegunLaRegla(crearEntorno(), { dominio: DOMINIO, lado: 'tras_el_diagnostico' }, caso);

    expect(resultado).toStrictEqual({ ok: false, motivo: PENDIENTE });
    expect(caso).not.toHaveBeenCalled();
  });

  it('@DIAG-1.1 rechaza con la frase de la regla, sin llamar al caso, si el diagnóstico ya está terminado', () => {
    const caso = casoQueAcepta();

    const resultado = enDominioSegunLaRegla(
      entornoEnFase('novato'),
      { dominio: DOMINIO, lado: 'en_el_diagnostico' },
      caso,
    );

    expect(resultado).toStrictEqual({ ok: false, motivo: TERMINADO });
    expect(caso).not.toHaveBeenCalled();
  });

  it.each([
    ['en_el_diagnostico', 'diagnostico'],
    ['tras_el_diagnostico', 'novato'],
  ] as const)('@DIAG-1.1 con el lado %s y la fase %s llama al caso y devuelve lo que este devuelva', (lado, fase) => {
    const entorno = entornoEnFase(fase);
    const caso = casoQueAcepta();

    const resultado = enDominioSegunLaRegla(entorno, { dominio: DOMINIO, lado }, caso);

    expect(resultado).toStrictEqual({ ok: true, valor: 'hecho' });
    expect(caso).toHaveBeenCalledTimes(1);
  });

  it('@DIAG-1.1 pasa al caso la situación del dominio pedido: su contenido y el estado de la persona en él', () => {
    const entorno = entornoEnFase('novato');

    const resultado = enDominioSegunLaRegla(entorno, { dominio: DOMINIO, lado: 'tras_el_diagnostico' }, aceptar);

    expect(resultado.ok && resultado.valor.estado).toBe(estadoDe(entorno));
    expect(resultado.ok && resultado.valor.contenido.objetivos.map(({ id }) => id)).toStrictEqual(['O1']);
  });

  it('@DIAG-1.1 el rechazo del propio caso pasa tal cual, con su campo y su causa', () => {
    const rechazo: Resultado<string> = { ok: false, motivo: 'por el caso', campo: 'objetivo', causa: 'otra' };

    const resultado = enDominioSegunLaRegla(
      entornoEnFase('novato'),
      { dominio: DOMINIO, lado: 'tras_el_diagnostico' },
      () => rechazo,
    );

    expect(resultado).toStrictEqual(rechazo);
  });

  describe('el orden de los rechazos: primero el dominio y su contenido, después la regla', () => {
    // Con el diagnóstico pendiente y pidiendo lo de después, la regla rechazaría: si la respuesta es la de
    // `enDominio`, es que el dominio se comprobó antes.
    const LADOS: readonly LadoDeLaRegla[] = ['tras_el_diagnostico', 'en_el_diagnostico'];

    it.each(LADOS)('@DIAG-1.1 un nombre de dominio no válido se rechaza con el lado %s, sin llamar al caso', (lado) => {
      const entorno = crearEntorno();
      const caso = casoQueAcepta();

      const resultado = enDominioSegunLaRegla(entorno, { dominio: '../x', lado }, caso);

      expect(resultado).toStrictEqual(enDominio(entorno, '../x', caso));
      expect(resultado).toMatchObject({ ok: false, campo: 'dominio' });
      expect(caso).not.toHaveBeenCalled();
    });

    it.each(LADOS)('@DIAG-1.1 un dominio sin contenido se rechaza con el lado %s, sin llamar al caso', (lado) => {
      const entorno = crearEntorno();
      const caso = casoQueAcepta();

      const resultado = enDominioSegunLaRegla(entorno, { dominio: 'inexistente', lado }, caso);

      expect(resultado).toStrictEqual(enDominio(entorno, 'inexistente', caso));
      expect(resultado.ok).toBe(false);
      expect(resultado).not.toStrictEqual({ ok: false, motivo: PENDIENTE });
      expect(resultado).not.toStrictEqual({ ok: false, motivo: TERMINADO });
      expect(caso).not.toHaveBeenCalled();
    });
  });
});
