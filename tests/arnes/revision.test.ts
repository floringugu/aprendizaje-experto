import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { transcriptsDelCarril } from '../../scripts/arnes/orquestador/procesos.ts';
import { queHacer } from '../../scripts/arnes/orquestador/reglas-de-parada.ts';
import {
  faltasDeLaRevision,
  leerCommits,
  leerLaSesion,
  revisoresDelPr,
  sinHallazgos,
  textoDeLaRevision,
  tocaPantallas,
} from '../../scripts/arnes/orquestador/revision.ts';
import type { CambiosDelPr, LlamadaARevisor, LoQueHizoLaSesion } from '../../scripts/arnes/orquestador/revision.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

const hora = (hh: string): Date => new Date(`2026-12-11T${hh}:00Z`);

function commit(hh: string, ...ficheros: string[]): CambiosDelPr['commits'][number] {
  return { fecha: hora(hh), ficheros };
}

/** Lo que cambia el PR: sus ficheros son los de sus commits. */
function cambios(...commits: CambiosDelPr['commits']): CambiosDelPr {
  return { ficheros: [...new Set(commits.flatMap(({ ficheros }) => ficheros))], commits };
}

function llamada(revisor: LlamadaARevisor['revisor'], hh: string, veredicto?: string): LlamadaARevisor {
  return { revisor, fecha: hora(hh), veredicto };
}

function sesion(llamadas: LlamadaARevisor[], capturas: string[] = []): LoQueHizoLaSesion {
  return { llamadas, capturas: capturas.map(hora) };
}

const BIEN = 'Sin hallazgos.';

describe('revisoresDelPr: qué revisores piden las rutas de un PR (plan §7)', () => {
  it('src/ pide los dos; tests/, revisor-codigo; features/ y la configuración de specs, revisor-evidencia', () => {
    expect(revisoresDelPr(['src/dominio/x.ts'])).toEqual(['revisor-codigo', 'revisor-evidencia']);
    expect(revisoresDelPr(['tests/unidad/x.test.ts'])).toEqual(['revisor-codigo']);
    expect(revisoresDelPr(['tests/arnes/x.test.ts'])).toEqual(['revisor-codigo']);
    expect(revisoresDelPr(['features/x.feature'])).toEqual(['revisor-evidencia']);
    expect(revisoresDelPr(['config/parametros/x.yaml'])).toEqual(['revisor-evidencia']);
    expect(revisoresDelPr(['config/peticion-ia.md'])).toEqual(['revisor-evidencia']);
  });

  it('un PR de solo tickets, docs o arnés fuera de esas rutas no pide ninguno', () => {
    expect(revisoresDelPr(['docs/tickets/x.md', 'docs/plan.md', 'scripts/arnes/x.ts', 'CLAUDE.md'])).toEqual([]);
    expect(revisoresDelPr(['config/peticion-ia.md.antes', 'srcx/y.ts'])).toEqual([]);
  });

  it('las pantallas son src/interfaz/cliente/ y src/interfaz/publico/', () => {
    expect(tocaPantallas(['src/interfaz/cliente/inicio.ts'])).toBe(true);
    expect(tocaPantallas(['src/interfaz/publico/estilos.css'])).toBe(true);
    expect(tocaPantallas(['src/interfaz/servidor/rutas.ts', 'docs/x.png'])).toBe(false);
  });
});

describe('faltasDeLaRevision: el veredicto y la llamada posterior al último commit', () => {
  const codigo = cambios(commit('10:00', 'tests/unidad/x.test.ts'));

  it('un PR que no pide revisor no tiene faltas', () => {
    expect(faltasDeLaRevision(cambios(commit('10:00', 'docs/tickets/x.md')), sesion([]))).toEqual([]);
  });

  it('con la última llamada posterior al último commit y «Sin hallazgos», no falta nada', () => {
    expect(faltasDeLaRevision(codigo, sesion([llamada('revisor-codigo', '10:05', BIEN)]))).toEqual([]);
  });

  it('el veredicto vale con «Sin hallazgos» al principio, también tras «Veredicto:»; otro texto, no', () => {
    expect(sinHallazgos('Sin hallazgos.')).toBe(true);
    expect(sinHallazgos('Veredicto: sin hallazgos en src/.')).toBe(true);
    expect(sinHallazgos('2 hallazgos: …')).toBe(false);
    expect(sinHallazgos('Hay hallazgos; sin hallazgos en tests/.')).toBe(false);
  });

  it('un revisor que falta vuelve al hijo', () => {
    expect(faltasDeLaRevision(codigo, sesion([]))).toEqual(['llama a revisor-codigo: el PR toca src/, tests/']);
  });

  it('un revisor llamado antes del último commit que toca sus rutas vuelve al hijo', () => {
    const tarde = cambios(commit('10:00', 'tests/unidad/x.test.ts'), commit('11:00', 'tests/unidad/y.test.ts'));
    expect(faltasDeLaRevision(tarde, sesion([llamada('revisor-codigo', '10:05', BIEN)]))).toEqual([
      'vuelve a llamar a revisor-codigo: su última llamada es anterior al último commit que toca src/, tests/',
    ]);
  });

  it('un commit posterior que no toca sus rutas (el ticket, las capturas) no obliga a llamarlo otra vez', () => {
    const conTicket = cambios(commit('10:00', 'tests/unidad/x.test.ts'), commit('11:00', 'docs/tickets/x.md'));
    expect(faltasDeLaRevision(conTicket, sesion([llamada('revisor-codigo', '10:05', BIEN)]))).toEqual([]);
  });

  it('un revisor con hallazgos, o sin informe todavía, vuelve al hijo', () => {
    expect(faltasDeLaRevision(codigo, sesion([llamada('revisor-codigo', '10:05', '3 hallazgos reales')]))).toEqual([
      'revisor-codigo trae hallazgos («3 hallazgos reales»): arréglalos, commitea y vuelve a llamarlo',
    ]);
    expect(faltasDeLaRevision(codigo, sesion([llamada('revisor-codigo', '10:05')]))).toEqual([
      'revisor-codigo no ha devuelto su informe: espera a que termine',
    ]);
  });

  it('cuenta la última llamada a cada revisor, no la primera', () => {
    const antesMal = [llamada('revisor-codigo', '10:05', '1 hallazgo'), llamada('revisor-codigo', '10:30', BIEN)];
    expect(faltasDeLaRevision(codigo, sesion(antesMal))).toEqual([]);
    const despuesMal = [llamada('revisor-codigo', '10:30', '1 hallazgo'), llamada('revisor-codigo', '10:05', BIEN)];
    expect(faltasDeLaRevision(codigo, sesion(despuesMal))).toHaveLength(1);
  });

  it('un PR de src/ pide los dos revisores, cada uno con su veredicto', () => {
    const src = cambios(commit('10:00', 'src/dominio/x.ts'));
    expect(faltasDeLaRevision(src, sesion([llamada('revisor-codigo', '10:05', BIEN)]))).toEqual([
      'llama a revisor-evidencia: el PR toca features/, config/parametros/, config/peticion-ia.md, src/',
    ]);
  });
});

describe('faltasDeLaRevision: un PR de pantallas sin capturas de agent-browser no se fusiona', () => {
  const PANTALLA = 'src/interfaz/cliente/inicio.ts';
  const CAPTURA = 'docs/areas/TARE/maquetas/capturas/inicio-movil-claro.png';
  const revisados = [llamada('revisor-codigo', '10:10', BIEN), llamada('revisor-evidencia', '10:10', BIEN)];

  it('sin capturas en el PR ni en la sesión, le faltan las dos cosas', () => {
    expect(faltasDeLaRevision(cambios(commit('10:00', PANTALLA)), sesion(revisados))).toEqual([
      'el PR toca pantallas y no lleva sus capturas (.png): commitea las de las pantallas que cambia',
      'haz las capturas de las pantallas que cambia con agent-browser, después de su último commit',
    ]);
  });

  it('con capturas en el PR pero hechas antes del último commit de las pantallas, falta hacerlas otra vez', () => {
    const pr = cambios(commit('10:00', PANTALLA), commit('10:20', CAPTURA));
    expect(faltasDeLaRevision(pr, sesion(revisados, ['09:50']))).toEqual([
      'haz las capturas de las pantallas que cambia con agent-browser, después de su último commit',
    ]);
  });

  it('un .png dentro de src/ no es una captura', () => {
    const pr = cambios(commit('10:00', PANTALLA, 'src/interfaz/publico/icono.png'));
    expect(faltasDeLaRevision(pr, sesion(revisados, ['10:05']))).toEqual([
      'el PR toca pantallas y no lleva sus capturas (.png): commitea las de las pantallas que cambia',
    ]);
  });

  it('con las capturas hechas tras el último commit de las pantallas, y en el PR, no falta nada', () => {
    const pr = cambios(commit('10:00', PANTALLA), commit('10:20', CAPTURA));
    expect(faltasDeLaRevision(pr, sesion(revisados, ['10:05']))).toEqual([]);
  });
});

describe('las faltas en las reglas de parada', () => {
  const PR = { numero: 9, estado: 'abierto', ci: 'verde', rojas: [], fusionAutomatica: false } as const;
  const base = { parada: 'sin-cambios', pr: PR, fallo: undefined, dudas: [], esperado: false } as const;
  const contadores = { relevos: 0, reanudaciones: 0, revisiones: 0 };

  it('un revisor que falta o trae hallazgos vuelve al hijo con lo que le falta', () => {
    const src = cambios(commit('10:00', 'tests/unidad/x.test.ts'));
    for (const llamadas of [[], [llamada('revisor-codigo', '10:05', '2 hallazgos')]]) {
      const faltas = faltasDeLaRevision(src, sesion(llamadas));
      const accion = queHacer({ ...base, ...contadores, faltas });
      expect(accion.tipo).toBe('revisar');
      expect(accion.tipo === 'revisar' && accion.frase).toContain(faltas[0]);
    }
  });

  it('un PR con rutas con dueño (features/, docs/plan.md) también recibe la fusión automática', () => {
    const conDueno = cambios(commit('10:00', 'features/x.feature', 'docs/plan.md', '.claude/hooks/x.ts'));
    const faltas = faltasDeLaRevision(conDueno, sesion([llamada('revisor-evidencia', '10:05', BIEN)]));
    expect(queHacer({ ...base, ...contadores, faltas })).toEqual({ tipo: 'fusionar', pr: 9 });
  });

  it('un PR de solo tickets recibe la fusión automática sin revisores', () => {
    const faltas = faltasDeLaRevision(cambios(commit('10:00', 'docs/tickets/x.md')), sesion([]));
    expect(queHacer({ ...base, ...contadores, faltas })).toEqual({ tipo: 'fusionar', pr: 9 });
  });
});

describe('textoDeLaRevision (el modo en seco con --pr)', () => {
  it('dice los revisores, sus llamadas, las capturas y lo que falta', () => {
    const pr = cambios(commit('10:00', 'src/interfaz/cliente/x.ts'));
    const texto = textoDeLaRevision(pr, sesion([llamada('revisor-codigo', '10:05', BIEN)], ['10:06']));
    expect(texto).toEqual([
      'Revisores que piden sus rutas: revisor-codigo, revisor-evidencia.',
      '  2026-12-11 10:05 revisor-codigo: Sin hallazgos.',
      'Toca pantallas; capturas de agent-browser: 2026-12-11 10:06.',
      'Le falta:',
      '  - llama a revisor-evidencia: el PR toca features/, config/parametros/, config/peticion-ia.md, src/',
      '  - el PR toca pantallas y no lleva sus capturas (.png): commitea las de las pantallas que cambia',
    ]);
    expect(textoDeLaRevision(cambios(commit('10:00', 'docs/tickets/x.md')), sesion([]))).toEqual([
      'Revisores que piden sus rutas: ninguno.',
      'No toca pantallas.',
      'A la revisión no le falta nada.',
    ]);
  });
});

describe('leerCommits', () => {
  it('lee la salida de «git log --format=%x00%cI --name-only»', () => {
    const salida =
      '\x002026-12-11T11:00:00+01:00\n\ndocs/tickets/x.md\n\x002026-12-11T10:00:00+01:00\n\nsrc/a.ts\nsrc/b.ts\n';
    expect(leerCommits(salida)).toEqual([
      { fecha: new Date('2026-12-11T10:00:00Z'), ficheros: ['docs/tickets/x.md'] },
      { fecha: new Date('2026-12-11T09:00:00Z'), ficheros: ['src/a.ts', 'src/b.ts'] },
    ]);
    expect(leerCommits('')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Los transcripts, con la forma medida el 11-12-2026 en ~/.claude/projects/
// ---------------------------------------------------------------------------

function linea(evento: object, timestamp: string): string {
  return JSON.stringify({ ...evento, timestamp: `2026-12-11T${timestamp}:00.000Z` });
}

function usoDeAgente(id: string, revisor: string, timestamp: string): string {
  const bloque = { type: 'tool_use', id, name: 'Agent', input: { subagent_type: revisor, prompt: 'Revisa.' } };
  return linea({ type: 'assistant', message: { content: [bloque] } }, timestamp);
}

function resultado(id: string, texto: string, timestamp: string): string {
  const bloque = { type: 'tool_result', tool_use_id: id, content: [{ type: 'text', text: texto }] };
  return linea({ type: 'user', message: { content: [bloque] } }, timestamp);
}

function bash(orden: string, timestamp: string): string {
  const bloque = { type: 'tool_use', id: `b-${timestamp}`, name: 'Bash', input: { command: orden } };
  return linea({ type: 'assistant', message: { content: [bloque] } }, timestamp);
}

const LANZADO = (agente: string): string =>
  `Async agent launched successfully. (This tool result is internal metadata.)\nagentId: ${agente} (internal ID - do not mention to user.)\nThe agent is working in the background.`;

describe('leerLaSesion: las llamadas a los revisores, sus veredictos y las capturas', () => {
  it('un revisor en primer plano: su veredicto es la primera línea del resultado, sin las marcas de Markdown', () => {
    const texto = [
      usoDeAgente('u1', 'revisor-codigo', '10:00'),
      resultado('u1', '\n**Sin hallazgos.**\n\nDetalle…', '10:04'),
      usoDeAgente('u2', 'general-purpose', '10:05'),
      resultado('u2', 'Sin hallazgos.', '10:06'),
    ].join('\n');
    expect(leerLaSesion(texto)).toEqual({
      llamadas: [{ revisor: 'revisor-codigo', fecha: hora('10:00'), veredicto: 'Sin hallazgos.' }],
      capturas: [],
    });
  });

  it('en segundo plano, desde diciembre: el informe llega en «<agent-message>», con las líneas sangradas', () => {
    const mensaje =
      '<agent-message from="a66318">\n[Subagent hand-back] The text below is the final report. The report follows:\n' +
      '  Sin hallazgos en src/.\n  \n  Detalle.\n</agent-message>';
    const texto = [
      usoDeAgente('u1', 'revisor-evidencia', '10:00'),
      resultado('u1', LANZADO('a66318'), '10:00'),
      linea({ type: 'queue-operation', operation: 'enqueue', content: mensaje }, '10:09'),
      linea({ type: 'user', message: { content: mensaje } }, '10:09'),
    ].join('\n');
    expect(leerLaSesion(texto).llamadas).toEqual([
      { revisor: 'revisor-evidencia', fecha: hora('10:00'), veredicto: 'Sin hallazgos en src/.' },
    ]);
  });

  it('en segundo plano, hasta noviembre: el informe llega en «<result>» de «<task-notification>»', () => {
    const notificacion = (agente: string, resultadoDelAgente: string): string =>
      `<task-notification>\n<task-id>${agente}</task-id>\n<status>completed</status>\n<result>${resultadoDelAgente}</result>\n</task-notification>`;
    const texto = [
      usoDeAgente('u1', 'revisor-codigo', '10:00'),
      resultado('u1', LANZADO('a1'), '10:00'),
      linea({ type: 'user', message: { content: notificacion('a1', '2 hallazgos:\n- uno') } }, '10:08'),
      linea({ type: 'user', message: { content: notificacion('otro', 'Sin hallazgos.') } }, '10:09'),
    ].join('\n');
    expect(leerLaSesion(texto).llamadas).toEqual([
      { revisor: 'revisor-codigo', fecha: hora('10:00'), veredicto: '2 hallazgos:' },
    ]);
  });

  it('la notificación de diciembre que remite al «<agent-message>» no es el informe', () => {
    const remite = `<task-notification>\n<task-id>a1</task-id>\n<result>This agent's report was delivered to you as a message from "a1". Read it there.\n</result>\n</task-notification>`;
    const texto = [
      usoDeAgente('u1', 'revisor-codigo', '10:00'),
      resultado('u1', LANZADO('a1'), '10:00'),
      linea({ type: 'queue-operation', content: remite }, '10:08'),
    ].join('\n');
    expect(leerLaSesion(texto).llamadas[0]?.veredicto).toBeUndefined();
  });

  it('una captura es una orden de Bash con «agent-browser … screenshot»; su ayuda o un grep, no', () => {
    const texto = [
      bash('agent-browser --session s screenshot /tmp/capturas/inicio.png', '10:00'),
      bash('cat > /tmp/cap.sh <<EOF\nagent-browser --session $S screenshot "$1.png"\nEOF', '10:01'),
      bash('agent-browser --help | grep screenshot', '10:02'),
      bash('agent-browser open http://localhost:5173', '10:03'),
    ].join('\n');
    expect(leerLaSesion(texto).capturas).toEqual([hora('10:00'), hora('10:01')]);
  });

  it('un stream de «claude -p» lleva la hora delante, separada por un tabulador', () => {
    const uso = JSON.stringify({
      type: 'assistant',
      message: { content: [{ type: 'tool_use', id: 'u1', name: 'Task', input: { subagent_type: 'revisor-codigo' } }] },
    });
    const vuelta = JSON.stringify({
      type: 'user',
      message: { content: [{ type: 'tool_result', tool_use_id: 'u1', content: 'Veredicto: sin hallazgos.' }] },
    });
    const texto = `2026-12-11T10:00:00.000Z\t${uso}\n2026-12-11T10:03:00.000Z\t${vuelta}\nbasura`;
    expect(leerLaSesion(texto).llamadas).toEqual([
      { revisor: 'revisor-codigo', fecha: hora('10:00'), veredicto: 'Veredicto: sin hallazgos.' },
    ]);
  });
});

describe('transcriptsDelCarril', () => {
  it('junta los transcripts de las sesiones del carril y después los de sus subagentes', () => {
    const proyectos = directorioTemporal();
    const carril = '/home/x/aprendizaje-experto-mi_carril.2';
    const carpeta = '-home-x-aprendizaje-experto-mi-carril-2';
    escribirFicheros(proyectos, {
      [path.join(carpeta, 'b.jsonl')]: 'sesion',
      [path.join(carpeta, 'b', 'subagents', 'agent-1.jsonl')]: 'subagente',
      [path.join(carpeta, 'b', 'subagents', 'agent-1.meta.json')]: 'no',
      [path.join(carpeta, 'b', 'tool-results', 'r.txt')]: 'no',
      [path.join(carpeta, 'notas.txt')]: 'no',
      [path.join('-home-x-otro', 'a.jsonl')]: 'otro carril',
    });
    expect(transcriptsDelCarril(carril, proyectos)).toBe('sesion\nsubagente');
    expect(transcriptsDelCarril('/home/x/sin-sesiones', proyectos)).toBe('');
  });
});
