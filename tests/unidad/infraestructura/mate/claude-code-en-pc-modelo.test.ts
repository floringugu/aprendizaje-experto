import { describe, expect, it } from 'vitest';
import { argumentosRegistrados, despuesDe, esquemaRegistrado, usarCarpetaDePrueba } from './claude-code-de-prueba.ts';

// El modelo y el esfuerzo de la redacción en el adaptador de `ClaudeCode` (ticket `pant-cierre`, decisión 9): por defecto
// `--model opus --effort low`; los ayudantes comunes están en `claude-code-de-prueba.ts`.

usarCarpetaDePrueba();

describe('redactor.redactar: modelo y esfuerzo', () => {
  it('sin pedir otros, lanza `--model opus --effort low`, cada uno una sola vez', async () => {
    await esquemaRegistrado();
    expect(['--model', '--effort'].map(despuesDe)).toEqual(['opus', 'low']);
    expect(argumentosRegistrados().filter((a) => a === '--model' || a === '--effort')).toHaveLength(2);
  });

  it('con modelo y esfuerzo añade `--model` y `--effort` con sus valores', async () => {
    await esquemaRegistrado({ modelo: 'sonnet', esfuerzo: 'high' });
    expect(['--model', '--effort'].map(despuesDe)).toEqual(['sonnet', 'high']);
  });

  it('con solo el modelo, el esfuerzo sigue siendo `low`', async () => {
    await esquemaRegistrado({ modelo: 'sonnet' });
    expect(['--model', '--effort'].map(despuesDe)).toEqual(['sonnet', 'low']);
  });

  it('con solo el esfuerzo, el modelo sigue siendo `opus`', async () => {
    await esquemaRegistrado({ esfuerzo: 'high' });
    expect(['--model', '--effort'].map(despuesDe)).toEqual(['opus', 'high']);
  });
});
