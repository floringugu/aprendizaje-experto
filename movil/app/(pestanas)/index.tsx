import { Bloque } from '../../src/componentes/bloque.tsx';
import { Pantalla } from '../../src/componentes/pantalla.tsx';
import { Cuerpo } from '../../src/componentes/texto.tsx';
import { aciertoDeLaPrueba } from '../../src/logica/prueba-de-importacion.ts';

// Una pantalla casi vacía: la de verdad la hace el ticket de las pantallas. Si la lógica de `src/` no carga en la
// app, falla aquí a la vista, en vez de dejar un import que nadie ejecuta.
export default function Hoy() {
  const prueba = aciertoDeLaPrueba(0, 0);
  if (!prueba.ok) throw new Error(prueba.motivo);
  return (
    <Pantalla titulo="Hoy">
      <Bloque color="bloqueCielo">
        <Cuerpo>La lógica de src/ carga en la app.</Cuerpo>
      </Bloque>
    </Pantalla>
  );
}
