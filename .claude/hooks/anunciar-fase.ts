// Hook SessionStart: al empezar cada conversación, dice en qué fase y en qué área está.
//
// El dueño lo ve como aviso (systemMessage) y comprueba así que la fase ha llegado a los hooks.
// Claude lo recibe como contexto (additionalContext), de modo que una conversación nueva de VS Code
// arranca sabiendo su fase sin que nadie la repita.
//
// La fase y el área en curso son las del checkout del cwd de la conversación (faseYAreaDelCheckout en
// comun/checkout.ts): en la carpeta principal, las que eligió el dueño con «make fase»; en un carril,
// las del nombre de su rama. Si la conversación empieza en la carpeta principal y luego entra en un
// carril, valen las del carril, que dice anunciar-carril.ts.
// También dice las áreas cerradas, el modelo y el esfuerzo de la fase (MODELO_POR_FASE en fases.ts),
// avisa si la conversación usa otro modelo, y señala los checkouts del repositorio (la carpeta
// principal y los carriles) que tienen un relevo pendiente (scripts/arnes/comun/relevo.ts). En la
// carpeta principal, también los tickets listos para abrir (scripts/arnes/comun/tablero.ts), con lo
// último que se trajo de origin: sin fetch, para no depender de la red.
import { leerAlcance } from '../../scripts/arnes/comun/alcance.ts';
import {
  checkoutDeLaEntrada,
  checkoutsDelRepositorio,
  faseYAreaDelCheckout,
} from '../../scripts/arnes/comun/checkout.ts';
import { campoTexto, ejecutarHook, leerEntradaHook, responder } from '../../scripts/arnes/comun/entrada-hook.ts';
import { situacionDelRepositorio } from '../../scripts/arnes/comun/estado-tickets.ts';
import {
  avisoDeModelo,
  MODELO_POR_FASE,
  OBJETIVO_POR_FASE,
  PROPOSITO_POR_FASE,
} from '../../scripts/arnes/comun/fases.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';
import { avisoDeRelevoPendiente, carrilesConRelevo } from '../../scripts/arnes/comun/relevo.ts';
import { avisoDeListos } from '../../scripts/arnes/comun/tablero.ts';

function lista(elementos: readonly string[]): string {
  return elementos.length === 0 ? 'ninguna' : elementos.join(', ');
}

/** De dónde sale la fase del checkout y cómo se cambia, que no es desde la conversación. */
function origenDeLaFase(checkout: string, principal: string): string {
  return checkout === principal
    ? 'La fase de la carpeta principal la elige el dueño con «make fase» antes de abrir la conversación; no se cambia ' +
        'desde aquí. Al entrar en un carril valen la fase y el área de su rama, que dice el aviso del carril.'
    : 'La fase y el área salen del nombre de la rama del carril; no se cambian desde aquí: para otras, el dueño ' +
        'retira el carril y abre otro.';
}

ejecutarHook('anunciar-fase', async () => {
  // El origen (startup, resume, clear o compact) no cambia el aviso: se repite siempre,
  // también al compactar la conversación, para que Claude no pierda la fase.
  const entrada = await leerEntradaHook();
  const checkout = checkoutDeLaEntrada(RAIZ, entrada);
  const { fase } = faseYAreaDelCheckout(checkout);
  const objetivo = OBJETIVO_POR_FASE[fase];
  const { modelo, esfuerzo } = MODELO_POR_FASE[fase];
  const otroModelo = avisoDeModelo(fase, campoTexto(entrada, 'model'));
  const { principal, carriles } = checkoutsDelRepositorio(RAIZ);
  const relevos = carrilesConRelevo([principal, ...carriles]);
  const { cerradas, enCurso } = leerAlcance(checkout);
  const listos = checkout === principal ? avisoDeListos(situacionDelRepositorio(principal, new Map())) : undefined;
  const avisos = [
    `Arnés: fase ${fase} (${modelo}, esfuerzo ${esfuerzo})`,
    `git push exige make ${objetivo}`,
    `área en curso: ${enCurso ?? 'ninguna'}`,
    `áreas cerradas: ${lista(cerradas)}`,
    ...(relevos.length === 0 ? [] : [`relevo pendiente: ${lista(relevos)}`]),
    ...(listos === undefined ? [] : [listos]),
    ...(otroModelo === undefined ? [] : [`Aviso: ${otroModelo}`]),
  ];
  responder({
    systemMessage: `${avisos.join(' · ')}.`,
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: [
        `Arnés: esta conversación está en la fase «${fase}» (${PROPOSITO_POR_FASE[fase]}).`,
        `git push y gh pr create exigen «make ${objetivo}» en verde: el hook exigir-check-push los niega mientras falle.`,
        `Área en curso de esta conversación (la de su checkout, ${checkout}): ${enCurso ?? 'ninguna'}.`,
        `Áreas cerradas (config/cerradas/): ${lista(cerradas)}.`,
        origenDeLaFase(checkout, principal),
        ...(relevos.length === 0 ? [] : [avisoDeRelevoPendiente(relevos)]),
        ...(listos === undefined ? [] : [`${listos}.`]),
      ].join('\n'),
    },
  });
});
