import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { cuerpoDelBucleEn, enviarAlBucle, peticionDelBucle } from './bucl-bucle-de-prueba.ts';
import { emparejarOtroMovil } from './peticion-de-prueba.ts';

// Las acciones POST del bucle semanal (BUCL, ticket `bucl-pantallas`): qué piden a los casos de uso, adónde redirigen
// y qué intención recuerda la ficha «Revisión hecha». Con dobles de los casos de uso. BUCL-3.1: no se termina sin intención.

const AVANZAR = '/bucle/avanzar';
const TERMINAR = '/bucle/terminar';
const CAMPOS = { dominio: 'fisica' };
const A_LA_REVISION = '/bucle?dominio=fisica';
const OTRA = { ...CAMPOS, intencion: 'otra', si: 'llego a casa', entonces: 'repaso' };
const MANTENER = { ...CAMPOS, intencion: 'mantener' };
const CONSULTA_DE_HECHA = 'dominio=fisica&aviso=hecha';

describe('las acciones sin dominio', () => {
  it.each([AVANZAR, TERMINAR])('%s redirige a Hoy y no llama a ningún caso de uso', async (ruta) => {
    const { peticion, llamadas } = peticionDelBucle();

    expect(await enviarAlBucle(peticion, ruta, { intencion: 'mantener' })).toBe('/');
    expect(llamadas.orden).toEqual([]);
  });
});

describe('/bucle/avanzar', () => {
  it('llama a avanzarPaso y redirige a la revisión', async () => {
    const { peticion, llamadas } = peticionDelBucle();

    expect(await enviarAlBucle(peticion, AVANZAR, CAMPOS)).toBe(A_LA_REVISION);
    expect(llamadas.orden).toEqual(['avanzarPaso']);
  });

  it('si rechaza, redirige igual y no hace nada más', async () => {
    const { peticion, llamadas } = peticionDelBucle({ avanzar: rechazar('Va en el último paso.') });

    expect(await enviarAlBucle(peticion, AVANZAR, CAMPOS)).toBe(A_LA_REVISION);
    expect(llamadas.orden).toEqual(['avanzarPaso']);
  });

  it('codifica el dominio en la redirección', async () => {
    const { peticion } = peticionDelBucle();

    expect(await enviarAlBucle(peticion, AVANZAR, { dominio: 'a b&c' })).toBe('/bucle?dominio=a%20b%26c');
  });
});

describe('/bucle/terminar: rechazo (BUCL-3.1)', () => {
  it.each([
    ['sin elegir', CAMPOS],
    ['con «otra» y un campo en blanco', { ...CAMPOS, intencion: 'otra', si: 'llego', entonces: '  ' }],
  ])('%s: pasa terminarBucle sin intención y vuelve con el aviso', async (_caso, campos) => {
    const { peticion, llamadas } = peticionDelBucle({ terminar: rechazar('Falta la intención.') });

    expect(await enviarAlBucle(peticion, TERMINAR, campos)).toBe(`${A_LA_REVISION}&aviso=intencion`);
    expect(llamadas.terminar).toEqual([{ dominio: 'fisica' }]);
  });

  it('un rechazo con una intención válida tampoco la guarda', async () => {
    const { peticion } = peticionDelBucle({ terminar: rechazar('No hay bucle en curso.') });

    expect(await enviarAlBucle(peticion, TERMINAR, OTRA)).toBe(`${A_LA_REVISION}&aviso=intencion`);
    expect(cuerpoDelBucleEn(peticion, CONSULTA_DE_HECHA)).not.toContain('bucle__intencion');
  });
});

describe('/bucle/terminar: acierto', () => {
  it('con otra intención, la pasa armada, redirige a «hecha» y la ficha la enseña', async () => {
    const { peticion, llamadas } = peticionDelBucle({ terminar: aceptar(null) });

    expect(await enviarAlBucle(peticion, TERMINAR, OTRA)).toBe(`${A_LA_REVISION}&aviso=hecha`);
    expect(llamadas.terminar).toEqual([
      { dominio: 'fisica', intencion: { accion: 'nueva', texto: 'Si llego a casa, entonces repaso.' } },
    ]);
    expect(llamadas.orden).toEqual(['terminarBucle']);
    expect(cuerpoDelBucleEn(peticion, CONSULTA_DE_HECHA)).toContain(
      '<p class="bucle__intencion">Tu intención: «Si llego a casa, entonces repaso.»</p>',
    );
  });

  it('con mantener, lee la anterior antes de terminar y es la que enseña la ficha', async () => {
    const { peticion, llamadas } = peticionDelBucle({ intencionAnterior: 'Si son las 7, estudio.' });

    expect(await enviarAlBucle(peticion, TERMINAR, MANTENER)).toBe(`${A_LA_REVISION}&aviso=hecha`);
    expect(llamadas.orden).toEqual(['ejecutarBucle', 'terminarBucle']);
    expect(llamadas.terminar).toEqual([{ dominio: 'fisica', intencion: { accion: 'confirmar_anterior' } }]);
    expect(cuerpoDelBucleEn(peticion, CONSULTA_DE_HECHA)).toContain('Tu intención: «Si son las 7, estudio.»');
  });

  it('con otra intención no lee el bucle: terminar y nada más', async () => {
    const { peticion, llamadas } = peticionDelBucle();

    await enviarAlBucle(peticion, TERMINAR, OTRA);

    expect(llamadas.orden).toEqual(['terminarBucle']);
  });

  it('la intención de un bucle anterior se sustituye por la del nuevo, y sin ninguna se borra', async () => {
    const { peticion } = peticionDelBucle();
    await enviarAlBucle(peticion, TERMINAR, OTRA);
    await enviarAlBucle(peticion, TERMINAR, { ...OTRA, si: 'amanece', entonces: 'leo' });
    expect(cuerpoDelBucleEn(peticion, CONSULTA_DE_HECHA)).toContain('«Si amanece, entonces leo.»');

    // Mantener sin intención anterior: no hay qué recordar, y lo viejo no se enseña como si fuera de este bucle.
    await enviarAlBucle(peticion, TERMINAR, MANTENER);
    expect(cuerpoDelBucleEn(peticion, CONSULTA_DE_HECHA)).not.toContain('bucle__intencion');
  });
});

describe('la memoria de la intención es por dispositivo y dominio', () => {
  it('otro dispositivo no ve la intención', async () => {
    const { peticion } = peticionDelBucle();
    await enviarAlBucle(peticion, TERMINAR, OTRA);
    const otroMovil = { ...peticion, dispositivo: emparejarOtroMovil(peticion.aplicacion) };

    expect(cuerpoDelBucleEn(peticion, CONSULTA_DE_HECHA)).toContain('bucle__intencion');
    expect(cuerpoDelBucleEn(otroMovil, CONSULTA_DE_HECHA)).not.toContain('bucle__intencion');
  });

  it('otro dominio no ve la intención', async () => {
    const { peticion } = peticionDelBucle();
    await enviarAlBucle(peticion, TERMINAR, OTRA);

    expect(cuerpoDelBucleEn(peticion, 'dominio=quimica&aviso=hecha')).not.toContain('bucle__intencion');
  });

  it('cada dispositivo guarda la suya en el mismo dominio', async () => {
    const { peticion } = peticionDelBucle();
    const otroMovil = { ...peticion, dispositivo: emparejarOtroMovil(peticion.aplicacion) };
    await enviarAlBucle(peticion, TERMINAR, OTRA);
    await enviarAlBucle(otroMovil, TERMINAR, { ...OTRA, entonces: 'duermo' });

    expect(cuerpoDelBucleEn(peticion, CONSULTA_DE_HECHA)).toContain('entonces repaso.');
    expect(cuerpoDelBucleEn(otroMovil, CONSULTA_DE_HECHA)).toContain('entonces duermo.');
  });
});
