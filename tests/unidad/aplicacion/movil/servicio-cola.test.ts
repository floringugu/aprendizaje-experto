import { describe, expect, it } from 'vitest';
import {
  ESTADO_CON_ERROR,
  ESTADO_EN_CURSO,
  ESTADO_HECHA,
  ESTADO_PENDIENTE,
  MOTIVO_LA_IA_NO_PUDO,
  MOTIVO_SIN_DOCUMENTO,
  MOTIVO_TIPO_DESCONOCIDO,
  TIPO_CORREGIR,
  TIPO_REDACTAR,
  TIPO_REVISAR,
  UID_DEL_DUENO,
  coleccionDePeticiones,
  coleccionDeTrozos,
  huellaDelPdf,
  rutaDeUnaPeticion,
  rutaDeUnTrozoDeUnaPeticion,
} from '../../../../src/aplicacion/movil/rutas.ts';
import { crearServicioDelPc, type ServicioDelPc } from '../../../../src/aplicacion/movil/servicio.ts';
import { contextoDePrueba, nubeEnMemoria } from './contexto-de-prueba.ts';
import { DOMINIO, PARAMETROS, arrancarYLeerLaRara, entornoConAbiertas } from './servicio-ayudantes.ts';

const docCorregir = (item: string, estado: string, creada: number) => ({
  tipo: TIPO_CORREGIR,
  estado,
  creada,
  campos: { dominio: DOMINIO, item, respuesta: 'Mi respuesta', confianza: 3, respondida: '2026-12-13' },
});

const oyentesDe = (oyentes: readonly { readonly coleccion: string }[], id: string) =>
  oyentes.filter((oyente) => oyente.coleccion === coleccionDeTrozos(UID_DEL_DUENO, id));

async function camposRedactar() {
  const pdf = new TextEncoder().encode('contenido del pdf de prueba');
  return {
    pdf,
    campos: {
      dominio: DOMINIO,
      documento: 'apuntes.pdf',
      desde: 1,
      hasta: 1,
      trozos: 2,
      huella: await huellaDelPdf(pdf),
    },
  };
}

describe('crearServicioDelPc cola y casos límite', () => {
  it('escribe los textos exactos para tipo desconocido y error inesperado del hacedor', async () => {
    const { contexto } = contextoDePrueba({ parametros: () => PARAMETROS });
    const dependenciasRotas = {
      ...contexto.dependencias,
      ficheros: {
        ...contexto.dependencias.ficheros,
        leer: (ruta: string) => {
          if (ruta.includes('borrador')) throw new Error('disco roto');
          return contexto.dependencias.ficheros.leer(ruta);
        },
      },
    };
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rara')]: {
        tipo: 'inventado',
        estado: ESTADO_PENDIENTE,
        creada: 100,
        campos: {},
      },
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rota')]: {
        tipo: TIPO_REVISAR,
        estado: ESTADO_PENDIENTE,
        creada: 200,
        campos: { dominio: DOMINIO, item: 'I1', decision: 'aprobar' },
      },
    });

    const servicio = crearServicioDelPc(dependenciasRotas, reactiva.nube);
    await servicio.arrancar();

    const rara = reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rara'));
    expect(rara?.['estado']).toBe(ESTADO_CON_ERROR);
    expect(rara?.['resultado']).toEqual({
      motivo: MOTIVO_TIPO_DESCONOCIDO,
      texto: 'El servicio no conoce el tipo de petición «inventado».',
    });

    const rota = reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rota'));
    expect(rota?.['estado']).toBe(ESTADO_CON_ERROR);
    expect(rota?.['resultado']).toEqual({
      motivo: MOTIVO_LA_IA_NO_PUDO,
      texto: 'No se ha podido completar la petición. Vuelve a intentarlo más tarde.',
    });
    await servicio.apagar();
  });

  it('si reclamar devuelve false para un tipo desconocido la deja pendiente sin escribir error', async () => {
    const { contexto } = contextoDePrueba({ parametros: () => PARAMETROS });
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-rara')]: {
        tipo: 'inventado',
        estado: ESTADO_PENDIENTE,
        creada: 100,
        campos: {},
      },
    });
    reactiva.denegarReclamos();

    const doc = await arrancarYLeerLaRara(contexto.dependencias, reactiva);

    expect(doc?.['estado']).toBe(ESTADO_PENDIENTE);
    expect(doc?.['resultado']).toBeUndefined();
  });

  it('ignora documentos mal formados en la cola y atiende una petición válida en la misma colección', async () => {
    const { orden, contexto } = entornoConAbiertas(['A1']);
    const coleccion = coleccionDePeticiones(UID_DEL_DUENO);
    const reactiva = nubeEnMemoria({
      [`${coleccion}/mal-tipo`]: { tipo: 123, estado: ESTADO_PENDIENTE, creada: 10, campos: {} },
      [`${coleccion}/mal-estado`]: { tipo: TIPO_CORREGIR, estado: 456, creada: 20, campos: {} },
      [`${coleccion}/mal-creada`]: { tipo: TIPO_CORREGIR, estado: ESTADO_PENDIENTE, creada: 'ayer', campos: {} },
      [`${coleccion}/mal-campos-txt`]: { tipo: TIPO_CORREGIR, estado: ESTADO_PENDIENTE, creada: 30, campos: 'no' },
      [`${coleccion}/mal-campos-null`]: { tipo: TIPO_CORREGIR, estado: ESTADO_PENDIENTE, creada: 40, campos: null },
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-valida')]: docCorregir('A1', ESTADO_PENDIENTE, 50),
    });

    const servicio = crearServicioDelPc(contexto.dependencias, reactiva.nube);
    await servicio.arrancar();

    expect(orden).toEqual(['Pregunta A1']);
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-valida'))?.['estado']).toBe(ESTADO_HECHA);
    expect(reactiva.documentos.get(`${coleccion}/mal-tipo`)?.['estado']).toBe(ESTADO_PENDIENTE);
    expect(reactiva.documentos.get(`${coleccion}/mal-campos-null`)?.['estado']).toBe(ESTADO_PENDIENTE);
    await servicio.apagar();
  });

  it('no atiende una petición en_curso llegada en un segundo aviso mientras sí atiende una nueva pendiente', async () => {
    const { orden, contexto } = entornoConAbiertas(['A1', 'A2']);
    const reactiva = nubeEnMemoria();
    const servicio = crearServicioDelPc(contexto.dependencias, reactiva.nube);
    await servicio.arrancar();

    reactiva.poner(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-curso-tardia'), docCorregir('A1', ESTADO_EN_CURSO, 100));
    reactiva.poner(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-nueva'), docCorregir('A2', ESTADO_PENDIENTE, 200));
    await servicio.esperarAReposo();

    expect(orden).toEqual(['Pregunta A2']);
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-curso-tardia'))?.['estado']).toBe(
      ESTADO_EN_CURSO,
    );
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-nueva'))?.['estado']).toBe(ESTADO_HECHA);
    await servicio.apagar();
  });

  it('arrancar dos veces no duplica oyentes ni trabajo y apagar antes de arrancar resuelve', async () => {
    const { orden, contexto } = entornoConAbiertas(['A1']);
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p1')]: docCorregir('A1', ESTADO_PENDIENTE, 100),
    });
    const servicio = crearServicioDelPc(contexto.dependencias, reactiva.nube);

    await expect(servicio.apagar()).resolves.toBeUndefined();
    await servicio.arrancar();
    await servicio.arrancar();

    expect(reactiva.oyentes).toHaveLength(1);
    expect(orden).toEqual(['Pregunta A1']);
    await servicio.apagar();
  });

  it('vigila trozos sin duplicar oyentes y cancela al completarse, desaparecer o apagar', async () => {
    const { contexto } = contextoDePrueba({ parametros: () => PARAMETROS });
    const { pdf, campos } = await camposRedactar();
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-r1')]: {
        tipo: TIPO_REDACTAR,
        estado: ESTADO_PENDIENTE,
        creada: 100,
        campos,
      },
      [rutaDeUnTrozoDeUnaPeticion(UID_DEL_DUENO, 'p-r1', 0)]: { bytes: pdf.slice(0, 10) },
    });

    const servicio = crearServicioDelPc(contexto.dependencias, reactiva.nube);
    await servicio.arrancar();
    expect(oyentesDe(reactiva.oyentes, 'p-r1')).toHaveLength(1);

    reactiva.poner(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-r2'), {
      tipo: TIPO_REDACTAR,
      estado: ESTADO_PENDIENTE,
      creada: 200,
      campos,
    });
    await servicio.esperarAReposo();
    expect(oyentesDe(reactiva.oyentes, 'p-r1')).toHaveLength(1);
    expect(oyentesDe(reactiva.oyentes, 'p-r2')).toHaveLength(1);

    reactiva.poner(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-r1'), {
      tipo: TIPO_REDACTAR,
      estado: ESTADO_HECHA,
      creada: 100,
      campos,
      resultado: {},
    });
    await servicio.esperarAReposo();
    expect(oyentesDe(reactiva.oyentes, 'p-r1')).toHaveLength(0);

    await reactiva.nube.escribir([{ ruta: rutaDeUnaPeticion(UID_DEL_DUENO, 'p-r2') }]);
    await servicio.esperarAReposo();
    expect(oyentesDe(reactiva.oyentes, 'p-r2')).toHaveLength(0);

    reactiva.poner(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-r3'), {
      tipo: TIPO_REDACTAR,
      estado: ESTADO_PENDIENTE,
      creada: 300,
      campos,
    });
    await servicio.esperarAReposo();
    expect(oyentesDe(reactiva.oyentes, 'p-r3')).toHaveLength(1);

    await servicio.apagar();
    expect(reactiva.oyentes).toHaveLength(0);
  });

  it('si apagar se llama desde la IA mientras corrige la primera petición, la segunda queda pendiente', async () => {
    const caja: { servicio?: ServicioDelPc; apagado?: Promise<void> | undefined; orden?: string[] } = {};
    const { orden, contexto } = entornoConAbiertas(['A1', 'A2'], () => {
      if (caja.orden?.length === 1) caja.apagado = caja.servicio?.apagar();
    });
    caja.orden = orden;
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p1')]: docCorregir('A1', ESTADO_PENDIENTE, 100),
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p2')]: docCorregir('A2', ESTADO_PENDIENTE, 200),
    });

    caja.servicio = crearServicioDelPc(contexto.dependencias, reactiva.nube);
    await caja.servicio.arrancar();
    await caja.apagado;

    expect(orden).toEqual(['Pregunta A1']);
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p1'))?.['estado']).toBe(ESTADO_HECHA);
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p2'))?.['estado']).toBe(ESTADO_PENDIENTE);
  });

  it('rehace una petición de redactar en_curso aunque ya no queden sus trozos (el servicio los borró antes de caerse)', async () => {
    const { contexto } = contextoDePrueba({ parametros: () => PARAMETROS });
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-redactar')]: {
        tipo: TIPO_REDACTAR,
        estado: ESTADO_EN_CURSO,
        creada: 100,
        campos: { dominio: DOMINIO, documento: 'apuntes.pdf', desde: 1, hasta: 1, trozos: 2, huella: 'x' },
      },
    });

    const servicio = crearServicioDelPc(contexto.dependencias, reactiva.nube);
    await servicio.arrancar();
    await servicio.esperarAReposo();

    const doc = reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-redactar'));
    expect(doc?.['estado']).toBe(ESTADO_CON_ERROR);
    expect((doc?.['resultado'] as Record<string, unknown>)['motivo']).toBe(MOTIVO_SIN_DOCUMENTO);
    await servicio.apagar();
  });

  it('un fallo de la nube al escribir el resultado no rechaza la cadena ni tumba el servicio: va a alError', async () => {
    const { contexto } = entornoConAbiertas(['A1']);
    const reactiva = nubeEnMemoria({
      [rutaDeUnaPeticion(UID_DEL_DUENO, 'p-sin-red')]: docCorregir('A1', ESTADO_PENDIENTE, 100),
    });
    // Publicar el material (en `usuarios/<uid>/material`) funciona; guardar el resultado de la petición, no.
    const nubeRota = {
      ...reactiva.nube,
      escribir: (lote: Parameters<typeof reactiva.nube.escribir>[0]) =>
        lote.some(({ ruta }) => ruta.includes('/peticiones/'))
          ? Promise.reject(new Error('sin red'))
          : reactiva.nube.escribir(lote),
    };
    const errores: unknown[] = [];

    const servicio = crearServicioDelPc(contexto.dependencias, nubeRota, (error) => errores.push(error));
    await servicio.arrancar();
    await servicio.esperarAReposo();

    expect(errores.length).toBeGreaterThan(0);
    expect((errores[0] as Error).message).toBe('sin red');
    // Reclamada pero sin resultado: el siguiente arranque la rehace (MOVI-2.5).
    expect(reactiva.documentos.get(rutaDeUnaPeticion(UID_DEL_DUENO, 'p-sin-red'))?.['estado']).toBe(ESTADO_EN_CURSO);
    await servicio.apagar();
  });

  it('si falla la primera publicación del material, arrancar rechaza y el servicio queda parado', async () => {
    const { contexto } = entornoConAbiertas(['A1']);
    const reactiva = nubeEnMemoria();
    const nubeRota = { ...reactiva.nube, escribir: () => Promise.reject(new Error('sin red')) };

    const errores: unknown[] = [];
    const servicio = crearServicioDelPc(contexto.dependencias, nubeRota, (error) => errores.push(error));

    await expect(servicio.arrancar()).rejects.toThrow('sin red');
    // Parado: `alCambiarElMaterial` no publica ni informa de nada.
    await servicio.alCambiarElMaterial();
    expect(errores).toEqual([]);
    expect(reactiva.oyentes).toHaveLength(0);
  });
});
