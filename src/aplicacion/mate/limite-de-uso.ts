// El rechazo de `RedactorIa.redactar` cuando Claude Code dice que se ha llegado al límite de uso (ticket
// `pant-pantallas-material`, decisión 7). Lo lanza el adaptador (`src/infraestructura/mate/claude-code-en-pc.ts`) y
// lo reconoce la pantalla de Material para decir el motivo. Vive aquí y no en el adaptador porque
// `src/interfaz/` no puede importar `src/infraestructura/`. No lleva la salida de `claude`: pueden ir en ella el
// texto del material y datos de la cuenta, y no se enseñan ni se registran.

/** La IA no puede redactar porque la cuenta ha llegado a su límite de uso; volver a intentarlo más tarde sí puede. */
export class LimiteDeUsoDeLaIa extends Error {
  constructor() {
    super('Claude Code ha llegado a su límite de uso.');
    this.name = 'LimiteDeUsoDeLaIa';
  }
}
