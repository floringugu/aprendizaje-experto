import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import { ultimaFila } from '../soporte/csv.ts';
import { DONDE_SE_RESPONDE } from '../soporte/instrumentacion.ts';
import { mundo } from '../soporte/mundo.ts';

// Pasos del contexto de cada respuesta (INST-1.3): una definición por fila del esquema, con lo que hace la
// persona para responder un ítem ahí (`soporte/instrumentacion.ts`).

for (const donde of DONDE_SE_RESPONDE) {
  When(`la persona responde un ítem ${donde.frase}`, () => {
    const actual = mundo();
    // Antes del diagnóstico no hay diagnóstico previo: lo hace el propio escenario.
    actual.diagnosticoPrevio = donde.diagnosticoPrevio;
    actual.listo();
    donde.responder(actual);
  });
}

function comprobarContexto(contexto: string): void {
  assert.equal(ultimaFila(mundo(), 'respuestas.csv')['contexto'], contexto);
}

Then('su fila en respuestas.csv tiene el contexto {texto}', comprobarContexto);

Then('el resultado queda registrado en respuestas.csv con el contexto {texto}', comprobarContexto);

Then('el intento queda registrado en respuestas.csv con el contexto {texto}', comprobarContexto);
