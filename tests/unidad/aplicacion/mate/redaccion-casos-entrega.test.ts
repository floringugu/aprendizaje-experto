import { describe, expect, it } from 'vitest';
import { guardarDocumento, textosDelMaterial } from '../../../../src/aplicacion/mate/material-guardado.ts';
import { pedirMasReservados, redactarBorrador } from '../../../../src/aplicacion/mate/material.ts';
import {
  BYTES_DEL_PDF,
  DOMINIO,
  entregaCon,
  itemReservado,
  RUTA_DEL_APROBADO,
  RUTA_DEL_BORRADOR,
  URL_TEMA3,
} from './redaccion-fabricas.ts';
import { categoria, escribirMesa, ids, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { entorno, FRASE_DE_LA_PAGINA, jsonDe, PETICION, RUTA_DEL_INDICE } from './redaccion-casos-entorno.ts';

describe('la entrega de la IA se incorpora y se escribe', () => {
  it('@MATE-2.1 solo se escribe el borrador: el aprobado no cambia, y se aceptan las piezas apartadas', async () => {
    const entrega = entregaCon({ items: [item('I3'), { ...item('I4'), feedback: '' }] });
    const { contenidos, externos, escrituras } = entorno(entrega);
    const aprobadoAntes = contenidos.get(RUTA_DEL_APROBADO);

    const resultado = await redactarBorrador(externos, PETICION);

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [{ falta: 'feedback' }] } });
    expect(escrituras).toStrictEqual([RUTA_DEL_BORRADOR, RUTA_DEL_INDICE]);
    expect(contenidos.get(RUTA_DEL_APROBADO)).toStrictEqual(aprobadoAntes);
    // El borrador: lo que ya había (I2) y la pieza que entró (I3); la de feedback vacío, apartada, no está.
    expect(jsonDe(contenidos.get(RUTA_DEL_BORRADOR))).toStrictEqual({
      dominio: DOMINIO,
      objetivos: [],
      categorias: [],
      items: [item('I2'), item('I3')],
      tareas: [],
    });
  });

  it('@MATE-2.11 con pedirMasReservados: solo entran los ítems reservados del objetivo, y los demás se apartan', async () => {
    const entrega = entregaCon({
      items: [itemReservado('I3'), item('I4'), itemReservado('I5', 'O2')],
      categorias: [categoria('C9')],
    });
    const { contenidos, externos } = entorno(entrega);

    const resultado = await pedirMasReservados(externos, { ...PETICION, objetivo: 'O1' });

    expect(resultado).toStrictEqual({
      ok: true,
      valor: { apartadas: [{ falta: 'reservado' }, { falta: 'objetivo' }] },
    });
    const borrador = jsonDe(contenidos.get(RUTA_DEL_BORRADOR)) as { items: { id: string }[]; categorias: unknown[] };
    expect(ids(borrador.items)).toStrictEqual(['I2', 'I3']);
    expect(borrador.categorias).toStrictEqual([]);
  });

  it('@MATE-2.2 la entrega se incorpora en la mesa leída después de la IA, no en la de antes', async () => {
    // Mientras la IA tarda, la persona aprueba a mano I2: sale del borrador y entra en el aprobado.
    const aprobadaAMano = () => mesaDe({}, { objetivos: [objetivo('O1')], items: [item('I1'), item('I2')] });
    const { contenidos, externos, escrituras } = entorno(entregaCon({ items: [item('I2')] }), ({ ficheros }) => {
      escribirMesa(ficheros, aprobadaAMano());
    });

    const resultado = await redactarBorrador(externos, PETICION);

    expect(resultado.ok).toBe(true);
    // Con la mesa de antes, I2 volvería al borrador junto al nuevo; con la de después, solo está el nuevo (I3).
    const borrador = jsonDe(contenidos.get(RUTA_DEL_BORRADOR)) as { items: { id: string }[] };
    expect(ids(borrador.items)).toStrictEqual(['I3']);
    expect(escrituras).toStrictEqual([RUTA_DEL_BORRADOR, RUTA_DEL_INDICE]);
    expect(jsonDe(contenidos.get(RUTA_DEL_APROBADO))).toStrictEqual({ ...aprobadaAMano().aprobado, dominio: DOMINIO });
  });

  it('si la mesa nueva no se puede leer, rechaza como leerMesa y no escribe nada (regla que la feature no cubre)', async () => {
    const repetida = () => mesaDe({ items: [item('I1')] }, { objetivos: [objetivo('O1')], items: [item('I1')] });
    const { externos, escrituras } = entorno(entregaCon({ items: [item('I3')] }), ({ ficheros }) => {
      escribirMesa(ficheros, repetida());
    });

    const resultado = await redactarBorrador(externos, PETICION);

    expect(resultado).toMatchObject({ ok: false, causa: 'id_repetido' });
    expect(escrituras).toStrictEqual([]);
  });
});

describe('la entrega de una página web se incorpora con su fuente', () => {
  it('@MATE-2.16 la pieza que cita la página entra al borrador con su fuente, página web, y la cita se encuentra en el texto', async () => {
    const fuente = { documento: URL_TEMA3, lugar: 'página web', fragmento: FRASE_DE_LA_PAGINA };
    const { base, contenidos, externos } = entorno(entregaCon({ items: [item('I3', fuente)] }));
    guardarDocumento(base.ficheros, DOMINIO, {
      url: URL_TEMA3,
      copia: BYTES_DEL_PDF,
      formato: 'html',
      paginas: [FRASE_DE_LA_PAGINA],
    });

    const resultado = await redactarBorrador(externos, { ...PETICION, documento: URL_TEMA3 });

    expect(resultado).toStrictEqual({ ok: true, valor: { apartadas: [] } });
    const borrador = jsonDe(contenidos.get(RUTA_DEL_BORRADOR)) as { items: { id: string; fuente?: unknown }[] };
    expect(borrador.items.find((pieza) => pieza.id === 'I3')?.fuente).toStrictEqual(fuente);
    // Lo que la IA cita es el texto con el que la aplicación comprueba las citas: no saldrá «Cita no encontrada».
    expect(textosDelMaterial(base.ficheros, DOMINIO).get(URL_TEMA3)?.join('\n')).toContain(fuente.fragmento);
  });
});
