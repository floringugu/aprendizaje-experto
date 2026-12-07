import { Given } from '@cucumber/cucumber';
import { mundo } from '../soporte/mundo.ts';

// Pasos «que X configurado es …»: cambian en memoria el valor de un parámetro de
// config/parametros/. La aplicación lo lee en cada uso, sin guardarlo.

const PUNTOS_DE_CONFIANZA = 100;

/** Expresión del paso y parámetro que cambia; el valor es lo que lleva el paso. */
const PARAMETROS_DE_UN_VALOR: readonly (readonly [string, string])[] = [
  ['que el umbral de dominio configurado es del {fraccion}', 'umbral_dominio'],
  ['que el umbral de paso a la fase avanzada configurado es del {fraccion}', 'umbral_paso_a_avanzado'],
  ['que el umbral de retirada de ayuda configurado es del {fraccion}', 'umbral_retirada_ayuda'],
  ['que la retención objetivo de FSRS configurada es del {fraccion}', 'retencion_objetivo_fsrs'],
  ['que cada ajuste configurado retira o devuelve {int} paso(s)', 'pasos_retirados_por_ajuste'],
  ['que la periodicidad del bucle configurada es de {int} días', 'periodicidad_bucle_dias'],
  ['que el acierto mínimo configurado para aprobar un examen final es del {fraccion}', 'acierto_examen_final'],
  ['que el número configurado de exámenes finales aprobados que hacen falta es {int}', 'examenes_finales_requeridos'],
  [
    'que la separación mínima configurada entre exámenes finales aprobados es de {int} meses',
    'separacion_minima_examenes_finales_meses',
  ],
  ['que las semanas de retención diferida configuradas son {numeros}', 'retencion_diferida_semanas'],
  ['que el corte de Bronce II configurado es del {fraccion}', 'corte_bronce_ii'],
  ['que el corte de Bronce III configurado es del {fraccion}', 'corte_bronce_iii'],
  ['que el número de prepreguntas configurado es {int}', 'numero_prepreguntas'],
  ['que la fase de intercalado configurada es {texto}', 'fase_intercalado'],
  ['que el mínimo de ítems de las pantallas de calibración configurado es {int}', 'minimo_items_calibracion_visual'],
  ['que los ítems por mitad configurados son {int}', 'experimento_items_por_mitad'],
  ['que las pasadas de estudio configuradas son {int}', 'experimento_pasadas_de_estudio'],
  ['que el plazo de la prueba configurado es de {int} días', 'experimento_plazo_prueba_dias'],
];

for (const [expresion, parametro] of PARAMETROS_DE_UN_VALOR) {
  Given(expresion, (valor: unknown) => {
    mundo().establecerParametro(parametro, valor);
  });
}

interface Cambio {
  readonly nombre: string;
  readonly valor: unknown;
}

// «que se cambia el parámetro «x» a y», o «… «x» a y y «z» a w».
Given('que se cambia el parámetro {cambio}', (cambio: Cambio) => {
  mundo().establecerParametro(cambio.nombre, cambio.valor);
});

Given('que se cambia el parámetro {cambio} y {cambio}', (primero: Cambio, segundo: Cambio) => {
  mundo().establecerParametro(primero.nombre, primero.valor);
  mundo().establecerParametro(segundo.nombre, segundo.valor);
});

// La confianza alta se guarda en puntos de la escala (80), no como fracción.
Given('que la confianza alta configurada es del {fraccion}', (fraccion: number) => {
  mundo().establecerParametro('confianza_alta_minima', Math.round(fraccion * PUNTOS_DE_CONFIANZA));
});

Given('que el algoritmo de repetición espaciada configurado es {algoritmo}', (algoritmo: string) => {
  const alternativa = algoritmo === 'fsrs' ? 'sm2' : 'fsrs';
  mundo().establecerParametro('planificador_algoritmo', { principal: algoritmo, alternativa });
});

Given('que la escala de confianza configurada va del {int} al {int} %', (minimo: number, maximo: number) => {
  mundo().establecerParametro('escala_confianza', { minimo, maximo, unidad: '%' });
});

Given('que la combinación de ejemplos resueltos y autoexplicación configurada está desactivada', () => {
  mundo().establecerParametro('combinar_ejemplos_resueltos_y_autoexplicacion', false);
});
