---
fase: aceptacion
area: PANT
depende: [specs-temas]
toca: [tests/aceptacion/pasos/temas.ts, tests/aceptacion/soporte/, src/aplicacion/comun/aplicacion.ts, src/aplicacion/pant/, config/en-rojo/PANT-*, docs/areas/PANT.md, docs/tickets/pant-pasos-temas.md]
estado: abierto
---
# Los escenarios de los temas de PANT (PANT-4 a PANT-8) tienen pasos y fallan en rojo

**Qué:** escribe los pasos de las reglas PANT-4 a PANT-8 de `features/pantallas.feature`: el selector de tema, el editor de temas personales con su vista previa y su nombre, la comprobación del contraste y del daltonismo, la exportación y la importación del fichero, y borrar y renombrar temas con sus topes. Si los pasos necesitan casos de uso nuevos, añade sus firmas a `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`) con `sinImplementar` (`src/aplicacion/comun/sin-implementar.ts`) y adapta `mundo.ts`. Fija en «Cómo se prueban las pantallas» de `docs/areas/PANT.md` cómo se ven los colores desde un escenario: el modelo de «Ajustes» y el de cada pantalla llevan el tema base elegido y sus colores resueltos, en claro y en oscuro, como datos, sin HTML. La comprobación de contraste y de daltonismo de los pasos es independiente de `src/`: calcula la razón de luminancias de WCAG 2.2, las matrices de Machado, Oliveira y Fernandes (2009) y la distancia en OKLab como lo hace `tests/unidad/interfaz/maquetas.test.ts`, y busca por fuerza bruta que ningún color válido esté más cerca del elegido que el propuesto (PANT-6.3).

**Hecho cuando:** los escenarios PANT-4.1 a PANT-8.9 fallan por una comprobación y no por un paso sin definir; los de PANT-1 a PANT-3 siguen como estaban; cada uno de los 39 tiene su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde. Si un ejemplo de color de la feature (`#1d6a4f`, `#1f3a5f`, `#e8e0a0`, `#89beeb`) no produce lo que el escenario dice con ningún cálculo del resto de colores que respete las decisiones de `specs-temas`, no se cambia aquí: va a un ticket specs nuevo.

**Leer primero:** las reglas PANT-4 a PANT-8 de `features/pantallas.feature`; las «Decisiones del dueño (05-12-2026)» y las «Dudas» de `docs/tickets/specs-temas.md`; `docs/areas/PANT/DESIGN.md`, «Colores» y «Los temas base»; `tests/unidad/interfaz/maquetas.test.ts` (contraste, daltonismo y OKLab); `tests/aceptacion/pasos/pantallas.ts` y `tests/aceptacion/soporte/escenario-pantallas.ts`; `docs/areas/PANT.md`, «Cómo se prueban las pantallas» y la sección de las preferencias.

## Por qué

Es el paso de aceptación de las reglas que abre `specs-temas` (plan §6): impl no puede empezar sin escenarios que fallen de verdad.

## Cómo queda

- Los cinco números salen de `config/parametros/`: `contraste_minimo_texto` (4,5), `contraste_minimo_foco_y_bordes` (3), `distancia_minima_daltonismo` (8), `tamano_maximo_fichero_tema_bytes` (4096) y `maximo_temas_personales` (12). Los pasos «el contraste mínimo del texto configurado es 4,5:1» y los otros cuatro los fijan con los valores del fichero, y comprueban que coinciden.
- Los ficheros de tema de PANT-7 son texto: los pasos los construyen a partir de las columnas de la tabla de PANT-7.4 (un fichero que no es un tema, una regla de CSS, un fragmento de código, un valor que no es un color, sin el nombre, un nombre que no es un texto, un color del acierto o del fallo, sin el fondo, un tema base que no existe). El tope de tamaño (PANT-7.9 y 7.10) se prueba con ficheros de 4097 y de 4096 bytes, y el de temas (PANT-8.6 a 8.8) con 12 temas guardados.
