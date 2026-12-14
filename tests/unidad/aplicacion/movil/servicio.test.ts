import { describe, expect, it } from 'vitest';
import type { ContenidoDominio } from '../../../../src/aplicacion/comun/contenido.ts';
import type { IaDeExamenes, ParametrosJson, PeticionDeCorreccion } from '../../../../src/aplicacion/comun/puertos.ts';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import {
  ESTADO_CON_ERROR,
  ESTADO_EN_CURSO,
  ESTADO_HECHA,
  ESTADO_PENDIENTE,
  MOTIVO_LA_IA_NO_PUDO,
  MOTIVO_TIPO_DESCONOCIDO,
  TIPO_CORREGIR,
  TIPO_REDACTAR,
  TIPO_REVISAR,
  UID_DEL_DUENO,
  coleccionDeTrozos,
  huellaDelMaterial,
  huellaDelPdf,
  rutaDelMaterial,
  rutaDeUnaPeticion,
  rutaDeUnTrozoDeUnaPeticion,
} from '../../../../src/aplicacion/movil/rutas.ts';
import { crearServicioDelPc } from '../../../../src/aplicacion/movil/servicio.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { codificar, objetivo, problema } from '../comun/revision-fabricas.ts';
import { RESPUESTA_DE_LA_ABIERTA } from '../recu/preguntas-abiertas-ayudantes.ts';
import { contextoDePrueba, nubeEnMemoria } from './contexto-de-prueba.ts';

const DOMINIO = 'ficticio';
const TEXTO = new TextEncoder();
const PARAMETROS: ParametrosJson = {
  correcciones_por_pregunta_abierta: { valor: 1 },
  diferencia_maxima_nota_dudosa: { valor: 1 },
};

function guardarAbiertas(memoria: ReturnType<typeof ficherosEnMemoria>, ids: readonly string[]): ContenidoDominio {
  const contenido = {
    dominio: DOMINIO,
    objetivos: [objetivo('O1')],
    categorias: [],
    items: ids.map((id) => ({ ...problema(id), enunciado: `Pregunta ${id}`, respuesta: RESPUESTA_DE_LA_ABIERTA })),
    tareas: [],
  };
  apuntarDominio(memoria.ficheros, DOMINIO);
  memoria.ficheros.escribir(`contenido/${DOMINIO}.json`, codificar(contenido));
  return JSON.parse(JSON.stringify(contenido)) as ContenidoDominio;
}

function iaDeCorreccion(registro: string[]): IaDeExamenes {
  const sinUso = (): never => {
    throw new Error('Este test no usa este método');
  };
  return {
    reconocerExamenes: sinUso,
    escribirExamen: sinUso,
    corregirRespuesta: (entrada: PeticionDeCorreccion) => {
      registro.push(entrada.pregunta);
      return Promise.resolve({ criterios: [{ criterio: 'Argumento', nivel: 2, justificacion: 'Correcto' }] });
    },
  };
}

const camposCorregir = (item: string) => ({
  dominio: DOMINIO,
  item,
  respuesta: 'Mi respuesta',
  confianza: 3,
  respondida: '2026-12-13',
});

describe('crearServicioDelPc', () => {
  it('publica el material al arrancar y atiende las peticiones pendientes de más antigua a más nueva', async () => {
    const memoria = ficherosEnMemoria();
    const contenido = guardarAbiertas(memoria, ['A1', 'A2']);
    const orden: string[] = [];
    const { contexto } = contextoDePrueba({
      ficheros: memoria,
      ia: iaDeCorreccion(orden),
      parametros: () => PARAMETROS,
    });
    const { nube, documentos } = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-nueva')]: {
        tipo: TIPO_CORREGIR,
        estado: ESTADO_PENDIENTE,
        creada: 200,
        campos: camposCorregir('A2'),
      },
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-vieja')]: {
        tipo: TIPO_CORREGIR,
        estado: ESTADO_PENDIENTE,
        creada: 100,
        campos: camposCorregir('A1'),
      },
    });

    const servicio = crearServicioDelPc(contexto.dependencias, nube);
    await servicio.arrancar();

    expect(documentos.get(rutaDelMaterial(UID_DEL_DUENO, DOMINIO))?.['huella']).toBe(huellaDelMaterial(contenido));
    expect(orden).toEqual(['Pregunta A1', 'Pregunta A2']);
    expect(documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-vieja'))?.['estado']).toBe(ESTADO_HECHA);
    expect(documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-nueva'))?.['estado']).toBe(ESTADO_HECHA);
    await servicio.apagar();
  });

  it('rehace las peticiones en_curso en el primer pase y no toca las hechas ni las que tienen error', async () => {
    const memoria = ficherosEnMemoria();
    guardarAbiertas(memoria, ['A1', 'A2', 'A3']);
    const orden: string[] = [];
    const { contexto } = contextoDePrueba({
      ficheros: memoria,
      ia: iaDeCorreccion(orden),
      parametros: () => PARAMETROS,
    });
    const { nube, documentos } = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-curso')]: {
        tipo: TIPO_CORREGIR,
        estado: ESTADO_EN_CURSO,
        creada: 100,
        campos: camposCorregir('A1'),
      },
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-hecha')]: {
        tipo: TIPO_CORREGIR,
        estado: ESTADO_HECHA,
        creada: 200,
        campos: camposCorregir('A2'),
        resultado: { correccion: {} },
      },
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-error')]: {
        tipo: TIPO_CORREGIR,
        estado: ESTADO_CON_ERROR,
        creada: 300,
        campos: camposCorregir('A3'),
        resultado: { motivo: MOTIVO_LA_IA_NO_PUDO, texto: 'Fallo' },
      },
    });

    const servicio = crearServicioDelPc(contexto.dependencias, nube);
    await servicio.arrancar();

    expect(orden).toEqual(['Pregunta A1']);
    expect(documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-curso'))?.['estado']).toBe(ESTADO_HECHA);
    await servicio.apagar();
  });

  it('marca con error tipo_desconocido las peticiones desconocidas sin llamar a la IA y salta las ya reclamadas', async () => {
    const memoria = ficherosEnMemoria();
    guardarAbiertas(memoria, ['A1']);
    const orden: string[] = [];
    const { contexto } = contextoDePrueba({
      ficheros: memoria,
      ia: iaDeCorreccion(orden),
      parametros: () => PARAMETROS,
    });
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rara')]: {
        tipo: 'inventado',
        estado: ESTADO_PENDIENTE,
        creada: 100,
        campos: {},
      },
    });

    const servicio = crearServicioDelPc(contexto.dependencias, reactiva.nube);
    await servicio.arrancar();
    const doc = reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rara'));
    expect(doc?.['estado']).toBe(ESTADO_CON_ERROR);
    expect((doc?.['resultado'] as Record<string, unknown>)['motivo']).toBe(MOTIVO_TIPO_DESCONOCIDO);

    reactiva.denegarReclamos();
    reactiva.poner(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-ocupada'), {
      tipo: TIPO_CORREGIR,
      estado: ESTADO_PENDIENTE,
      creada: 200,
      campos: camposCorregir('A1'),
    });
    await servicio.esperarAReposo();
    expect(orden).toEqual([]);
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-ocupada'))?.['estado']).toBe(ESTADO_PENDIENTE);
    await servicio.apagar();
  });

  it('deja sin reclamar una petición de redactar incompleta y la atiende cuando llegan todos sus trozos', async () => {
    const memoria = ficherosEnMemoria();
    const { contexto } = contextoDePrueba({ ficheros: memoria, parametros: () => PARAMETROS });
    const pdf = TEXTO.encode('contenido del pdf de prueba');
    const id = 'p-redactar';
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, id)]: {
        tipo: TIPO_REDACTAR,
        estado: ESTADO_PENDIENTE,
        creada: 100,
        campos: {
          dominio: DOMINIO,
          documento: 'apuntes.pdf',
          desde: 1,
          hasta: 1,
          trozos: 2,
          huella: await huellaDelPdf(pdf),
        },
      },
      [rutaDeUnTrozoDeUnaPeticion(UID_DEL_DUENO, id, 0)]: { bytes: pdf.slice(0, 10) },
    });

    const servicio = crearServicioDelPc(contexto.dependencias, reactiva.nube);
    await servicio.arrancar();
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, id))?.['estado']).toBe(ESTADO_PENDIENTE);
    expect(reactiva.oyentes.some((oyente) => oyente.coleccion === coleccionDeTrozos(UID_DEL_DUENO, id))).toBe(true);

    reactiva.poner(rutaDeUnTrozoDeUnaPeticion(UID_DEL_DUENO, id, 1), { bytes: pdf.slice(10) });
    await servicio.esperarAReposo();
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, id))?.['estado']).toBe(ESTADO_CON_ERROR);
    expect(reactiva.oyentes.some((oyente) => oyente.coleccion === coleccionDeTrozos(UID_DEL_DUENO, id))).toBe(false);
    await servicio.apagar();
  });

  it('al apagar deja de oír la cola, alCambiarElMaterial solo publica en marcha y un fallo de hacedor no tumba el servicio', async () => {
    const memoria = ficherosEnMemoria();
    const inicial = guardarAbiertas(memoria, ['A1']);
    const orden: string[] = [];
    const { contexto } = contextoDePrueba({
      ficheros: memoria,
      ia: iaDeCorreccion(orden),
      parametros: () => PARAMETROS,
    });
    const dependenciasRotas = {
      ...contexto.dependencias,
      ficheros: {
        ...contexto.dependencias.ficheros,
        leer: (ruta: string) => {
          if (ruta.includes('borrador')) {
            throw new Error('disco roto');
          }
          return contexto.dependencias.ficheros.leer(ruta);
        },
      },
    };
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rota')]: {
        tipo: TIPO_REVISAR,
        estado: ESTADO_PENDIENTE,
        creada: 100,
        campos: { dominio: DOMINIO, item: 'I1', decision: 'aprobar' },
      },
    });

    const servicio = crearServicioDelPc(dependenciasRotas, reactiva.nube);
    await servicio.alCambiarElMaterial();
    expect(reactiva.documentos.has(rutaDelMaterial(UID_DEL_DUENO, DOMINIO))).toBe(false);

    await servicio.arrancar();
    expect(reactiva.documentos.get(rutaDelMaterial(UID_DEL_DUENO, DOMINIO))?.['huella']).toBe(
      huellaDelMaterial(inicial),
    );
    const rota = reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rota'));
    expect(rota?.['estado']).toBe(ESTADO_CON_ERROR);
    expect((rota?.['resultado'] as Record<string, unknown>)['motivo']).toBe(MOTIVO_LA_IA_NO_PUDO);

    const nuevo = guardarAbiertas(memoria, ['A1', 'A2']);
    await servicio.alCambiarElMaterial();
    expect(reactiva.documentos.get(rutaDelMaterial(UID_DEL_DUENO, DOMINIO))?.['huella']).toBe(huellaDelMaterial(nuevo));

    await servicio.apagar();
    expect(reactiva.oyentes).toHaveLength(0);
    reactiva.poner(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-tarde'), {
      tipo: TIPO_CORREGIR,
      estado: ESTADO_PENDIENTE,
      creada: 200,
      campos: camposCorregir('A1'),
    });
    await servicio.esperarAReposo();
    expect(orden).toEqual([]);
  });
});
