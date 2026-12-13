// Tickets, carriles y situaciones de prueba para los tests de estado-tickets.ts, tickets.ts y tablero.ts.
import type { CarrilAbierto, Situacion } from '../../scripts/arnes/comun/estado-tickets.ts';
import { leerTicket } from '../../scripts/arnes/comun/tickets.ts';
import type { Ticket } from '../../scripts/arnes/comun/tickets.ts';
import { repositorioConCommit } from './temporal.ts';

export interface Frontmatter {
  fase?: string;
  area?: string;
  depende?: string;
  toca?: string;
  estado?: string;
  modelo?: string;
}

/** El texto de un ticket, con un frontmatter válido salvo lo que cambie `campos`. */
export function texto(
  campos: Frontmatter = {},
  cuerpo = '# Título\n\n**Hecho cuando:** make check\nen verde.\n',
): string {
  const { fase = 'impl', area = 'MATE', depende = '[]', toca = '[]', estado = 'abierto', modelo } = campos;
  const delModelo = modelo === undefined ? '' : `modelo: ${modelo}\n`;
  return `---\nfase: ${fase}\narea: ${area}\ndepende: ${depende}\ntoca: ${toca}\n${delModelo}estado: ${estado}\n---\n${cuerpo}`;
}

/** El ticket `id`, con el frontmatter de `texto` y, si se da, su `cuerpo`. */
export function ticket(id: string, campos: Frontmatter = {}, cuerpo?: string): Ticket {
  const leido = leerTicket(id, texto(campos, cuerpo));
  if ('problema' in leido) throw new Error(leido.problema);
  return leido;
}

export function carril(nombre: string, campos: Partial<CarrilAbierto> = {}): CarrilAbierto {
  return { nombre, rama: `impl/MATE/${nombre}`, commiteados: [], pr: undefined, dudas: undefined, ...campos };
}

/**
 * Un cuerpo de ticket con la sección «## Dudas»: `primeras` son las primeras líneas de sus dudas, como
 * «**¿A o B?** Respuesta: pendiente.», y cada una lleva debajo sus opciones.
 */
export function conDudas(...primeras: readonly string[]): string {
  const dudas = primeras.map((primera) => `${primera}\n\n- **Propuesta (recomendada).** A.\n- **Alternativa.** B.\n`);
  return `# Título\n\n**Hecho cuando:** make check en verde.\n\n## Por qué\n\nUn dato.\n\n## Dudas\n\n${dudas.join('\n')}`;
}

export function situacion(campos: Partial<Situacion>): Situacion {
  return {
    tickets: [],
    problemas: [],
    cerradas: [],
    pendientes: [],
    carriles: [],
    ficheros: ['src/a.ts', 'config/cerradas/DIAG'],
    ...campos,
  };
}

/** Repositorio con las áreas MATE y MAST en features/ y los tickets `ficheros` (id → texto). */
export function repositorioConTickets(ficheros: Readonly<Record<string, string>>): string {
  const feature = (area: string): string =>
    `# language: es\n@${area}\nCaracterística: ${area}\n\n  @${area}-1.1\n  Escenario: E\n    Dado algo\n`;
  const tickets = Object.fromEntries(Object.entries(ficheros).map(([id, t]) => [`docs/tickets/${id}.md`, t]));
  return repositorioConCommit({
    'features/MATE.feature': feature('MATE'),
    'features/MAST.feature': feature('MAST'),
    'src/carpeta/a.ts': '',
    'docs/tickets/_plantilla.md': 'no es un ticket',
    ...tickets,
  });
}
