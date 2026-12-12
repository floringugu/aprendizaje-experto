// Los textos de la cola del dueño (cola.ts): la entrada tal como la lee el dueño en el parte y en
// «vigilar», y la frase con que el hijo se reanuda tras sus respuestas.
import type { Clase, EntradaDeLaCola, Respondida } from './cola.ts';
import { SIN_ACTIVAR_LA_FUSION } from './reglas-de-parada.ts';

/**
 * La frase con que el hijo se reanuda tras tus respuestas: cada entrada con la suya y, si alguna es
 * una duda, que la escriba en su ticket como «Respuesta (dueño, <fecha>): …», con la fecha de `ahora`.
 */
export function fraseDeLaRespuesta(respondidas: readonly Respondida[], ahora: Date): string {
  const hayDudas = respondidas.some(({ entrada }) => entrada.clase === 'duda');
  const fecha = fechaDelDia(ahora);
  return [
    'El dueño ha respondido a lo que esperaba en su cola:',
    ...respondidas.map(
      ({ entrada, respuesta }) => `- ${ENTRADA_RESPONDIDA[entrada.clase]} «${entrada.texto}»: ${respuesta}`,
    ),
    ...(hayDudas
      ? [
          `Escribe cada respuesta a una duda en las «## Dudas» de tu ticket, en su línea, como «Respuesta (dueño, ${fecha}): …», y commitea.`,
        ]
      : []),
    `Sigue con el ticket hasta abrir su PR, ${SIN_ACTIVAR_LA_FUSION}.`,
  ].join('\n');
}

/** Cómo empieza, en la frase de la respuesta, cada clase de entrada antes de su texto. */
const ENTRADA_RESPONDIDA: Readonly<Record<Clase, string>> = {
  duda: 'A tu duda',
  fallo: 'Al fallo',
  'visto-bueno': 'A la espera del visto bueno',
};

/** La fecha del día como la escriben los tickets: dd-mm-aaaa, con ceros. */
export function fechaDelDia(ahora: Date): string {
  const dos = (numero: number): string => String(numero).padStart(2, '0');
  return `${dos(ahora.getDate())}-${dos(ahora.getMonth() + 1)}-${String(ahora.getFullYear())}`;
}

/** Cuánto lleva esperando: «3 min», «2 h», «1 d». */
export function espera(desde: string, ahora: Date): string {
  const minutos = Math.max(0, Math.floor((ahora.getTime() - new Date(desde).getTime()) / 60_000));
  if (minutos < 60) return `${String(minutos)} min`;
  if (minutos < 48 * 60) return `${String(Math.floor(minutos / 60))} h`;
  return `${String(Math.floor(minutos / (24 * 60)))} d`;
}

/** La entrada en unas líneas: id, clase, ticket y espera; después, la pregunta con sus opciones o el texto. */
export function textoDeLaEntrada(entrada: EntradaDeLaCola, ahora: Date): string {
  const cabecera = `${entrada.id} · ${entrada.clase} · ${entrada.ticket} · espera desde hace ${espera(entrada.fecha, ahora)}`;
  if (entrada.pregunta === undefined) return `${cabecera}\n  ${entrada.texto}`;
  const opciones = entrada.pregunta.opciones.map(
    ({ texto, porque, fuente }, i) =>
      `  ${String(i + 1)}. ${texto}${i === 0 ? ' (recomendada)' : ''}. Por qué: ${sinPuntoFinal(porque)}. Fuente: ${fuente}.`,
  );
  return [cabecera, `  ${entrada.pregunta.pregunta}`, ...opciones].join('\n');
}

function sinPuntoFinal(texto: string): string {
  return texto.trim().replace(/\.$/, '');
}
