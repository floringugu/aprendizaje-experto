// El texto de cuerpo (DESIGN.md, «Tipografía»): 16, peso 400, de `tinta`.
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { FUENTE } from '../tema/tipografia.ts';
import { useTema } from '../tema/tema.tsx';

export function Cuerpo({ children }: { readonly children: ReactNode }) {
  const { colores } = useTema();
  return (
    <Text style={{ color: colores.tinta, fontFamily: FUENTE.normal, fontSize: 16, lineHeight: 24 }}>{children}</Text>
  );
}
