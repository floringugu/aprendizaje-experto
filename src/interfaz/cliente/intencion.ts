// El paso 5 del bucle semanal con JavaScript (`form[data-intencion]`, sin él la página solo se queda en el servidor, que
// exige la intención igualmente). Une el DOM con `intencionLista`, que se prueba sin DOM; por eso Stryker no lo muta.
// Lo importa `principal.ts` antes de registrar su `submit`: así el de aquí corre primero y, si cancela el envío, `principal.ts`
// no lo cuenta como enviado (el único envío que le queda al formulario no se gasta).
//
// - «Terminar la revisión» (el botón con `form` igual al `id` del formulario) lleva `aria-disabled="true"` mientras
//   `intencionLista` diga que no: al cargar y en cada `input` y `change` de un campo del formulario (los campos van
//   fuera de él, asociados con `form=`).
// - Un envío sin la intención lista se cancela y el foco va al primer campo de texto sin escribir.
import { intencionLista } from './bucle.ts';

/** Lo escrito en un campo del formulario; un campo que falta, o que no es de texto, cuenta como vacío. */
function textoDe(campos: FormData, nombre: string): string {
  const valor = campos.get(nombre);
  return typeof valor === 'string' ? valor : '';
}

/** Si la intención del formulario está lista: el modo elegido y los dos campos, con los controles asociados por `form=`. */
function estaLista(formulario: HTMLFormElement): boolean {
  const campos = new FormData(formulario);
  const modo = campos.get('intencion');
  return intencionLista(typeof modo === 'string' ? modo : null, textoDe(campos, 'si'), textoDe(campos, 'entonces'));
}

/** El primer campo de texto de la intención que sigue en blanco: lo que falta por escribir. */
function primerCampoSinEscribir(formulario: HTMLFormElement): HTMLInputElement | undefined {
  return [...formulario.elements].find(
    (control): control is HTMLInputElement =>
      control instanceof HTMLInputElement && control.type === 'text' && control.value.trim() === '',
  );
}

const formulario = document.querySelector<HTMLFormElement>('form[data-intencion]');
if (formulario) {
  const boton = document.querySelector(`button[form="${formulario.id}"]`);
  const reflejar = (): void => {
    boton?.setAttribute('aria-disabled', String(!estaLista(formulario)));
  };
  reflejar();
  for (const tipo of ['input', 'change']) {
    document.addEventListener(tipo, (evento) => {
      if (evento.target instanceof HTMLInputElement && evento.target.form === formulario) reflejar();
    });
  }
  document.addEventListener(
    'submit',
    (evento) => {
      if (evento.target !== formulario || estaLista(formulario)) return;
      evento.preventDefault();
      evento.stopImmediatePropagation();
      primerCampoSinEscribir(formulario)?.focus();
    },
    true,
  );
}
