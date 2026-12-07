import { describe, expect, it } from 'vitest';
import { crearCasosDeAutoexplicaciones } from '../../../../src/aplicacion/ayud/casos-de-autoexplicaciones.ts';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import { modeloDePractica } from '../../../../src/aplicacion/pant/pantalla-practica.ts';
import type { PasoDePractica } from '../../../../src/aplicacion/pant/pantallas.ts';
import { crearCasosDeSesiones } from '../../../../src/aplicacion/recu/casos-de-sesiones.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';

// La secuencia de pantallas de la primera sesión de un objetivo nuevo (AYUD-6.7, ticket ayud-instruccion-estudiada):
// exploración, instrucción, autoexplicación y ejemplo, en ese orden, y sin volver a la instrucción una vez estudiada.

const DOMINIO = 'ficticio';

function montaje(fase: Fase) {
  const { ficheros } = ficherosEnMemoria();
  const items = [problema('P1'), problema('P2'), problema('P3')];
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1', [ejemplo('E1')])], items }), DOMINIO);
  const dependencias = dependenciasDePrueba(ficheros, () => ({
    umbral_dominio: { valor: 0.85 },
    numero_prepreguntas: { valor: 0 },
    items_entre_intento_y_reintento: { valor: 1 },
    aciertos_para_cerrar_item_en_sesion: { valor: 1 },
  }));
  const entorno: Entorno = { dependencias, persona: new EstadoPersona() };
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, fase);
  const sesiones = crearCasosDeSesiones(entorno);
  sesiones.iniciarSesion({ dominio: DOMINIO, tipo: 'practica', objetivo: 'O1' });
  return { entorno, sesiones, autoexplicaciones: crearCasosDeAutoexplicaciones(entorno) };
}

/** El paso que enseña la pantalla ahora, como al volver a abrirla (desde Hoy o tras una acción). */
function pasoDe(entorno: Entorno): PasoDePractica {
  const modelo = modeloDePractica(entorno, DOMINIO);
  if (!modelo.ok) throw new Error(`Se esperaba el modelo y fue un rechazo: ${modelo.motivo}`);
  return modelo.valor.paso;
}

describe.each<Fase>(['intermedio', 'avanzado_experto'])(
  'la primera sesión de un objetivo nuevo en la fase %s',
  (fase) => {
    it('@AYUD-6.7 enseña la exploración, la instrucción, la autoexplicación y el ejemplo, en ese orden', () => {
      const { entorno, sesiones, autoexplicaciones } = montaje(fase);

      const exploracion = pasoDe(entorno);
      expect(exploracion).toMatchObject({ paso: 'pregunta', contexto: 'exploracion', item: { id: 'P1' } });

      sesiones.responderItem({ dominio: DOMINIO, item: 'P1', contexto: 'exploracion', respuesta: 'b' });
      sesiones.declararConfianza({ dominio: DOMINIO, item: 'P1', confianza: 50 });
      expect(pasoDe(entorno)).toMatchObject({ paso: 'instruccion', instruccion: { objetivo: 'O1' } });

      sesiones.estudiarInstruccion({ dominio: DOMINIO, objetivo: 'O1' });
      expect(pasoDe(entorno)).toMatchObject({ paso: 'autoexplicacion', instruccion: { objetivo: 'O1' } });

      autoexplicaciones.escribirAutoexplicacion({ dominio: DOMINIO, objetivo: 'O1', texto: 'Porque sí.' });
      expect(pasoDe(entorno)).toMatchObject({ paso: 'ejemplo', ejemplo: { id: 'E1' } });
    });

    it('@AYUD-6.7 al volver a entrar con la instrucción estudiada no sale otra vez', () => {
      const { entorno, sesiones } = montaje(fase);
      sesiones.responderItem({ dominio: DOMINIO, item: 'P1', contexto: 'exploracion', respuesta: 'b' });
      sesiones.declararConfianza({ dominio: DOMINIO, item: 'P1', confianza: 50 });
      sesiones.estudiarInstruccion({ dominio: DOMINIO, objetivo: 'O1' });

      // Abrir la pantalla varias veces, como al entrar desde Hoy: la autoexplicación sigue pendiente y la instrucción no vuelve.
      const pasos = [pasoDe(entorno), pasoDe(entorno)].map((paso) => paso.paso);
      expect(pasos).toStrictEqual(['autoexplicacion', 'autoexplicacion']);
    });

    it('@AYUD-6.7 sin estudiarla, la instrucción sigue siendo lo que toca al volver a entrar', () => {
      const { entorno, sesiones } = montaje(fase);
      sesiones.responderItem({ dominio: DOMINIO, item: 'P1', contexto: 'exploracion', respuesta: 'b' });
      sesiones.declararConfianza({ dominio: DOMINIO, item: 'P1', confianza: 50 });
      expect([pasoDe(entorno).paso, pasoDe(entorno).paso]).toStrictEqual(['instruccion', 'instruccion']);
    });
  },
);
