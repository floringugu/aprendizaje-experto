import { Given } from '@cucumber/cucumber';
import { mundo } from '../soporte/mundo.ts';
import { nombrarObjetivo, nombrarObjetivos } from '../soporte/nombres-objetivos.ts';

// Los dos pasos de los nombres que comparten PANT (11 y 14), BUCL-4 y CALI (6.4, 8.3 y 11.10): el nombre y el icono de un objetivo,
// en el contenido aprobado de prueba. Es lo que lee la aplicación para nombrarlo en sus pantallas (MATE-10, PANT-14).

Given(
  'que los objetivos {ids} se llaman {textos}, con los iconos {textos}',
  (ids: string[], nombres: string[], iconos: string[]) => {
    nombrarObjetivos(mundo(), { ids, nombres, iconos });
  },
);

Given('que el objetivo {objetivo} se llama {texto}', (id: string, nombre: string) => {
  nombrarObjetivo(mundo(), { id, nombre });
});
