import { Bloque } from '../../src/componentes/bloque.tsx';
import { Pantalla } from '../../src/componentes/pantalla.tsx';
import { Cuerpo } from '../../src/componentes/texto.tsx';
import { aciertoCalculadoPorElDominio } from '../../src/logica/logica-compartida.ts';

// Una pantalla vacía: la de verdad la hace el ticket de las pantallas. El bloque enseña que la lógica de `src/` carga
// en la app.
export default function Hoy() {
  const prueba = aciertoCalculadoPorElDominio(0, 0);
  return (
    <Pantalla titulo="Hoy">
      <Bloque color="bloqueCielo">
        <Cuerpo>{prueba.ok ? 'La lógica de src/ carga en la app.' : prueba.motivo}</Cuerpo>
      </Bloque>
    </Pantalla>
  );
}
