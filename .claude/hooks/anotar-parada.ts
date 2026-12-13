// Hook Stop: anota cada parada de la conversación en .claude/registro-stop.jsonl
// (scripts/arnes/comun/registro-stop.ts) y comprueba la nota del relevo antes de aceptarlo. No ejecuta
// make: la comprobación de la fase la exige el hook exigir-check-push.ts antes de git push y gh pr create
// (docs/plan.md §5). Solo bloquea una vez si el [RELEVO] llega con reports/relevo.md incompleto; la
// segunda vez lo acepta igual y lo anota con `notaIncompleta: true`.
//
// Cada parada se anota con los tokens de contexto de la última llamada y con uno de estos resultados:
//   - decision: Claude termina su mensaje con [DECISIÓN PENDIENTE] porque necesita una decisión del
//     dueño, que ve un aviso;
//   - espera: quedan subagentes trabajando en segundo plano (el implementador). Claude Code despierta
//     a Claude cuando terminan, y el hook vuelve a ejecutarse al parar de nuevo;
//   - relevo-bloqueo: primer [RELEVO] por encima del umbral cuya nota de relevo está incompleta; el
//     hook bloquea la parada una sola vez y dice qué falta;
//   - relevo: el contexto ha pasado del umbral (scripts/arnes/comun/relevo.ts), y Claude acaba el paso
//     en curso, apunta el relevo y termina con [RELEVO]. Si ya se rechazó una vez y la nota sigue
//     incompleta, se acepta igual con `notaIncompleta: true`. El dueño sigue en una conversación nueva.
//     Por debajo del umbral, la marca no cuenta. Solo vale una vez por conversación: después el hook
//     bloquear-tras-relevo.ts le niega las ediciones;
//   - sin-cambios o con-cambios: cualquier otra parada, según el árbol de trabajo del checkout
//     difiera o no del último commit.
//
// Checkout: la fase, el área en curso y los cambios son los del checkout del cwd de la conversación
// (comun/checkout.ts). El registro es el de RAIZ, la carpeta principal (comun/raiz.ts), con el carril
// de cada parada.
import { checkoutDeLaEntrada } from '../../scripts/arnes/comun/checkout.ts';
import {
  campo,
  campoTexto,
  ejecutarHook,
  leerEntradaHook,
  responder,
  subagentesEnCurso,
} from '../../scripts/arnes/comun/entrada-hook.ts';
import { MARCA_DECISION_PENDIENTE } from '../../scripts/arnes/comun/exigir-check.ts';
import { hayCambiosSinCommitear } from '../../scripts/arnes/comun/git.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';
import {
  anotarParada,
  datosDeLaEntrada,
  leerRegistro,
  relevoBloqueado,
  relevoPasado,
} from '../../scripts/arnes/comun/registro-stop.ts';
import type { DatosDeParada, ParadaStop } from '../../scripts/arnes/comun/registro-stop.ts';
import {
  avisoDeRelevoPasado,
  comprobarNotaDeRelevo,
  MARCA_RELEVO,
  motivoDeRelevoIncompleto,
  puedePasarElRelevo,
  tokensDelTranscript,
} from '../../scripts/arnes/comun/relevo.ts';

type DatosConTokens = DatosDeParada & { readonly tokens?: number };

function gestionarRelevo(
  registro: readonly ParadaStop[],
  entrada: unknown,
  contexto: { readonly checkout: string; readonly datos: DatosConTokens; readonly tokens: number },
): void {
  const { checkout, datos, tokens } = contexto;
  const faltas = comprobarNotaDeRelevo(checkout);
  if (faltas.length === 0) {
    anotarParada(RAIZ, { ...datos, resultado: 'relevo' });
    responder({ systemMessage: avisoDeRelevoPasado(tokens) });
    return;
  }
  const yaBloqueado = relevoBloqueado(registro, datos.sesion) || campo(entrada, 'stop_hook_active') === true;
  if (!yaBloqueado) {
    anotarParada(RAIZ, { ...datos, resultado: 'relevo-bloqueo' });
    responder({ decision: 'block', reason: motivoDeRelevoIncompleto(faltas, checkout) });
    return;
  }
  anotarParada(RAIZ, { ...datos, resultado: 'relevo', notaIncompleta: true });
  responder({ systemMessage: avisoDeRelevoPasado(tokens, true) });
}

ejecutarHook('anotar-parada', async () => {
  const entrada = await leerEntradaHook();
  const checkout = checkoutDeLaEntrada(RAIZ, entrada);
  const tokens = tokensDelTranscript(campoTexto(entrada, 'transcript_path'));
  const datos: DatosConTokens = { ...datosDeLaEntrada(entrada, checkout), ...(tokens === undefined ? {} : { tokens }) };
  const ultimoMensaje = campoTexto(entrada, 'last_assistant_message') ?? '';
  if (ultimoMensaje.includes(MARCA_DECISION_PENDIENTE)) {
    anotarParada(RAIZ, { ...datos, resultado: 'decision' });
    responder({ systemMessage: `Claude ha parado con ${MARCA_DECISION_PENDIENTE}: espera tu decisión.` });
    return;
  }
  const subagentes = subagentesEnCurso(campo(entrada, 'background_tasks'));
  if (subagentes > 0) {
    anotarParada(RAIZ, { ...datos, resultado: 'espera' });
    responder({ systemMessage: `Claude espera a ${String(subagentes)} subagente(s) en segundo plano.` });
    return;
  }
  // Se mira después de la espera: con un subagente aún escribiendo, el relevo saldría a medias.
  if (ultimoMensaje.includes(MARCA_RELEVO) && tokens !== undefined && puedePasarElRelevo(tokens)) {
    const registro = leerRegistro(RAIZ);
    if (!relevoPasado(registro, datos.sesion)) {
      gestionarRelevo(registro, entrada, { checkout, datos, tokens });
      return;
    }
  }
  anotarParada(RAIZ, { ...datos, resultado: hayCambiosSinCommitear(checkout) ? 'con-cambios' : 'sin-cambios' });
});
