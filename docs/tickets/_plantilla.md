---
fase: impl
area: MATE
depende: []
toca: []
estado: abierto
---
# Qué queda hecho, en una línea

**Qué:** el trabajo del carril, en pocas frases. Si cambia algo respecto al grafo de partida o a otro ticket, por qué.

**Hecho cuando:** lo que se comprueba para darlo por terminado, y la comprobación de la fase en verde.

**Leer primero:** los ficheros y las secciones que hay que leer antes de empezar, con su línea.

## Por qué

El dato que justifica el ticket: una medida, un registro o un `fichero:línea`. Un ticket del arnés sin dato no añade mecanismos (plan §1, principio 7).

<!--
El nombre del fichero es el id del ticket y el nombre del carril: minúsculas, números y guiones.
- fase: specs, aceptacion o impl. area: el prefijo del área, como MATE.
- depende: ids de tickets (cumplidos con «estado: hecho» en origin/main) o áreas en mayúsculas
  (cumplidas cuando tienen su fichero en config/cerradas/).
- toca: ficheros, carpetas (acaban en «/») y patrones con «*». Si hay que tocar algo más, se añade
  aquí en el mismo PR. Solo un ticket ARNES lleva docs/plan.md: los demás escriben en el propio
  ticket, en una sección «## …», lo que iban a apuntar en el plan.
- estado: abierto, hecho o descartado. El último PR del ticket pone «hecho».
- modelo (opcional, una línea «modelo: opus» antes de «estado»): sonnet u opus, el modelo con que el
  orquestador lanza el ticket; lo fija la entrevista del ticket. Sin él, Sonnet con esfuerzo high, que
  sube a Opus tras dos relevos sin avanzar.
«Qué», «Hecho cuando» y «Leer primero» son un párrafo cada uno: el aviso del carril lee hasta la
línea en blanco. Después va «## Por qué» y, a continuación, el detalle en otras secciones «## …». Las
reglas, en docs/plan.md §6, «Tickets».

Dudas: lo que el carril no puede decidir solo va a una sección «## Dudas», la última. Cada duda
empieza con una línea en negrita, la pregunta, seguida de «Respuesta: pendiente.»; debajo, en una
lista, el hallazgo, la propuesta (recomendada) y las alternativas. Cuando el dueño responde, la línea
pasa a «Respuesta (dueño, <fecha>): <respuesta>». Así, con la pregunta entre dos asteriscos dobles:
  **¿Qué puede tocar una rama ARNES?** Respuesta: pendiente.
  - **Hallazgo.** Lo que se ha visto, con su fichero:línea.
  - **Propuesta (recomendada).** Lo que haría el carril, y por qué.
  - **Alternativa.** La otra opción, y lo que cambia.
make tickets y make tablero enseñan al lado del ticket las que siguen pendientes. En «## Dudas», solo
la primera línea de cada duda empieza en negrita. Un ejemplo respondido, en arnes-area.md.
-->
