// El tema de la app para React: qué paleta y qué modo (claro u oscuro) se ven. Como en la web (plan §17.1), el modo por
// defecto es el automático, el del sistema, y la paleta por defecto es Base. La elección de la persona (Ajustes) la
// guardará quien haga esa pantalla; aquí solo se recibe por las propiedades.
import { createContext, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import type { NombreDePaleta } from './paletas.ts';
import { crearTema, resolverModo, type PreferenciaDeModo, type Tema } from './resolver.ts';

const ContextoDeTema = createContext<Tema>(crearTema('base', 'claro'));

interface PropiedadesDelProveedor {
  readonly paleta?: NombreDePaleta;
  readonly preferencia?: PreferenciaDeModo;
  readonly children: ReactNode;
}

export function ProveedorDeTema({ paleta = 'base', preferencia = 'automatico', children }: PropiedadesDelProveedor) {
  const sistema = useColorScheme();
  const modo = resolverModo(preferencia, sistema === 'dark' ? 'oscuro' : sistema === 'light' ? 'claro' : null);
  return <ContextoDeTema value={crearTema(paleta, modo)}>{children}</ContextoDeTema>;
}

export function useTema(): Tema {
  return useContext(ContextoDeTema);
}
