import { describe, expect, it } from 'vitest';
import type { CorreccionDelExamen } from '../../../../src/aplicacion/tare/examen-final.ts';
import type { CriterioCorregido } from '../../../../src/dominio/tare/correccion-abierta.ts';
import { conExamenRespondido, niveles } from './correccion-auxiliar.ts';
import { DOMINIO, FIN_DEL_EXAMEN, INICIO, prepararExamen } from './preparacion-examen.ts';

// Lo que enseña la pantalla de la corrección de una pregunta (TARE-4.5): el enunciado, lo que respondió la persona y,
// en cada criterio, el nivel que basta para acertar. Los criterios y los niveles de la corrección están en
// `corregir-examen.test.ts`.

const PETICION = { dominio: DOMINIO };

/** Un examen entregado con P4 respondida y corregida con la mediana 2, y P5 sin responder. */
async function conP4Corregida() {
  const preparado = conExamenRespondido(['P4']);
  preparado.ia.pasadaDe = niveles(2, 2, 2);
  await preparado.casos.entregarExamenFinal(PETICION);
  return preparado;
}

/** Un criterio corregido sin `nivelQueBasta`, como el de una corrección que no lo guardó. */
const CRITERIO_SIN_NIVEL_QUE_BASTA: CriterioCorregido = {
  criterio: 'Argumento',
  notas: [1, 1, 1],
  mediana: 1,
  justificacion: 'Justificación del nivel 1',
  descriptorDeLaMediana: 'da un argumento',
  descriptorDelNivelMasAlto: 'lo apoya en la teoría',
  dudosa: false,
};

describe('consultarCorreccionDePregunta: el enunciado y la respuesta', () => {
  it('@TARE-4.5 da el enunciado de la pregunta', async () => {
    const { casos } = await conP4Corregida();
    const correccion = casos.consultarCorreccionDePregunta({ dominio: DOMINIO, pregunta: 'P4' });
    expect(correccion.ok && correccion.valor.enunciado).toBe('Enunciado de P4');
  });

  it('@TARE-4.5 da la respuesta que escribió la persona', async () => {
    const { casos } = await conP4Corregida();
    const correccion = casos.consultarCorreccionDePregunta({ dominio: DOMINIO, pregunta: 'P4' });
    const delExamen: CorreccionDelExamen | undefined = correccion.ok ? correccion.valor : undefined;
    expect(delExamen?.respuesta).toBe('Respuesta a P4');
  });

  it('@TARE-4.5 una pregunta sin responder da su enunciado y no lleva la propiedad `respuesta`', async () => {
    const { casos } = await conP4Corregida();
    const correccion = casos.consultarCorreccionDePregunta({ dominio: DOMINIO, pregunta: 'P5' });
    expect(correccion.ok && correccion.valor.enunciado).toBe('Enunciado de P5');
    expect(correccion.ok && 'respuesta' in correccion.valor).toBe(false);
  });

  it('@TARE-2.10 en un examen por corregir también da el enunciado y la respuesta de la abierta que espera a la IA', () => {
    const { casos, fijarAhora } = conExamenRespondido(['P4']);
    fijarAhora(FIN_DEL_EXAMEN);
    // Esta consulta entrega el examen por tiempo: queda por corregir.
    const correccion = casos.consultarCorreccionDePregunta({ dominio: DOMINIO, pregunta: 'P4' });
    expect(correccion.ok && correccion.valor.resultado).toBe('corrigiendo');
    expect(correccion.ok && correccion.valor.enunciado).toBe('Enunciado de P4');
    expect(correccion.ok && correccion.valor.respuesta).toBe('Respuesta a P4');
  });
});

describe('consultarCorreccionDePregunta: el nivel que basta de cada criterio', () => {
  it('@TARE-4.5 cada criterio lleva el `nivelQueBasta` de la rúbrica del examen', async () => {
    const { casos } = await conP4Corregida();
    const correccion = casos.consultarCorreccionDePregunta({ dominio: DOMINIO, pregunta: 'P4' });
    expect(
      correccion.ok && correccion.valor.criterios.map(({ criterio, nivelQueBasta }) => [criterio, nivelQueBasta]),
    ).toStrictEqual([['Argumento', 2]]);
  });

  it('@TARE-4.5 un criterio que no trae el nivel que basta sale sin la propiedad `nivelQueBasta`', () => {
    const { casos, estado } = prepararExamen(INICIO);
    estado.examen.registrar({
      entregadoEn: INICIO,
      preguntas: [
        {
          id: 'P4',
          objetivo: 'O2',
          tipo: 'abierta',
          enunciado: 'Enunciado de P4',
          respuesta: 'Respuesta a P4',
          resultado: 'fallada',
          criterios: [CRITERIO_SIN_NIVEL_QUE_BASTA],
        },
      ],
    });
    const correccion = casos.consultarCorreccionDePregunta({ dominio: DOMINIO, pregunta: 'P4' });
    expect(correccion.ok && 'nivelQueBasta' in (correccion.valor.criterios[0] ?? {})).toBe(false);
    expect(correccion.ok && correccion.valor.criterios[0]?.nivel).toBe(1);
  });
});
