// El índice de las maquetas: cada pantalla y estado, en claro y en oscuro. Fuera de la app real: no hay enlace desde las
// pestañas.
import { Link } from 'expo-router';
import { Bloque } from '../../src/componentes/bloque.tsx';
import { Pantalla } from '../../src/componentes/pantalla.tsx';
import { Cuerpo } from '../../src/componentes/texto.tsx';
import { MAQUETAS } from '../../src/maquetas/catalogo.tsx';

export default function IndiceDeMaquetas() {
  return (
    <Pantalla titulo="Maquetas">
      <Cuerpo>{MAQUETAS.length} pantallas y estados, con datos de prueba.</Cuerpo>
      {MAQUETAS.map(({ id, titulo }) => (
        <Bloque key={id}>
          <Cuerpo>{titulo}</Cuerpo>
          <Link href={{ pathname: '/maquetas/[id]', params: { id, modo: 'claro' } }}>Claro</Link>
          <Link href={{ pathname: '/maquetas/[id]', params: { id, modo: 'oscuro' } }}>Oscuro</Link>
        </Bloque>
      ))}
    </Pantalla>
  );
}
