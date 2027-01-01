import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { leerDiario } from '../../scripts/arnes/comun/diario-noche.ts';
import { MODELOS } from '../../scripts/arnes/comun/tickets.ts';
import { abrirWorktree, directorioDeWorktree } from '../../scripts/arnes/comun/worktrees.ts';
import { colaDe } from '../../scripts/arnes/orquestador/cola.ts';
import { abrirAlmacen } from '../../scripts/arnes/orquestador/estado.ts';
import type { TicketPropio } from '../../scripts/arnes/orquestador/estado.ts';
import {
  aplicar,
  argumentosDeLaSesion,
  conElEstadoDelRelevo,
  PETICION,
  retirar,
  TRAS_EL_LIMITE,
} from '../../scripts/arnes/orquestador/marcha.ts';
import type { Contexto } from '../../scripts/arnes/orquestador/contexto.ts';
import { PASOS, principal } from './carriles-de-prueba.ts';
import { propio } from './orquestador-de-prueba.ts';
import { commit, fusionarComoGitHub } from './origen.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

const OPCIONES = ['--effort', 'high', '--permission-mode', 'auto'];

describe('conElEstadoDelRelevo', () => {
  it('al lanzar, una sesión nueva lleva el estado y una reanudada no', () => {
    const carril = directorioTemporal();
    mkdirSync(`${carril}/reports`, { recursive: true });
    writeFileSync(`${carril}/reports/relevo.md`, 'la nota\n');
    const nueva = conElEstadoDelRelevo({ tipo: 'nueva' }, carril);
    expect(nueva.tipo === 'nueva' ? nueva.anexo : undefined).toContain('la nota');
    const reanudar = { tipo: 'reanudar', frase: 'sigue' } as const;
    expect(conElEstadoDelRelevo(reanudar, carril)).toEqual(reanudar);
  });
});

describe('argumentosDeLaSesion', () => {
  it('una sesión nueva lleva la petición, el modelo, el esfuerzo high y el modo auto', () => {
    expect(argumentosDeLaSesion({ tipo: 'nueva' }, undefined, 'sonnet')).toEqual([
      '-p',
      PETICION,
      '--model',
      'sonnet',
      ...OPCIONES,
    ]);
  });

  it('una sesión nueva con anexo lo lleva tras la petición de siempre', () => {
    expect(argumentosDeLaSesion({ tipo: 'nueva', anexo: 'EL ANEXO' }, undefined, 'sonnet')[1]).toBe(
      `${PETICION}\n\nEL ANEXO`,
    );
  });

  it('una sesión nueva no reanuda la anterior, aunque se conozca su id', () => {
    const argumentos = argumentosDeLaSesion({ tipo: 'nueva' }, 'sesion-vieja', 'sonnet');
    expect(argumentos).not.toContain('--resume');
    expect(argumentos).toContain(PETICION);
  });

  it('reanudar lleva la frase y el id de la sesión en lugar de la petición', () => {
    expect(argumentosDeLaSesion({ tipo: 'reanudar', frase: TRAS_EL_LIMITE }, 'abc-123', 'sonnet')).toEqual([
      '-p',
      TRAS_EL_LIMITE,
      '--resume',
      'abc-123',
      '--model',
      'sonnet',
      ...OPCIONES,
    ]);
  });

  it('reanudar sin saber la sesión empieza una nueva con la petición y, tras ella, la frase', () => {
    expect(argumentosDeLaSesion({ tipo: 'reanudar', frase: 'sigue' }, undefined, 'sonnet')).toEqual([
      '-p',
      `${PETICION}\n\nsigue`,
      '--model',
      'sonnet',
      ...OPCIONES,
    ]);
  });

  it('reanudar sin sesión no pierde la respuesta del dueño: la frase va entera tras la petición', () => {
    const frase = 'El dueño ha respondido a lo que esperaba en su cola:\n- A tu duda «¿Cuál?»: la primera';
    const [, peticion] = argumentosDeLaSesion({ tipo: 'reanudar', frase }, undefined, 'opus');
    expect(peticion?.startsWith(PETICION)).toBe(true);
    expect(peticion?.endsWith(frase)).toBe(true);
  });

  it('la petición lleva las decisiones del dueño como dudas del ticket y las tres pautas de ahorro de cuota', () => {
    expect(PETICION).toContain('duda en tu ticket');
    expect(PETICION).toContain('no preguntes');
    expect(PETICION).toContain('sin activar la fusión automática del PR del carril');
    expect(PETICION).not.toContain('DECISIÓN PENDIENTE');
    expect(PETICION).toContain('prettier, tsc, eslint, knip');
    expect(PETICION).toContain('fichero:línea');
    expect(PETICION).toContain('agrupa lecturas y ediciones');
  });

  it.each(MODELOS)('pasa el modelo «%s» tal cual, también el de la escalada a Opus', (modelo) => {
    const argumentos = argumentosDeLaSesion({ tipo: 'nueva' }, undefined, modelo);
    expect(argumentos.slice(argumentos.indexOf('--model'), argumentos.indexOf('--model') + 2)).toEqual([
      '--model',
      modelo,
    ]);
  });
});

/** El contexto de una marcha, con los tickets propios `tickets` ya en su estado y lo que dice en `dicho`. */
function contextoCon(principalDeLaPrueba: string, tickets: readonly TicketPropio[], dicho: string[]): Contexto {
  const almacen = abrirAlmacen(directorioTemporal(), true);
  almacen.cambiar((estado) => ({ ...estado, tickets }));
  return {
    principal: principalDeLaPrueba,
    almacen,
    tokens: new Map(),
    procesos: new Set(),
    hayQueParar: () => false,
    decir: (texto) => {
      dicho.push(texto);
    },
  };
}

/** El carril «pasos» abierto con un PR suyo que GitHub ya ha fusionado. */
function carrilFusionado(raiz: string): string {
  expect(abrirWorktree(raiz, PASOS).ok).toBe(true);
  const carril = directorioDeWorktree(raiz, PASOS.nombre);
  commit(carril, 'mi PR', { 'a.txt': 'a\n' });
  fusionarComoGitHub(carril, 'impl/MATE/pasos');
  return carril;
}

describe('retirar', () => {
  it('con el PR fusionado retira el carril, olvida el ticket y lo dice', () => {
    const raiz = principal();
    const carril = carrilFusionado(raiz);
    const dicho: string[] = [];
    const contexto = contextoCon(raiz, [propio('pasos'), propio('otro')], dicho);
    retirar(contexto, 'pasos', 12);
    expect(existsSync(carril)).toBe(false);
    expect(contexto.almacen.leer().tickets.map(({ id }) => id)).toEqual(['otro']);
    expect(dicho).toEqual(['pasos: PR #12 fusionado; carril retirado.']);
    expect(leerDiario(contexto.almacen.carpeta)).toEqual([]);
  });

  it('al retirar el carril anota en la cola que el ticket se ha cerrado, y el parte deja de verlo pendiente', () => {
    const raiz = principal();
    carrilFusionado(raiz);
    const contexto = contextoCon(raiz, [propio('pasos')], []);
    contexto.almacen.entrar({ ticket: 'pasos', clase: 'visto-bueno', texto: 'el PR #12 espera tu aprobación' });
    retirar(contexto, 'pasos', 12);
    expect(contexto.almacen.leerLaCola().map(({ tipo }) => tipo)).toEqual(['entra', 'cerrada']);
    expect(colaDe(contexto.almacen.leerLaCola()).pendientes).toEqual([]);
  });

  it('si el carril no se deja retirar, sus entradas siguen en la cola', () => {
    const raiz = principal();
    const carril = carrilFusionado(raiz);
    escribirFicheros(carril, { 'sin-commit.txt': 'x\n' });
    const contexto = contextoCon(raiz, [propio('pasos')], []);
    contexto.almacen.entrar({ ticket: 'pasos', clase: 'visto-bueno', texto: 'el PR #12 espera tu aprobación' });
    retirar(contexto, 'pasos', 12);
    expect(contexto.almacen.leerLaCola().map(({ tipo }) => tipo)).toEqual(['entra']);
  });

  it('retira solo el carril del ticket: otro carril abierto sigue donde estaba', () => {
    const raiz = principal();
    carrilFusionado(raiz);
    expect(abrirWorktree(raiz, { nombre: 'ajeno', fase: 'impl', area: 'MATE' }).ok).toBe(true);
    const ajeno = directorioDeWorktree(raiz, 'ajeno');
    retirar(contextoCon(raiz, [propio('pasos')], []), 'pasos', 12);
    expect(existsSync(ajeno)).toBe(true);
  });

  it('si el carril no se deja retirar, lo deja en la cola con el motivo y lo avisa en el diario', () => {
    const raiz = principal();
    const carril = carrilFusionado(raiz);
    escribirFicheros(carril, { 'sin-commit.txt': 'x\n' });
    const dicho: string[] = [];
    const contexto = contextoCon(raiz, [propio('pasos')], dicho);
    retirar(contexto, 'pasos', 12);
    expect(existsSync(carril)).toBe(true);
    const [restante] = contexto.almacen.leer().tickets;
    expect(restante?.situacion).toBe('cola');
    expect(restante?.motivo).toMatch(/^El carril no se ha retirado: .*sin commitear/);
    expect(dicho).toEqual(['pasos: PR #12 fusionado; el carril no se ha podido retirar.']);
    expect(leerDiario(contexto.almacen.carpeta)).toEqual([
      expect.objectContaining({ tipo: 'aviso', ticket: 'pasos', texto: restante?.motivo }),
    ]);
  });

  it('un ticket que sigue en el estado conserva el resto de sus campos al pasar a la cola', () => {
    const raiz = principal();
    const carril = carrilFusionado(raiz);
    escribirFicheros(carril, { 'sin-commit.txt': 'x\n' });
    const contexto = contextoCon(raiz, [propio('pasos', { sesion: 'abc', relevos: 2 })], []);
    retirar(contexto, 'pasos', 12);
    const [restante] = contexto.almacen.leer().tickets;
    expect({ ...restante, motivo: undefined }).toEqual({
      ...propio('pasos', { sesion: 'abc', relevos: 2 }),
      situacion: 'cola',
      motivo: undefined,
    });
    expect(restante?.motivo).toMatch(/sin commitear/);
  });
});

describe('aplicar: lo que deja en la cola del dueño cada acción que termina la marcha', () => {
  /** Un contexto con el ticket «pasos» en marcha, sin cuentas de los hijos y con un carril que no existe. */
  function contextoDeAplicar(): Contexto {
    return contextoCon(directorioTemporal(), [propio('pasos', { sesion: 'abc' })], []);
  }

  function aplicarA(contexto: Contexto, accion: Parameters<typeof aplicar>[1]['accion']): ReturnType<typeof aplicar> {
    return aplicar(contexto, { id: 'pasos', cuenta: 'oauth-token', accion, avanzo: true });
  }

  function pendientes(contexto: Contexto): { clase: string; texto: string; ticket: string }[] {
    return colaDe(contexto.almacen.leerLaCola()).pendientes.map(({ clase, texto, ticket }) => ({
      clase,
      texto,
      ticket,
    }));
  }

  it('«cola»: entra un fallo con el motivo y el ticket queda en la situación «cola», sin sesión siguiente', async () => {
    const contexto = contextoDeAplicar();
    const siguiente = await aplicarA(contexto, { tipo: 'cola', motivo: 'la CI sigue en rojo' });
    expect(siguiente).toBeUndefined();
    expect(pendientes(contexto)).toEqual([{ clase: 'fallo', texto: 'la CI sigue en rojo', ticket: 'pasos' }]);
    expect(contexto.almacen.leer().tickets).toEqual([
      propio('pasos', { sesion: 'abc', situacion: 'cola', motivo: 'la CI sigue en rojo' }),
    ]);
  });

  it('«visto-bueno»: entra una entrada de visto bueno que dice que el PR espera la aprobación, y el ticket queda en la cola', async () => {
    const contexto = contextoDeAplicar();
    const siguiente = await aplicarA(contexto, { tipo: 'visto-bueno', pr: 7 });
    expect(siguiente).toBeUndefined();
    expect(pendientes(contexto)).toEqual([
      { clase: 'visto-bueno', texto: 'el PR #7 espera tu aprobación', ticket: 'pasos' },
    ]);
    expect(contexto.almacen.leer().tickets[0]).toMatchObject({
      situacion: 'cola',
      motivo: 'el PR #7 espera tu aprobación',
    });
  });

  it('«dudas»: cada duda entra como duda (sin cuentas, tal cual y con su aviso) y el ticket queda en la cola', async () => {
    const contexto = contextoDeAplicar();
    const siguiente = await aplicarA(contexto, { tipo: 'dudas', preguntas: ['¿A o B?', '¿C o D?'] });
    expect(siguiente).toBeUndefined();
    expect(pendientes(contexto)).toEqual([
      { clase: 'duda', texto: '¿A o B?', ticket: 'pasos' },
      { clase: 'duda', texto: '¿C o D?', ticket: 'pasos' },
    ]);
    expect(contexto.almacen.leer().tickets[0]).toMatchObject({
      situacion: 'cola',
      motivo: 'espera tus respuestas a sus dudas (2)',
    });
    const avisos = leerDiario(contexto.almacen.carpeta).filter(({ tipo }) => tipo === 'aviso');
    expect(avisos).toHaveLength(2);
    expect(avisos[0]).toHaveProperty('texto', expect.stringContaining('La duda entra sin preparar'));
  });

  it('«dudas»: el ticket pasa a la cola después de meter las dudas, no antes: si el servicio cae a mitad, sigue en marcha', async () => {
    const contexto = contextoDeAplicar();
    const { almacen } = contexto;
    const situaciones: (string | undefined)[] = [];
    const espiado: Contexto = {
      ...contexto,
      almacen: {
        ...almacen,
        entrar: (entrada) => {
          situaciones.push(almacen.leer().tickets[0]?.situacion);
          almacen.entrar(entrada);
        },
      },
    };
    await aplicarA(espiado, { tipo: 'dudas', preguntas: ['¿A o B?', '¿C o D?'] });
    expect(situaciones).toEqual(['en-marcha', 'en-marcha']);
    expect(almacen.leer().tickets[0]?.situacion).toBe('cola');
  });

  it('«dudas» con todas ya en la cola: entra un fallo, no otra duda, y el ticket queda en la cola', async () => {
    const contexto = contextoDeAplicar();
    contexto.almacen.entrar({ ticket: 'pasos', clase: 'duda', texto: '¿A o B?' });
    contexto.almacen.anotarEnLaCola({ tipo: 'respuesta', id: 'c1', ticket: 'pasos', texto: 'A' });
    await aplicarA(contexto, { tipo: 'dudas', preguntas: ['¿A o B?'] });
    const [fallo, ...resto] = pendientes(contexto);
    expect(resto).toEqual([]);
    expect(fallo).toMatchObject({ clase: 'fallo', ticket: 'pasos' });
    expect(fallo?.texto).toContain('dudas sin responder');
    expect(fallo?.texto).toContain('¿A o B?');
    expect(contexto.almacen.leer().tickets[0]?.situacion).toBe('cola');
  });
});
