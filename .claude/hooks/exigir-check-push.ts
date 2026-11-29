// Hook PreToolUse (Bash): Claude no sube trabajo a GitHub (git push, gh pr create) mientras falle la
// comprobación de su fase (make check, make check-specs o make check-aceptacion). Es la puerta antes
// del PR: el hook Stop ya no comprueba (docs/plan.md §5).
//
// Ninguna marca la salta, ni [DECISIÓN PENDIENTE] ni [RELEVO]. Si el propio hook falla, niega el
// comando (ejecutarHook sale con 2).
//
// La puerta mira el texto del comando (subeAGitHub en comun/exigir-check.ts) y comprueba el árbol de
// trabajo del checkout del cwd de la conversación (comun/checkout.ts), no los commits que se suben.
// La excepción es el PR de un ticket nuevo (pushDeTickets, docs/plan.md §6): si el comando sube una
// rama que solo añade tickets a origin/main, exige que los tickets de esa rama estén bien escritos, en
// vez de la comprobación de la fase, que puede fallar con el trabajo a medias del carril.
// Cada comprobación se anota en .claude/registro-stop.jsonl de RAIZ, la carpeta principal, en verde o
// con el paso que falla (tickets, en el PR de un ticket nuevo), y con lo que ha tardado make.
import { checkoutDeLaEntrada } from '../../scripts/arnes/comun/checkout.ts';
import { campo, campoTexto, ejecutarHook, leerEntradaHook, responder } from '../../scripts/arnes/comun/entrada-hook.ts';
import {
  avisoDePushDeTickets,
  motivoDeBloqueo,
  motivoDeBloqueoDeTickets,
  pasoQueFalla,
  pushDeTickets,
  subeAGitHub,
} from '../../scripts/arnes/comun/exigir-check.ts';
import { OBJETIVO_POR_FASE } from '../../scripts/arnes/comun/fases.ts';
import { ejecutarObjetivo } from '../../scripts/arnes/comun/make.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';
import { anotarParada, datosDeLaEntrada } from '../../scripts/arnes/comun/registro-stop.ts';

// El paso de make check que mira los tickets (npm run tickets): el que falla si el PR de un ticket
// nuevo no pasa.
const PASO_DE_TICKETS = 'tickets';

ejecutarHook('exigir-check-push', async () => {
  const entrada = await leerEntradaHook();
  const comando = campoTexto(campo(entrada, 'tool_input'), 'command') ?? '';
  if (!subeAGitHub(comando)) return;
  const checkout = checkoutDeLaEntrada(RAIZ, entrada);
  const datos = datosDeLaEntrada(entrada, checkout);
  // Sin milisegundos: la mediana del push de make bloqueos es la de la comprobación de la fase.
  const deTickets = pushDeTickets(checkout, comando);
  if (deTickets !== undefined) {
    if (deTickets.problemas.length === 0) {
      anotarParada(RAIZ, { ...datos, resultado: 'push-verde' });
      responder({ systemMessage: avisoDePushDeTickets(deTickets.rama) });
      return;
    }
    anotarParada(RAIZ, { ...datos, resultado: 'push-bloqueo', paso: PASO_DE_TICKETS });
    negar(motivoDeBloqueoDeTickets(deTickets));
    return;
  }
  const inicio = performance.now();
  const objetivo = OBJETIVO_POR_FASE[datos.fase];
  const make = ejecutarObjetivo(checkout, objetivo);
  const milisegundos = Math.round(performance.now() - inicio);
  if (make.verde) {
    anotarParada(RAIZ, { ...datos, resultado: 'push-verde', milisegundos });
    responder({ systemMessage: `make ${objetivo} en verde (${String(Math.round(milisegundos / 1000))} s).` });
    return;
  }
  const paso = pasoQueFalla(make.salida);
  anotarParada(RAIZ, { ...datos, resultado: 'push-bloqueo', paso, milisegundos });
  negar(motivoDeBloqueo({ objetivo, paso, salida: make.salida }));
});

function negar(motivo: string): void {
  responder({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: motivo },
  });
}
