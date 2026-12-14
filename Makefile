# Comprobaciones del proyecto. El hook PreToolUse .claude/hooks/exigir-check-push.ts ejecuta la de la
# fase antes de git push y gh pr create:
#   make check             fase impl (por defecto): los pasos estáticos, la unidad con su cobertura de src/,
#                          los tipos y los tests de movil/ si existe, features/ y parámetros válidos, la
#                          aceptación de las áreas cerradas (regresión; no la del área en curso) y la cobertura
#                          de los IDs
#   make check-specs       fase specs (etapa 2): features/ y parámetros válidos
#   make check-aceptacion  fase aceptacion (etapa 3): el área en curso falla en rojo y las cerradas, en verde
#   make check-aceptacion-resto  lo que check-aceptacion añade a make check; la CI ejecuta make check y esto,
#                          y no repite los pasos de make check (scripts/arnes/comun/fases.ts)
# Y el hook SubagentStop (.claude/hooks/exigir-check-implementador.ts), la del implementador:
#   make check-implementador  los pasos estáticos y los tests unitarios, sin código muerto
# Al cerrar un área, para que la aplicación y la aceptación del área en curso estén en verde:
#   make cerrar-area A=<ÁREA>  (A, el área en curso del checkout)
# Cada paso es un script de package.json. La ejecución se para en el primer paso que falla.
#
# Objetivos solo para el dueño, desde su terminal o las tareas de VS Code (.vscode/tasks.json):
#   make fase F=<fase> [A=<ÁREA>]  fija la fase y el área de la carpeta principal; un carril lleva las de
#                              su rama: para otras, se retira y se abre otro
#   make abrir N=<carril> F=<fase> A=<ÁREA>  crea un carril, con su primera rama desde origin/main; si tiene
#                              ticket, sin F ni A (salen de él) y, si no está listo, solo con FORZAR=1
#   make retirar N=<carril>    borra el carril y todas sus ramas, ya fusionadas en origin/main
#   make orquestador [EN_SECO=1 [PR=<n>]]  el orquestador (docs/plan.md §6); con EN_SECO=1, qué lanzaría
#                              ahora, sin abrir nada, y con PR=<n>, qué haría con ese PR al terminar su
#                              sesión. Lo normal es que lo lance su servicio de systemd
#   make orquestador-instalar  escribe el servicio de usuario del orquestador y lo (re)arranca
# Uno para la conversación de un carril, cuando GitHub ha fusionado el PR de su rama:
#   make rama                  pasa el carril a su rama siguiente, desde origin/main
# Y de consulta: make bloqueos A=<ÁREA> resume lo que anotaron los hooks mientras el área estaba en curso;
# make tickets lista los tickets de docs/tickets/ con su estado, y make tablero los muestra en una página web;
# make parte [EN_SECO=1] da el parte del orquestador desde el último (con EN_SECO=1, sin guardarlo);
# make juguete mide cuánto chocarían dos áreas
# nuevas, antes de abrir varios carriles de la misma fase.

ESTATICOS := tipos lint formato duplicacion codigo-muerto capas unidad tickets
# Los tipos y los tests de movil/, la app del móvil: solo con movil/package.json (scripts/arnes/comun/movil.ts). Los pasa
# make check, y con él la CI de cualquier fase y make cerrar-area; check-specs y check-aceptacion no, porque un carril
# que no toca movil/ no tiene por qué instalar su node_modules. make juguete la vacía (check MOVIL=, scripts/arnes/area-juguete.ts):
# si renombras la variable, cámbialo allí.
MOVIL := movil-tipos movil-unidad
# Lo que check-aceptacion pasa y make check no.
SOLO_ACEPTACION := estado-aceptacion
# Los pasos que corren los escenarios de Cucumber: los de MOVI-1 (las reglas de seguridad de la nube) usan el emulador de
# Firestore, que scripts/arnes/emulador.ts arranca alrededor del paso (firebase emulators:exec, con FIRESTORE_EMULATOR_HOST)
# y necesita Java; sin Java, el paso dice qué falta.
CON_EMULADOR := aceptacion aceptacion-area estado-aceptacion

# Ejecuta los pasos en orden y dice cuál falla.
define ejecutar_pasos
	@for paso in $(1); do \
		printf '\n▶ %s\n' "$$paso"; \
		case " $(CON_EMULADOR) " in *" $$paso "*) lanzar="node scripts/arnes/emulador.ts";; *) lanzar="npm run --silent";; esac; \
		$$lanzar "$$paso" || { printf '\n✗ Falla el paso «%s».\n' "$$paso"; exit 1; }; \
	done; \
	printf '\n✓ Todo en verde.\n'
endef

.PHONY: check check-specs check-aceptacion check-aceptacion-resto cerrar-area check-implementador mutacion fase abrir retirar rama orquestador orquestador-instalar parte bloqueos tickets tablero juguete instalar formatear

check:
	$(call ejecutar_pasos,$(ESTATICOS) $(MOVIL) specs aceptacion cobertura-ids)

check-specs:
	$(call ejecutar_pasos,$(ESTATICOS) specs)

check-aceptacion:
	$(call ejecutar_pasos,$(ESTATICOS) specs $(SOLO_ACEPTACION))

check-aceptacion-resto:
	$(call ejecutar_pasos,$(SOLO_ACEPTACION))

# El área A en curso, completa: la aceptación y la cobertura incluyen sus escenarios. A tiene que ser
# el área en curso del checkout, la que lee scripts/arnes/comun/alcance.ts (comprobar-area.ts).
# Es lo último antes de crear config/cerradas/<A> en el PR del cierre, que espera el visto bueno del dueño.
cerrar-area:
	@node scripts/arnes/comprobar-area.ts $(A)
	$(call ejecutar_pasos,$(ESTATICOS) $(MOVIL) aceptacion-area cobertura-ids-area)
	@printf 'El PR del cierre crea config/cerradas/%s y no deja ningún %s-* en config/en-rojo/ (docs/plan.md §16).\n' "$(A)" "$(A)"

# Sin codigo-muerto: cuando el implementador devuelve su encargo, la aplicación aún no usa las
# funciones nuevas del dominio. Ese paso y la aceptación se los exige después a la conversación
# principal el hook exigir-check-push.ts (make check, antes de git push y gh pr create).
check-implementador:
	$(call ejecutar_pasos,$(filter-out codigo-muerto,$(ESTATICOS)))

# Mutation testing de src/. No forma parte de make check: es lento. La CI lo ejecuta en su propio job,
# a la vez que make check (.github/workflows/puerta.yml).
mutacion:
	npm run --silent mutacion

# Solo el dueño: guarda la fase y el área de la carpeta principal en su .claude/settings.local.json
# (fuera de git). Los hooks las leen de ahí en cada llamada; el modelo y el esfuerzo valen desde la
# próxima conversación. Un carril lleva las de su rama: con N, fijar-fase.ts se niega y dice cómo
# cambiarlas. Las comillas guardan el sitio de un A vacío.
fase:
	@node scripts/arnes/fijar-fase.ts '$(F)' '$(A)' '$(N)'

# Solo el dueño, desde cualquier checkout: los carriles van al lado de la carpeta principal (docs/plan.md §6).
# Con ticket (docs/tickets/<N>.md en origin/main), la fase y el área salen de él, y se niega si no está
# listo salvo con FORZAR=1 (nunca si está hecho o descartado).
abrir:
	@node scripts/arnes/worktrees.ts abrir '$(N)' '$(F)' '$(A)' '$(FORZAR)'

retirar:
	@node scripts/arnes/worktrees.ts retirar '$(N)'

# La conversación de un carril, en su carril, cuando GitHub ha fusionado el PR de su rama.
rama:
	@node scripts/arnes/worktrees.ts rama

# El orquestador (docs/plan.md §6): lleva solo los tickets listos de origin/main hasta su PR fusionado.
# Lo lanza su servicio de usuario de systemd, que escribe orquestador-instalar. EN_SECO=1 dice qué
# lanzaría ahora, con qué modelo y con qué cuenta, sin abrir ni escribir nada; con PR=<n>, qué haría
# con ese PR (sus revisores, capturas y faltas) si la sesión de su carril acabara ahora.
orquestador:
	@node scripts/arnes/orquestador.ts $(if $(EN_SECO),--en-seco $(if $(PR),--pr $(PR)))

orquestador-instalar:
	@node scripts/arnes/orquestador.ts instalar

# El parte del orquestador (docs/plan.md §6, «La cola del dueño»), sin IA, desde el último: lo fusionado,
# los carriles abiertos, los tickets que han quedado listos, la cola del dueño, el gasto por ticket y la
# cuota de cada cuenta. Lo guarda en ~/.local/state/orquestador/partes/; con EN_SECO=1, no.
parte:
	@node scripts/arnes/orquestador.ts parte $(if $(EN_SECO),--en-seco)

# Lo que anotaron los hooks en .claude/registro-stop.jsonl mientras el área estaba en curso (el push,
# el implementador y las paradas del Stop), para el archivo del área (docs/areas/<ÁREA>.md).
bloqueos:
	@node scripts/arnes/bloqueos-stop.ts $(A)

# Los tickets de docs/tickets/ en origin/main (recién traído) con su estado, calculado con los carriles
# abiertos (docs/plan.md §6, «Tickets»). tablero escribe reports/tablero.html y, si lo lanza el dueño, lo abre.
tickets:
	@node scripts/arnes/tickets.ts listar

tablero:
	@node scripts/arnes/tickets.ts tablero

# Añade el área de juguete en un worktree temporal desde origin/main, pasa make check en él, enumera las
# ediciones que tuvo que hacer en ficheros existentes y lo borra (scripts/arnes/area-juguete.ts). Fuera de
# la CI: se ejecuta antes de abrir varios carriles de la misma fase (docs/plan.md §6). Tarda como make check.
juguete:
	@node scripts/arnes/area-juguete.ts

instalar:
	npm ci

formatear:
	npx --no-install prettier --write .
