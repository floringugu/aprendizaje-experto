---
fase: aceptacion
area: PANT
depende: [specs-rangos]
toca: [tests/aceptacion/pasos/rangos-pant.ts, tests/aceptacion/pasos/pantallas.ts, tests/aceptacion/pasos/pantallas-aviso.ts, tests/aceptacion/pasos/configuracion.ts, tests/aceptacion/soporte/escenario-pantallas.ts, tests/aceptacion/soporte/pantalla-abierta.ts, tests/aceptacion/soporte/mundo.ts, tests/aceptacion/soporte/rangos-pant.ts, tests/aceptacion/soporte/rangos.ts, tests/aceptacion/pasos/rangos-mast.ts, tests/aceptacion/pasos/contenido.ts, tests/aceptacion/pasos/temas-editor.ts, src/aplicacion/comun/aplicacion.ts, src/aplicacion/pant/, config/en-rojo/PANT-*, docs/areas/PANT.md, docs/tickets/pant-pasos-rangos.md]
estado: hecho
---
# Los escenarios de Hoy, Progreso, la tarjeta y los colores de los rangos (PANT-10 a PANT-13) tienen pasos y fallan en rojo

**Qué:** escribe los pasos de las reglas PANT-10 a PANT-13 de `features/pantallas.feature:521-746`: dejar un dominio en una fase, con o sin nivel experto, y un objetivo en un estado (sin practicar, cerrado, Bronce, Plata, Oro, Diamante); abrir «Hoy» y «Progreso» y leer lo que enseñan (nombre, color, candado, barra, porcentaje, fecha, y que no hay clasificación, racha ni puntos); tocar un dominio y el «?»; la tarjeta de los rangos en una instalación nueva, tras el aviso de títulos, sin bloquear, sin repetirse y con su texto según las semanas configuradas; y pintar un tema en un modo y comprobar el contraste del texto y la distancia de color de los rangos y las fases (PANT-13.1, con `src/dominio/pant/comprobacion-de-tema.ts`). Los pasos de la instalación nueva y de ver el aviso se reutilizan de `pasos/pantallas-aviso.ts`. Si hace falta un caso de uso nuevo (qué enseña Hoy, qué enseña Progreso, si toca la tarjeta y darla por vista), añade su firma a `Aplicacion` (`src/aplicacion/comun/aplicacion.ts`) con `sinImplementar` y adapta `mundo.ts`. Los escenarios comprueban lo que dicen los casos de uso, no el HTML: el HTML es de `pant-rangos`.

**Hecho cuando:** los 18 escenarios PANT-5.2, 10.1 a 10.3, 11.1 a 11.7, 12.1 a 12.6 y 13.1 fallan por una comprobación y no por un paso sin definir; los demás de PANT siguen como estaban; cada uno de los 18 tiene su fichero en `config/en-rojo/`; y `make check-aceptacion` da verde.

**Leer primero:** `features/pantallas.feature:521-746`; `docs/tickets/pant-pasos-aviso.md` y `tests/aceptacion/pasos/pantallas-aviso.ts` (el modelo: la misma instalación nueva y el mismo aviso); `docs/tickets/mast-pasos-rangos.md`; `tests/aceptacion/soporte/escenario-pantallas.ts`; `docs/areas/PANT.md`, «Cómo se prueban las pantallas».

## Por qué

`specs-rangos` añadió 17 escenarios a PANT, un área cerrada: sus ficheros de `config/en-rojo/` son sus pendientes (plan §6). Comparte `tests/aceptacion/soporte/mundo.ts` y `src/aplicacion/comun/aplicacion.ts` con `mast-pasos-rangos` y `bucl-pasos-rangos`: conviene abrirlos de uno en uno. No depende de la maqueta: los casos de uso no la necesitan.

## Notas

Para `pant-rangos` (etapa 4):

- Las firmas nuevas están en `CasosDePantallas` (`src/aplicacion/pant/pantallas.ts`), no en `aplicacion.ts`; `aplicacion.ts` y `mundo.ts` no se tocaron. La rama `progreso` de `abrirPantalla` y `tarjetaDeRangos({dispositivo})` lanzan `Sin implementar`.
- `'progreso'` entra en `ModeloDePantalla`: `ModeloDeProgreso` lleva `dominio` y `objetivos` con `color`, `candado`, `rango` (texto), `barra?{acierto,umbral,texto}` y `proximaPrueba?` (`AAAA-MM-DD`; «Próxima prueba: » es de la interfaz). La barra lleva `acierto` y `umbral` en fracción (0,45) y `texto` «45 %».
- Hoy: `DominioDeHoy` lleva `rango?: {nombre?, color}` y, en `en_curso`, `alTocar?: {pantalla:'progreso', dominio}`; `ModeloDeHoy.tarjetaDeRangos?`. Son opcionales para no romper lo de siempre: la etapa 4 puede volverlos obligatorios. La tarjeta se da por vista al enseñarse en Hoy y sobrevive al reinicio; el orden «justo después del aviso» es de la interfaz.
- `ColoresDelTema` (claro y oscuro) tiene que llevar los nueve nombres de `ColorDeRango` (`rango-bronce|plata|oro|diamante`, `sin-rango`, `fase-novato|intermedio|avanzado|experto`) y cada uno con `-tinta`: hay que añadirlos a `NombreDeColor` en `src/dominio/pant/tipos-de-tema.ts` y a los temas de fábrica. PANT-5.2 exige además que la vista previa de un tema personal lleve los de su tema base.
- El texto de la tarjeta lo calcula `textoDeLaTarjeta` (`soporte/rangos-pant.ts`) con `retencion_diferida_semanas`: «1 semana» o «N semanas».
- Reutiliza de MAST/BUCL: `soporte/rangos.ts` (`dominarEl`, `hacerPruebaDeRetencion`, `irAlDia`, `alcanzarElNivelExperto`).

«O1 está cerrado» en PANT-11.2, 11.3 y 11.6: O1 es el primero del dominio y por MAST-2.1 nunca está cerrado. Mis pasos dejan el objetivo «cerrado» reordenando el dominio a `['O2','O1','O3']` (`dejarElObjetivoEn`), de modo que O1 queda tras uno sin dominar, y los escenarios fallan por su comprobación. El «Dado» no es lo que la ruta real permite; el orquestador pasó el arreglo de esas frases a `specs-icono-objetivo`, que reescribe PANT-11 para los nombres y los iconos. Los pasos de Progreso buscan cada objetivo por su id en un solo sitio, `filaDe` (y `caminoAbierto` para el orden) en `tests/aceptacion/soporte/rangos-pant.ts`: cuando cambien las frases, basta con cambiar ahí cómo se busca la fila.
