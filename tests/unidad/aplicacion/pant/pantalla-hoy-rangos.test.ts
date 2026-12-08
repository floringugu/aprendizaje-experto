import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { Ficheros, ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import { modeloDeHoy } from '../../../../src/aplicacion/pant/pantalla-hoy.ts';
import { leerObjetoDePreferencias, escribirPreferencias } from '../../../../src/aplicacion/pant/preferencias.ts';
import { tarjetaDeRangos } from '../../../../src/aplicacion/pant/tarjeta-de-rangos.ts';
import type { ExamenEntregado } from '../../../../src/aplicacion/tare/estado-examen.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { claves } from './claves-de-un-valor.ts';

// Lo que Hoy añade con los rangos (PANT-10, PANT-12): la fase de cada dominio con su color y a dónde lleva tocarlo, y la tarjeta
// que explica los rangos la primera vez. Lo que Hoy ya hacía (fases, objetivos, repasos, examen final, aviso) lo cubren
// `pantallas.test.ts` y `pantalla-hoy-examen.test.ts`.

const DOMINIO = 'ficticio';
const MESA = mesaDe({}, { objetivos: [objetivo('O1'), objetivo('O2')], items: [item('H1')] });

/** Las cifras de TARE-3 (el nivel experto) y las semanas de retención, que lee la tarjeta. */
const PARAMETROS: ParametrosJson = {
  retencion_diferida_semanas: { valor: [1, 4] },
  acierto_examen_final: { valor: 0.85 },
  examenes_finales_requeridos: { valor: 2 },
  separacion_minima_examenes_finales_meses: { valor: 3 },
};

const PREGUNTAS_DEL_EXAMEN = 100;

/** Un examen entregado ese día con todas sus preguntas acertadas. */
const examenAprobadoDel = (dia: string): ExamenEntregado => ({
  entregadoEn: new Date(`${dia}T12:00:00Z`),
  preguntas: Array.from({ length: PREGUNTAS_DEL_EXAMEN }, (_, posicion) => ({
    id: `P${String(posicion + 1)}`,
    objetivo: 'O1',
    tipo: 'cerrada',
    enunciado: `Enunciado ${String(posicion + 1)}`,
    respuesta: 'b',
    resultado: 'acertada',
  })),
});

function ficherosConElDominio(): Ficheros {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, MESA, DOMINIO);
  apuntarDominio(ficheros, DOMINIO);
  return ficheros;
}

function entornoSobre(ficheros: Ficheros, parametros: ParametrosJson = PARAMETROS): Entorno {
  return { dependencias: dependenciasDePrueba(ficheros, () => parametros), persona: new EstadoPersona() };
}

/** Un entorno con el dominio guardado y apuntado, y la persona en esa fase, con esos exámenes entregados. */
function entornoEnFase(
  fase: 'diagnostico' | 'novato' | 'intermedio' | 'avanzado_experto',
  examenes: readonly ExamenEntregado[] = [],
): Entorno {
  const entorno = entornoSobre(ficherosConElDominio());
  const estado = entorno.persona.estadoDe(DOMINIO);
  estado.avance.cambiarFase(AHORA, fase);
  examenes.forEach((examen) => {
    estado.examen.registrar(examen);
  });
  return entorno;
}

describe('modeloDeHoy: la fase de cada dominio (@PANT-10.1)', () => {
  it.each([
    { fase: 'novato', nombre: 'Novato', color: 'fase-novato' },
    { fase: 'intermedio', nombre: 'Intermedio', color: 'fase-intermedio' },
    { fase: 'avanzado_experto', nombre: 'Avanzado', color: 'fase-avanzado' },
  ] as const)('un dominio en la fase $fase sale como «$nombre», con el color $color', ({ fase, nombre, color }) => {
    expect(modeloDeHoy(entornoEnFase(fase)).dominios).toMatchObject([{ estado: 'en_curso', rango: { nombre, color } }]);
  });

  it('con el nivel experto (dos exámenes aprobados con tres meses de separación), «Experto»', () => {
    const entorno = entornoEnFase('avanzado_experto', [
      examenAprobadoDel('2026-01-15'),
      examenAprobadoDel('2026-04-15'),
    ]);
    expect(modeloDeHoy(entorno).dominios).toMatchObject([
      { estado: 'en_curso', rango: { nombre: 'Experto', color: 'fase-experto' } },
    ]);
  });

  it('con el diagnóstico pendiente no hay nombre y el color es el gris', () => {
    const { dominios } = modeloDeHoy(entornoEnFase('diagnostico'));
    expect(dominios).toStrictEqual([
      { dominio: DOMINIO, estado: 'diagnostico_pendiente', rango: { color: 'sin-rango' } },
    ]);
  });
});

describe('modeloDeHoy: tocar un dominio abre su «Progreso» (@PANT-10.3)', () => {
  it('un dominio en curso lleva `alTocar` hacia su pantalla «Progreso»', () => {
    expect(modeloDeHoy(entornoEnFase('novato')).dominios).toMatchObject([
      { alTocar: { pantalla: 'progreso', dominio: DOMINIO } },
    ]);
  });

  it('un dominio en el diagnóstico no lleva `alTocar`: se abre el diagnóstico, no «Progreso»', () => {
    const [dominio] = modeloDeHoy(entornoEnFase('diagnostico')).dominios;
    expect(dominio).not.toHaveProperty('alTocar');
  });
});

describe('modeloDeHoy: un dominio que no se puede abrir (@PANT-10.2)', () => {
  it('con el contenido roto sale gris y sin nombre, con su motivo', () => {
    const ficheros = ficherosConElDominio();
    ficheros.escribir(`contenido/${DOMINIO}.json`, new TextEncoder().encode('{ esto no es JSON'));
    const { dominios } = modeloDeHoy(entornoSobre(ficheros));
    expect(dominios).toMatchObject([{ estado: 'no_se_puede_abrir', rango: { color: 'sin-rango' } }]);
    expect(dominios[0]).not.toHaveProperty('rango.nombre');
    expect(dominios[0]).not.toHaveProperty('alTocar');
  });

  it('si la consulta del rango del dominio rechaza, sale como `no_se_puede_abrir` con su motivo', () => {
    const ficheros = ficherosConElDominio();
    // Las tres primeras lecturas del contenido (abrir, progreso y repasos) lo ven; la del rango, la cuarta, ya no.
    const lecturasQueVen = 3;
    let lecturas = 0;
    const sinContenidoAlFinal: Ficheros = {
      leer: (ruta) => {
        lecturas += ruta === `contenido/${DOMINIO}.json` ? 1 : 0;
        return ruta === `contenido/${DOMINIO}.json` && lecturas > lecturasQueVen ? undefined : ficheros.leer(ruta);
      },
      escribir: (ruta, bytes) => {
        ficheros.escribir(ruta, bytes);
      },
    };
    const entorno = entornoSobre(sinContenidoAlFinal);
    entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
    const [dominio] = modeloDeHoy(entorno).dominios;
    expect(dominio).toMatchObject({
      estado: 'no_se_puede_abrir',
      motivo: 'El dominio «ficticio» aún no tiene nada aprobado: revisa su borrador en Material.',
      rango: { color: 'sin-rango' },
    });
    expect(dominio).not.toHaveProperty('alTocar');
  });
});

describe('modeloDeHoy: la tarjeta de los rangos (@PANT-12.1 a @PANT-12.4)', () => {
  it('@PANT-12.1 la primera vez sale justo tras el aviso: el modelo lleva `aviso` y `tarjetaDeRangos` a la vez', () => {
    const entorno = entornoSobre(ficherosConElDominio());
    expect(modeloDeHoy(entorno)).toMatchObject({ aviso: TEXTO_DEL_AVISO, tarjetaDeRangos: tarjetaDeRangos(entorno) });
  });

  it('@PANT-12.5 el texto dice las semanas de la configuración de ahora', () => {
    const entorno = entornoSobre(ficherosConElDominio(), {
      ...PARAMETROS,
      retencion_diferida_semanas: { valor: [2, 8] },
    });
    expect(modeloDeHoy(entorno).tarjetaDeRangos).toContain('en la prueba de 2 semanas');
    expect(tarjetaDeRangos(entorno)).toContain('en la prueba de 8 semanas');
  });

  it('@PANT-12.2 @PANT-12.3 se da por vista al enseñarse: la segunda vez no lleva la clave, ni la del aviso', () => {
    const ficheros = ficherosConElDominio();
    modeloDeHoy(entornoSobre(ficheros));
    const segunda = modeloDeHoy(entornoSobre(ficheros));
    expect(segunda).not.toHaveProperty('tarjetaDeRangos');
    expect(segunda).not.toHaveProperty('aviso');
  });

  it('@PANT-12.4 queda guardada en preferencias.json junto al aviso, así que otro servidor sobre los mismos ficheros no la repite', () => {
    const ficheros = ficherosConElDominio();
    modeloDeHoy(entornoSobre(ficheros));
    expect(leerObjetoDePreferencias(ficheros)).toMatchObject({ avisoVisto: true, tarjetaVista: true });
    expect(modeloDeHoy(entornoSobre(ficheros))).not.toHaveProperty('tarjetaDeRangos');
  });

  it('@PANT-12.1 con el aviso ya visto y la tarjeta sin ver, sale la tarjeta sola', () => {
    const ficheros = ficherosConElDominio();
    escribirPreferencias(ficheros, { avisoVisto: true });
    const modelo = modeloDeHoy(entornoSobre(ficheros));
    expect(modelo).not.toHaveProperty('aviso');
    expect(modelo).toHaveProperty('tarjetaDeRangos');
  });

  it('@PANT-12.1 con la tarjeta ya vista y el aviso sin ver, sale el aviso solo', () => {
    const ficheros = ficherosConElDominio();
    escribirPreferencias(ficheros, { tarjetaVista: true });
    const modelo = modeloDeHoy(entornoSobre(ficheros));
    expect(modelo).toHaveProperty('aviso', TEXTO_DEL_AVISO);
    expect(modelo).not.toHaveProperty('tarjetaDeRangos');
  });
});

describe('modeloDeHoy: lo que no enseña (@PANT-11.7)', () => {
  it('ninguna clave habla de clasificación, comparación, comunidad, racha ni puntos', () => {
    const modelo = { ...modeloDeHoy(entornoEnFase('novato')), tema: undefined };
    expect(
      claves(modelo).filter((clave) => /clasific|ranking|comparaci|comunidad|racha|punto/iu.test(clave)),
    ).toStrictEqual([]);
  });
});
