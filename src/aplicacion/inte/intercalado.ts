import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { problemasDeLaMezcla } from '../../dominio/inte/intercalado.ts';
import type { ProblemaDeLaMezcla } from '../../dominio/inte/intercalado.ts';
import { esReservado } from '../../dominio/mast/transferencia.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { recorridoDeRuta } from '../comun/estado.ts';

/**
 * `fase_intercalado` de config/parametros/: la única fase en la que se intercalan categorías parecidas
 * (@INTE-1.2). Se lee en cada sesión, así que un cambio de la configuración vale en la siguiente.
 */
export function faseDeIntercalado(entorno: Entorno): string {
  const valor = entorno.dependencias.leerParametros()['fase_intercalado']?.valor;
  if (typeof valor !== 'string') {
    throw new Error('El parámetro «fase_intercalado» de config/parametros/ falta o no es texto');
  }
  return valor;
}

/** Los problemas del contenido aprobado con lo que la regla necesita saber de cada uno. */
function problemasDeLaPersona(situacion: Situacion): readonly ProblemaDeLaMezcla[] {
  const { contenido, estado } = situacion;
  const intercalados = estado.respuestas.ultimoIntentoDeCadaItem('intercalado');
  const respondidos = estado.respuestas.ultimoIntentoDeCadaItem();
  return contenido.items.flatMap((item) =>
    item.tipo === 'problema' && item.categoria !== undefined
      ? [
          {
            id: item.id,
            categoria: item.categoria,
            objetivo: item.objetivo,
            reservado: esReservado(item),
            // El contenido que se lee aquí es el aprobado: el borrador no llega (@INTE-6.1).
            borrador: false,
            intentoIntercalado: intercalados.has(item.id),
            respondido: respondidos.has(item.id),
          },
        ]
      : [],
  );
}

/**
 * Los ids de los problemas de una sesión intercalada del grupo, en el orden en que se presentan, según la
 * regla de `src/dominio/inte/`. Vacío: esta sesión no se intercala (@INTE-1).
 */
export function mezclaDelGrupo(entorno: Entorno, situacion: Situacion, grupo: string): readonly string[] {
  const { contenido, estado } = situacion;
  const estados = recorridoDeRuta(situacion).estados;
  return problemasDeLaMezcla({
    fase: estado.avance.fase,
    faseIntercalado: faseDeIntercalado(entorno),
    grupo,
    categorias: contenido.categorias.map((categoria) =>
      sinIndefinidos({ id: categoria.id, grupo: categoria.grupo_parecidas }),
    ),
    objetivos: contenido.objetivos.map((objetivo) => ({
      id: objetivo.id,
      dominado: estados.get(objetivo.id) === 'dominado',
    })),
    problemas: problemasDeLaPersona(situacion),
  });
}

/** El primer grupo de parecidas, en el orden del contenido, que tiene algo que mezclar ahora. */
export function primerGrupoConMezcla(entorno: Entorno, situacion: Situacion): string | undefined {
  const grupos = new Set(situacion.contenido.categorias.flatMap((categoria) => categoria.grupo_parecidas ?? []));
  return [...grupos].find((grupo) => mezclaDelGrupo(entorno, situacion, grupo).length > 0);
}
