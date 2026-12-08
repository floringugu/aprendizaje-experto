import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { Ficheros } from '../../../../src/aplicacion/comun/puertos.ts';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import { modeloDeHoy } from '../../../../src/aplicacion/pant/pantalla-hoy.ts';
import { textoDeLaTarjeta } from '../../../../src/aplicacion/pant/tarjeta-de-rangos.ts';
import { MS_POR_SEMANA } from '../../../../src/dominio/comun/unidades.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { SELECTOR_NUEVO, TEMA_BASE } from './tema-de-prueba.ts';

function appEmparejada() {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const app = crearAplicacion(dependenciasDePrueba(ficheros, () => ({})));
  const clave = app.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
  const resultado = app.emparejar({ clave });
  const dispositivo = resultado.ok ? resultado.valor.dispositivo : '';
  return { app, ficheros, contenidos, dispositivo };
}

describe('abrirPantalla (@PANT-1.2)', () => {
  it('sin dispositivo rechaza con la causa sin_emparejar y sin nada del progreso', () => {
    const { app } = appEmparejada();
    const resultado = app.abrirPantalla({ pantalla: 'hoy' });
    expect(resultado).toStrictEqual({
      ok: false,
      motivo: 'Este dispositivo no está emparejado: abre el QR en el PC',
      causa: 'sin_emparejar',
    });
    expect(JSON.stringify(resultado)).not.toContain('progreso');
  });

  it('con un dispositivo desconocido rechaza igual, para cada pantalla', () => {
    const { app } = appEmparejada();
    for (const pantalla of ['hoy', 'practica', 'ajustes'] as const) {
      const resultado = app.abrirPantalla({ dispositivo: 'desconocido', pantalla });
      expect(resultado.ok).toBe(false);
      expect(resultado.ok ? undefined : resultado.causa).toBe('sin_emparejar');
    }
  });

  it('con el dispositivo emparejado abre hoy; practica, sin dominio, rechaza', () => {
    const { app, dispositivo } = appEmparejada();
    expect(app.abrirPantalla({ dispositivo, pantalla: 'hoy' })).toStrictEqual({
      ok: true,
      valor: {
        pantalla: 'hoy',
        tema: TEMA_BASE,
        dominios: [],
        aviso: TEXTO_DEL_AVISO,
        tarjetaDeRangos: textoDeLaTarjeta(SEMANAS_DE_FONDO),
      },
    });
    expect(app.abrirPantalla({ dispositivo, pantalla: 'practica' })).toStrictEqual({
      ok: false,
      motivo: 'Falta el dominio de la Sesión de práctica.',
    });
  });
});

describe('Ajustes (@PANT-3.1, @PANT-3.2)', () => {
  it('sin preferencias guardadas muestra las de por defecto', () => {
    const { app, dispositivo } = appEmparejada();
    expect(app.abrirPantalla({ dispositivo, pantalla: 'ajustes' })).toStrictEqual({
      ok: true,
      valor: {
        pantalla: 'ajustes',
        tema: TEMA_BASE,
        selectorDeTema: SELECTOR_NUEVO,
        preferencias: { tema: 'automatico', vibracion: true },
        queEsEstaAplicacion: TEXTO_DEL_AVISO,
      },
    });
  });

  it('muestra las preferencias guardadas', () => {
    const { app, dispositivo } = appEmparejada();
    app.cambiarPreferencias({ tema: 'oscuro', vibracion: false });
    expect(app.abrirPantalla({ dispositivo, pantalla: 'ajustes' })).toStrictEqual({
      ok: true,
      valor: {
        pantalla: 'ajustes',
        tema: TEMA_BASE,
        selectorDeTema: SELECTOR_NUEVO,
        preferencias: { tema: 'oscuro', vibracion: false },
        queEsEstaAplicacion: TEXTO_DEL_AVISO,
      },
    });
  });
});

// Hoy (PANT, `pant-pantallas`): cada dominio del índice con lo que dicen los casos de uso de DIAG, MAST y PLAN.
// Ningún escenario de la feature cubre el contenido de Hoy, así que los tests citan la regla en la que se apoyan.

const DOMINIO = 'ficticio';
const RUTA_DEL_CONTENIDO = `contenido/${DOMINIO}.json`;
const UNA_SEMANA = MS_POR_SEMANA;
/** Las semanas de retención de la configuración de estos tests, con las que sale escrita la tarjeta de los rangos (@PANT-12.5). */
const SEMANAS_DE_RETENCION = [1];
/** Las de `dependenciasDePrueba` cuando el test no las pone: las de `appEmparejada`. */
const SEMANAS_DE_FONDO = [1, 4];
/** El rango de un dominio sin fase: gris y sin nombre (@PANT-10.2). */
const SIN_FASE = { color: 'sin-rango' };

/** El contenido de los dominios de estos tests: tres objetivos, en este orden (no el alfabético), y el ítem H1 de O1. */
const MESA = mesaDe({}, { objetivos: [objetivo('O3'), objetivo('O1'), objetivo('O2')], items: [item('H1')] });

/** Guarda el contenido del dominio y lo apunta en el índice, como lo deja la revisión del material. */
function guardarDominio(ficheros: Ficheros, dominio: string): void {
  escribirMesa(ficheros, MESA, dominio);
  apuntarDominio(ficheros, dominio);
}

/** Un entorno sobre esos ficheros, con la persona recién llegada y una prueba de retención a la semana de dominar. */
function entornoSobre(ficheros: Ficheros): Entorno {
  const dependencias = dependenciasDePrueba(ficheros, () => ({ retencion_diferida_semanas: { valor: [1] } }));
  return { dependencias, persona: new EstadoPersona() };
}

/** Un entorno con `ficticio` guardado y apuntado, y la persona en la fase dada. */
function entornoEnFase(fase: 'diagnostico' | 'novato' | 'intermedio'): Entorno {
  const { ficheros } = ficherosEnMemoria();
  guardarDominio(ficheros, DOMINIO);
  const entorno = entornoSobre(ficheros);
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, fase);
  return entorno;
}

/**
 * Los mismos ficheros, contando las lecturas del contenido de `ficticio`. Las que pasan de `lecturasQueVen` ya no
 * lo encuentran, como si alguien lo hubiera borrado entre dos casos de uso.
 */
function ficherosContandoLecturas(ficheros: Ficheros, lecturasQueVen = Number.POSITIVE_INFINITY) {
  let lecturas = 0;
  const contando: Ficheros = {
    leer: (ruta) => {
      if (ruta !== RUTA_DEL_CONTENIDO) {
        return ficheros.leer(ruta);
      }
      lecturas += 1;
      return lecturas <= lecturasQueVen ? ficheros.leer(ruta) : undefined;
    },
    escribir: ficheros.escribir.bind(ficheros),
  };
  return { ficheros: contando, lecturas: () => lecturas };
}

describe('modeloDeHoy: los dominios del índice (decisión 7 de pant-pantallas)', () => {
  it('sin dominios en el índice no hay ninguno, aunque haya contenido guardado sin apuntar', () => {
    const { ficheros } = ficherosEnMemoria();
    // El aviso y la tarjeta salen solo la primera vez (@PANT-9.1, @PANT-12.1): la segunda llamada sobre los mismos ficheros ya no los lleva.
    expect(modeloDeHoy(entornoSobre(ficheros))).toStrictEqual({
      pantalla: 'hoy',
      tema: TEMA_BASE,
      dominios: [],
      aviso: TEXTO_DEL_AVISO,
      tarjetaDeRangos: textoDeLaTarjeta(SEMANAS_DE_RETENCION),
    });
    escribirMesa(ficheros, MESA, DOMINIO);
    expect(modeloDeHoy(entornoSobre(ficheros))).toStrictEqual({ pantalla: 'hoy', tema: TEMA_BASE, dominios: [] });
  });

  it('varios dominios salen en el orden del índice, cada uno con su estado', () => {
    const { ficheros } = ficherosEnMemoria();
    ['zeta', 'alfa', 'mu'].forEach((dominio) => {
      guardarDominio(ficheros, dominio);
    });
    const entorno = entornoSobre(ficheros);
    entorno.persona.estadoDe('alfa').avance.cambiarFase(AHORA, 'novato');
    const { dominios } = modeloDeHoy(entorno);
    expect(dominios.map(({ dominio, estado }) => [dominio, estado])).toStrictEqual([
      ['zeta', 'diagnostico_pendiente'],
      ['alfa', 'en_curso'],
      ['mu', 'diagnostico_pendiente'],
    ]);
  });
});

describe('modeloDeHoy: el diagnóstico pendiente (@DIAG-1.1)', () => {
  it('un dominio que la persona aún no ha abierto sale con el diagnóstico pendiente y nada más de él', () => {
    const entorno = entornoEnFase('diagnostico');
    expect(modeloDeHoy(entorno).dominios).toStrictEqual([
      { dominio: DOMINIO, estado: 'diagnostico_pendiente', rango: SIN_FASE },
    ]);
  });

  it('con el diagnóstico pendiente solo se lee el contenido una vez, para saberlo: no se consulta nada más', () => {
    const { ficheros } = ficherosEnMemoria();
    guardarDominio(ficheros, DOMINIO);
    const { ficheros: contando, lecturas } = ficherosContandoLecturas(ficheros);
    modeloDeHoy(entornoSobre(contando));
    expect(lecturas()).toBe(1);
  });

  it('mirar Hoy no cambia nada del progreso', () => {
    const entorno = entornoEnFase('novato');
    const antes = entorno.persona.cambios;
    modeloDeHoy(entorno);
    expect(entorno.persona.cambios).toBe(antes);
  });
});

describe('modeloDeHoy: un dominio en curso (@MAST-1.1)', () => {
  it('da la fase y los objetivos en el orden del contenido: el primero abierto y los demás cerrados', () => {
    expect(modeloDeHoy(entornoEnFase('novato')).dominios).toStrictEqual([
      {
        dominio: DOMINIO,
        estado: 'en_curso',
        fase: 'novato',
        rango: { nombre: 'Novato', color: 'fase-novato' },
        alTocar: { pantalla: 'progreso', dominio: DOMINIO },
        objetivos: [
          { objetivo: 'O3', estado: 'abierto' },
          { objetivo: 'O1', estado: 'cerrado' },
          { objetivo: 'O2', estado: 'cerrado' },
        ],
        repasosPendientes: false,
        examenFinal: 'al_dominar_todos',
      },
    ]);
  });

  it('un objetivo dominado abre el siguiente, y la fase es la de la persona', () => {
    const entorno = entornoEnFase('intermedio');
    entorno.persona
      .estadoDe(DOMINIO)
      .avance.cambiarDominado({ fecha: AHORA, objetivo: 'O3', dominado: true, acierto: 1 });
    expect(modeloDeHoy(entorno).dominios).toStrictEqual([
      {
        dominio: DOMINIO,
        estado: 'en_curso',
        fase: 'intermedio',
        rango: { nombre: 'Intermedio', color: 'fase-intermedio' },
        alTocar: { pantalla: 'progreso', dominio: DOMINIO },
        objetivos: [
          { objetivo: 'O3', estado: 'dominado' },
          { objetivo: 'O1', estado: 'abierto' },
          { objetivo: 'O2', estado: 'cerrado' },
        ],
        // La prueba de retención de O3 es dentro de una semana: todavía no toca.
        repasosPendientes: false,
        examenFinal: 'al_dominar_todos',
      },
    ]);
  });
});

// Una fecha de repaso de «ahora o anterior» está pendiente, también la de este mismo instante (@MAST-8.6, @PLAN-1.1).
const SEGUN_LA_FECHA = [
  ['un milisegundo antes de ahora', -1, true],
  ['justo ahora', 0, true],
  ['un milisegundo después de ahora', 1, false],
] as const;

describe('modeloDeHoy: los repasos pendientes (@MAST-7.1, @PLAN-1.1)', () => {
  it.each(SEGUN_LA_FECHA)('un repaso de un ítem con fecha %s: pendiente %s', (_cuando, desfase, pendiente) => {
    const entorno = entornoEnFase('novato');
    entorno.persona.estadoDe(DOMINIO).repasos.programar('H1', { fecha: new Date(AHORA.getTime() + desfase) });
    expect(modeloDeHoy(entorno).dominios).toMatchObject([{ estado: 'en_curso', repasosPendientes: pendiente }]);
  });

  it.each(SEGUN_LA_FECHA)('una prueba de retención con fecha %s: pendiente %s', (_cuando, desfase, pendiente) => {
    const entorno = entornoEnFase('novato');
    // La prueba es a la semana de dominar el objetivo: dominado hace una semana más el desfase, toca en `desfase`.
    const dominadoEl = new Date(AHORA.getTime() - UNA_SEMANA + desfase);
    entorno.persona
      .estadoDe(DOMINIO)
      .avance.cambiarDominado({ fecha: dominadoEl, objetivo: 'O3', dominado: true, acierto: 1 });
    expect(modeloDeHoy(entorno).dominios).toMatchObject([{ estado: 'en_curso', repasosPendientes: pendiente }]);
  });

  it('basta un repaso pendiente entre varios que no lo están', () => {
    const entorno = entornoEnFase('novato');
    const { repasos } = entorno.persona.estadoDe(DOMINIO);
    repasos.programar('H1', { fecha: new Date(AHORA.getTime() + UNA_SEMANA) });
    expect(modeloDeHoy(entorno).dominios).toMatchObject([{ repasosPendientes: false }]);
    entorno.persona.estadoDe(DOMINIO).avance.cambiarDominado({
      fecha: new Date(AHORA.getTime() - 2 * UNA_SEMANA),
      objetivo: 'O3',
      dominado: true,
      acierto: 1,
    });
    expect(modeloDeHoy(entorno).dominios).toMatchObject([{ repasosPendientes: true }]);
  });
});

describe('modeloDeHoy: un dominio que no se puede abrir', () => {
  it('un dominio del índice sin contenido aprobado no sale en Hoy', () => {
    const { ficheros } = ficherosEnMemoria();
    apuntarDominio(ficheros, 'sin-contenido');
    expect(modeloDeHoy(entornoSobre(ficheros)).dominios).toStrictEqual([]);
  });

  it('si el contenido no cumple el formato, sale con el motivo y no tumba a los demás', () => {
    const { ficheros } = ficherosEnMemoria();
    guardarDominio(ficheros, 'roto');
    guardarDominio(ficheros, DOMINIO);
    ficheros.escribir('contenido/roto.json', new TextEncoder().encode('{"dominio": "roto"}'));
    const { dominios } = modeloDeHoy(entornoSobre(ficheros));
    expect(dominios[0]).toStrictEqual({
      dominio: 'roto',
      estado: 'no_se_puede_abrir',
      motivo: expect.stringContaining('El contenido de «roto» no cumple el formato') as string,
      rango: SIN_FASE,
    });
    expect(dominios[1]).toStrictEqual({ dominio: DOMINIO, estado: 'diagnostico_pendiente', rango: SIN_FASE });
  });

  it('si el contenido no es JSON, sale como un contenido que no cumple el formato', () => {
    const { ficheros } = ficherosEnMemoria();
    guardarDominio(ficheros, DOMINIO);
    ficheros.escribir(RUTA_DEL_CONTENIDO, new TextEncoder().encode('esto no es JSON'));
    expect(modeloDeHoy(entornoSobre(ficheros)).dominios).toMatchObject([
      { dominio: DOMINIO, estado: 'no_se_puede_abrir' },
    ]);
  });

  it('un nombre del índice que no vale como dominio sale con el motivo de `dominioValido`', () => {
    const { ficheros } = ficherosEnMemoria();
    ficheros.escribir('dominios.json', new TextEncoder().encode('["../fuera"]'));
    expect(modeloDeHoy(entornoSobre(ficheros)).dominios).toMatchObject([
      {
        dominio: '../fuera',
        estado: 'no_se_puede_abrir',
        motivo: expect.stringContaining('solo puede llevar') as string,
      },
    ]);
  });

  it.each([
    ['el progreso', 1],
    ['los repasos', 2],
  ])('si el contenido desaparece al consultar %s, sale como no se puede abrir', (_consulta, lecturasQueVen) => {
    const { ficheros } = ficherosEnMemoria();
    guardarDominio(ficheros, DOMINIO);
    const { ficheros: contando } = ficherosContandoLecturas(ficheros, lecturasQueVen);
    const entorno = entornoSobre(contando);
    entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
    expect(modeloDeHoy(entorno).dominios).toMatchObject([{ dominio: DOMINIO, estado: 'no_se_puede_abrir' }]);
  });
});
