// La ruta de una maqueta: `/maquetas/<id>`, con `?modo=oscuro` para verla en oscuro (por defecto, el del sistema). La app
// real no enlaza esta ruta.
import { useLocalSearchParams } from 'expo-router';
import { MAQUETAS } from '../../src/maquetas/catalogo.tsx';
import { Cuerpo } from '../../src/componentes/texto.tsx';
import { ProveedorDeTema } from '../../src/tema/tema.tsx';

export default function Maqueta() {
  const { id, modo } = useLocalSearchParams<{ id: string; modo?: string }>();
  const maqueta = MAQUETAS.find((candidata) => candidata.id === id);
  if (maqueta === undefined) return <Cuerpo>No hay ninguna maqueta «{id}».</Cuerpo>;
  const preferencia = modo === 'oscuro' ? 'oscuro' : modo === 'claro' ? 'claro' : 'automatico';
  return (
    <ProveedorDeTema preferencia={preferencia}>
      <maqueta.Pantalla />
    </ProveedorDeTema>
  );
}
