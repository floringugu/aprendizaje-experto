// Fixtures y petición para los tests de las pantallas de las tareas de práctica (`tare-tarea*.ts`, `tare-tareas.ts`). No es un
// fichero de tests: vitest solo recoge los *.test.ts.
import { expect, it, vi } from 'vitest';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import type {
  CorreccionDeTarea,
  CriterioDeTareaCorregido,
  TareaListada,
  TareaPresentada,
} from '../../../../src/aplicacion/tare/tareas.ts';
import type { Pagina, PantallaWeb, PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { conCasos, conFormulario, peticionEmparejada } from './peticion-de-prueba.ts';

export const DOMINIO = 'Micro 1';
export const TAREA_ID = 'T2';

/** Una tarea con un criterio de dos niveles. */
export const TAREA: TareaPresentada = {
  tarea: TAREA_ID,
  enunciado: 'Escribe una recomendación breve.',
  rubrica: [
    {
      criterio: 'Planteamiento',
      niveles: [
        { nivel: 0, descriptor: 'no identifica' },
        { nivel: 1, descriptor: 'lo identifica' },
      ],
    },
  ],
  pideAutoevaluacion: false,
};

/** El contenido del dominio: T1 y T2 practicadas, T3 por practicar. */
export const LISTA: readonly TareaListada[] = [
  { tarea: 'T1', practicada: true },
  { tarea: TAREA_ID, practicada: true },
  { tarea: 'T3', practicada: false },
];

/** Un criterio corregido. */
export const CRITERIO: CriterioDeTareaCorregido = {
  criterio: 'Planteamiento',
  nivel: 1,
  notaDudosa: false,
  descriptorNivel: 'lo identifica',
  descriptorNivelMaximo: 'lo identifica',
  justificacion: 'Lo identifica.',
  notas: [1, 1, 1],
};

/** Una corrección con un criterio. */
export const CORRECCION: CorreccionDeTarea = {
  tarea: TAREA_ID,
  criterios: [CRITERIO],
  respuestaDeReferencia: 'Una referencia.',
  avisos: [],
};

/** Lo que guarda la aplicación cuando la IA no pudo corregir: una corrección sin criterios. */
export const SIN_CRITERIOS: CorreccionDeTarea = { ...CORRECCION, criterios: [] };

/** Una petición emparejada con los campos de la consulta o del formulario y algunos casos de uso cambiados. */
export function peticionDeTarea(
  campos: Readonly<Record<string, string>>,
  casos: Partial<Aplicacion> = {},
): PeticionDePantalla {
  return conCasos(conFormulario(peticionEmparejada(), campos), casos);
}

/** La página de una pantalla que no espera a la aplicación, o falla si la rechaza. */
export async function paginaAceptada(pantalla: PantallaWeb, peticion: PeticionDePantalla): Promise<Pagina> {
  const pagina = await pantalla.pagina(peticion);
  if (!pagina.ok) {
    throw new Error(pagina.motivo);
  }
  return pagina.valor;
}

/** El motivo con el que una pantalla rechaza la petición, o falla si la acepta. */
export async function motivoDelRechazo(pantalla: PantallaWeb, peticion: PeticionDePantalla): Promise<string> {
  const pagina = await pantalla.pagina(peticion);
  if (pagina.ok) {
    throw new Error('Se esperaba un rechazo y la página se aceptó');
  }
  return pagina.motivo;
}

/** Los dos rechazos que comparten las pantallas que solo piden `dominio`: sin él, y si `consultarTareas` rechaza (TARE-1.6). */
export function pruebasDeRechazoPorDominio(pantalla: PantallaWeb): void {
  it('sin dominio rechaza sin llamar a la aplicación (TARE-1.6)', async () => {
    const consultarTareas = vi.fn(() => aceptar(LISTA));

    expect(await motivoDelRechazo(pantalla, peticionDeTarea({}, { consultarTareas }))).toBe('Falta el dominio.');
    expect(consultarTareas).not.toHaveBeenCalled();
  });

  it('si consultarTareas rechaza, rechaza con su motivo (TARE-1.6)', async () => {
    const casos = { consultarTareas: () => rechazar('Ese dominio no existe.') };

    expect(await motivoDelRechazo(pantalla, peticionDeTarea({ dominio: DOMINIO }, casos))).toBe(
      'Ese dominio no existe.',
    );
  });
}
