import { describe, expect, it } from 'vitest';
import { pantalla } from '../../../../src/interfaz/pantallas/bucl-bucle.ts';
import { cuerpoDelBucleEn, pedirElBucle, peticionDelBucle } from './bucl-bucle-de-prueba.ts';

// La página del bucle semanal (BUCL, ticket `bucl-pantallas`): qué ficha sale según el paso guardado y la consulta, y
// cuándo se rechaza. Con dobles de los casos de uso: lo que importa es qué piden y qué hacen con la respuesta.

const CONSULTA = 'dominio=fisica';
const AVISO_CON_ANTERIOR =
  '<p role="status" class="bucle__aviso">Para terminar, mantén tu intención o escribe otra con su «si» y su «entonces».</p>';
const AVISO_SIN_ANTERIOR =
  '<p role="status" class="bucle__aviso">Para terminar, escribe tu intención con su «si» y su «entonces».</p>';
const TOCA_LA_REVISION = '<h2 class="ficha__texto">Toca la revisión de la semana</h2>';
const SIGUES = '<p role="status" class="bucle__aviso">Sigues donde lo dejaste: paso 4 de 5</p>';

describe('la ruta', () => {
  it('es /bucle y tiene las dos acciones', () => {
    expect(pantalla.ruta).toBe('/bucle');
    expect(Object.keys(pantalla.acciones ?? {})).toEqual(['/bucle/avanzar', '/bucle/terminar']);
  });
});

describe('cuándo rechaza', () => {
  it('sin dominio, sin llamar a ningún caso de uso', () => {
    const { peticion, llamadas } = peticionDelBucle();

    expect(pedirElBucle(peticion, '').ok).toBe(false);
    expect(pedirElBucle(peticion, 'aviso=hecha').ok).toBe(false);
    expect(llamadas.orden).toEqual([]);
  });

  it('si la apertura rechaza, sin ejecutar el bucle ni con el aviso de hecha', () => {
    const { peticion, llamadas } = peticionDelBucle({ aperturaRechazada: true });

    expect(pedirElBucle(peticion, CONSULTA).ok).toBe(false);
    expect(pedirElBucle(peticion, `${CONSULTA}&aviso=hecha`).ok).toBe(false);
    expect(llamadas.orden).toEqual(['abrirSesion', 'abrirSesion']);
  });

  it('sin bucle en curso no llama a ejecutarBucle, que empezaría uno que no toca', () => {
    const { peticion, llamadas } = peticionDelBucle({ bucleEnCurso: false });

    expect(pedirElBucle(peticion, CONSULTA).ok).toBe(false);
    expect(pedirElBucle(peticion, `${CONSULTA}&entrada=1`).ok).toBe(false);
    expect(llamadas.orden).toEqual(['abrirSesion', 'abrirSesion']);
  });
});

describe('«Revisión hecha» (aviso=hecha)', () => {
  it('no necesita bucle en curso: abre la sesión, no ejecuta el bucle y enseña la ficha con el progreso lleno', () => {
    const { peticion, llamadas } = peticionDelBucle({ bucleEnCurso: false });
    const cuerpo = cuerpoDelBucleEn(peticion, `${CONSULTA}&aviso=hecha`);

    expect(llamadas.orden).toEqual(['abrirSesion']);
    expect(cuerpo).toContain('<h2 class="ficha__texto">Ahora, la práctica de hoy</h2>');
    expect(cuerpo).toContain('La próxima revisión toca el lunes 14 de diciembre');
    expect(cuerpo).toContain('<form method="post" action="/practica/empezar">');
    expect(cuerpo.split('fichas__segmento--lleno').length - 1).toBe(5);
  });

  it('sin intención en la memoria no enseña «Tu intención»', () => {
    const { peticion } = peticionDelBucle();

    expect(cuerpoDelBucleEn(peticion, `${CONSULTA}&aviso=hecha`)).not.toContain('bucle__intencion');
  });
});

describe('la ficha de cada consulta', () => {
  it('sin nada más, la del paso guardado: abre la sesión y ejecuta el bucle, en ese orden', () => {
    const { peticion, llamadas } = peticionDelBucle({ pasoActual: 'calibracion' });
    const pagina = pedirElBucle(peticion, CONSULTA);

    expect(llamadas.orden).toEqual(['abrirSesion', 'ejecutarBucle']);
    expect(pagina.ok && pagina.valor.titulo).toBe('Revisión semanal');
    expect(pagina.ok && pagina.valor.pestana).toBeUndefined();
    expect(pagina.ok && pagina.valor.cuerpo).toContain('Paso 2 de 5 · Calibración');
  });

  it('con entrada=1 y el bucle en el primer paso, la ficha de entrada', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'resultados' });
    const cuerpo = cuerpoDelBucleEn(peticion, `${CONSULTA}&entrada=1`);

    expect(cuerpo).toContain(TOCA_LA_REVISION);
    expect(cuerpo).not.toContain('bucle__aviso');
  });

  it('con entrada=1 y otro paso guardado, ese paso con el aviso de que sigue donde lo dejó', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'repasos' });
    const cuerpo = cuerpoDelBucleEn(peticion, `${CONSULTA}&entrada=1`);

    expect(cuerpo).toContain('Paso 4 de 5 · Repasos');
    expect(cuerpo).toContain(SIGUES);
    expect(cuerpo).not.toContain(TOCA_LA_REVISION);
  });

  it('con entrada=1 y ver, manda ver: ni entrada ni aviso', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'repasos' });
    const cuerpo = cuerpoDelBucleEn(peticion, `${CONSULTA}&entrada=1&ver=resultados`);

    expect(cuerpo).toContain('Paso 1 de 5 · Resultados');
    expect(cuerpo).not.toContain('bucle__aviso');
  });

  it('sin entrada=1 y con el primer paso guardado, enseña el paso y no la entrada', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'resultados' });

    expect(cuerpoDelBucleEn(peticion, CONSULTA)).not.toContain(TOCA_LA_REVISION);
  });

  it('con ver anterior al guardado, enseña ese paso (solo mirar)', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'repasos' });
    const cuerpo = cuerpoDelBucleEn(peticion, `${CONSULTA}&ver=calibracion`);

    expect(cuerpo).toContain('Paso 2 de 5 · Calibración');
    expect(cuerpo).toContain('href="/bucle?dominio=fisica&amp;ver=ajuste_ayuda">Siguiente</a>');
  });

  it('con ver posterior al guardado, lo ignora y enseña el guardado', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'calibracion' });
    const cuerpo = cuerpoDelBucleEn(peticion, `${CONSULTA}&ver=revision_plan`);

    expect(cuerpo).toContain('Paso 2 de 5 · Calibración');
    expect(cuerpo).not.toContain('Paso 5 de 5');
  });
});

describe('el aviso de la intención (BUCL-3.1)', () => {
  const CONSULTA_DEL_AVISO = `${CONSULTA}&aviso=intencion`;

  it('con una intención anterior que confirmar, invita a mantenerla o escribir otra', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'revision_plan', intencionAnterior: 'Si llego, repaso.' });

    expect(cuerpoDelBucleEn(peticion, CONSULTA_DEL_AVISO)).toContain(AVISO_CON_ANTERIOR);
  });

  it('sin intención anterior, pide escribirla', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'revision_plan' });

    expect(cuerpoDelBucleEn(peticion, CONSULTA_DEL_AVISO)).toContain(AVISO_SIN_ANTERIOR);
  });

  it('con intención anterior que no se puede confirmar, pide escribirla', () => {
    const { peticion } = peticionDelBucle({
      pasoActual: 'revision_plan',
      intencionAnterior: 'Si llego, repaso.',
      puedeConfirmarAnterior: false,
    });

    expect(cuerpoDelBucleEn(peticion, CONSULTA_DEL_AVISO)).toContain(AVISO_SIN_ANTERIOR);
  });

  it('solo sale en el paso del plan', () => {
    const { peticion } = peticionDelBucle({ pasoActual: 'revision_plan' });

    expect(cuerpoDelBucleEn(peticion, `${CONSULTA_DEL_AVISO}&ver=repasos`)).not.toContain('bucle__aviso');
  });
});
