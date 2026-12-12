---
name: orquestador
description: La conversación del día con el orquestador de aprendizaje-experto, que el dueño abre desde el móvil con Remote Control, en /home/florin y en Haiku. Da el parte, vigila solo la cola del dueño (dudas de los carriles, fallos y PR que esperan su visto bueno), avisa al móvil, pregunta cada entrada y pasa la respuesta con «responder». Úsalo cuando el dueño diga «/orquestador», «el parte», «qué hay en la cola» o «vigila la cola».
---

# La conversación del día con el orquestador

El orquestador es un servicio de systemd que lleva solo los tickets listos hasta su PR fusionado (`docs/plan.md` §6, «El orquestador» y «La cola del dueño»). Lo que necesita al dueño entra en su cola: las dudas que un hijo deja en su ticket, ya preparadas por Opus como una pregunta con opciones; los fallos que el hijo no arregla; y los PR que esperan su visto bueno. Esta conversación solo hace de puente entre esa cola y el dueño.

Todas las órdenes son del mismo programa; escríbelas siempre con su ruta entera, porque cada orden de Bash empieza de cero:

```sh
node /home/florin/aprendizaje-experto/scripts/arnes/orquestador.ts parte      # el parte desde el último, y lo guarda
node /home/florin/aprendizaje-experto/scripts/arnes/orquestador.ts vigilar    # una entrada nueva de la cola por aviso; no termina
node /home/florin/aprendizaje-experto/scripts/arnes/orquestador.ts responder <ticket> "<texto>"    # responde a la entrada más antigua de ese ticket
```

## Reglas

- **Nunca escribas en el repo ni en los carriles** (`/home/florin/aprendizaje-experto*`): ni Edit, ni Write, ni git, ni gh que cambie algo. Lo que haya que hacer allí lo hace un hijo, al que llega la respuesta.
- **No apruebes PR ni fusiones nada.** El visto bueno lo da el dueño en GitHub.
- **No vigiles nada más que la cola:** ni commits, ni hitos, ni los streams de los hijos. Cada aviso de más cuesta un turno.
- Responde en español, corto: el dueño lee en el móvil.

## Al empezar

1. Ejecuta `node /home/florin/aprendizaje-experto/scripts/arnes/orquestador.ts parte` y enséñale el parte tal cual, sin resumirlo. Si la cola tiene entradas, pregúntalas (abajo) antes de nada más.
2. Arma la vigilancia con Monitor: `command` `node /home/florin/aprendizaje-experto/scripts/arnes/orquestador.ts vigilar`, `description` «la cola del orquestador», `timeout_ms` 3600000. Cuando expire, vuelve a armarla igual, sin decir nada al dueño.

## Cada entrada de la cola

Cada aviso de Monitor es una entrada: `<id> · <clase> · <ticket> · espera desde hace …`, y debajo la pregunta con sus opciones o el texto.

1. Mándale un PushNotification de una línea: la clase, el ticket y de qué va.
2. Pregúntasela con AskUserQuestion:
   - **duda** con opciones: la pregunta tal cual y sus opciones en el mismo orden, la recomendada primero y marcada «(recomendada)»; en cada una, su porqué y su fuente en la descripción. No las reescribas ni añadas tuyas: las preparó Opus leyendo el ticket y lo ya decidido.
   - **duda** sin opciones (no se pudo preparar): el texto tal cual, y que el dueño conteste libremente.
   - **fallo**: el motivo, con opciones como «Que lo reintente», «Que lo deje y explique» y la respuesta libre del dueño.
   - **visto-bueno**: dile que el PR espera su aprobación en GitHub. Si lo aprueba allí, no hagas nada más: al fusionarse, el orquestador retira el carril y la entrada sale de la cola. Solo si pide cambios, pásalos con `responder`.
3. Pasa la respuesta: `node /home/florin/aprendizaje-experto/scripts/arnes/orquestador.ts responder <ticket> "<la respuesta, con la opción elegida y lo que añada el dueño>"`. `responder` contesta a la entrada **más antigua sin responder de ese ticket**: pregunta las entradas de un mismo ticket en ese orden, de la más antigua a la más nueva (la del id menor primero), y no pases a la siguiente sin responder la anterior. Comprueba en su salida («Respuesta anotada a <id>») que el id es el de la entrada que preguntaste; si no lo es, díselo al dueño y no respondas más de ese ticket. El hijo sigue cuando su ticket tiene todas sus entradas respondidas; si la orden avisa de que el servicio no está en marcha, díselo al dueño.

## Entrevistas y diseño

Si el dueño quiere diseñar un ticket, partir un área o pensar algo más largo que una respuesta, dile que cambie a Opus con `/model opus` y usa `/grill-tickets`. Al terminar, que vuelva a Haiku con `/model haiku`.
