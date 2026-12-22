# Pendientes — Modos de Escenario (Supervivencia)

Documento de trabajo. Detalla por fases la implementación de los 5 niveles de
escenario único: **Forestal, Gasolinera, Servidores, Cocina y Fundidora**.

> Estado (0.5.0): **Forestal jugable y corregido**. Faltan Gasolinera,
> Servidores, Cocina y Fundidora; se harán uno a uno.
>
> Fases 1–3 completas. Fase 4: Forestal terminado. Los demás escenarios siguen
> en pendiente.
>
> Cambios de 0.5.0 en Forestal:
> - Carpas con forma de A (faldones y triángulos frontales correctos).
> - Setos por tramos con **9 arcos de madera** en los huecos.
> - Cajas de oficina sustituidas por cajas de madera.
> - Maleza atravesable (70 matas) para decorar.
> - Suelo por capas separadas: se corrige el parpadeo de la hierba.
> - Calmar un conejo da **+5 s** y puntos.
> - Apagar el último foco ya no abre la escalera: la Supervivencia no sube
>   pisos ni guarda partida. Al salir se vuelve al menú de Niveles.

---

## 1. Reglas comunes del modo

Nombre interno del modo: `scenario` (en pantalla: **Supervivencia**).

- **Escenario único**: un solo mapa abierto, sin salas separadas ni escalera.
- **Sin minimapa**: no se muestra el mapa de ruta ni el botón de mapa en este modo.
- **Recorrido complejo**: muros bajos, pasillos, obstáculos y recovecos. Hay que
  moverse para ver y alcanzar todos los focos.
- **Extintor fijo**: el jugador lleva solo el extintor del escenario. La tecla de
  cambio de extintor (B) queda desactivada en este modo.
- **Temporizador**:
  - Empieza con **15 s**.
  - Cada foco apagado da **+15 s**.
  - Si llega a 0 s, la partida termina (fin de partida, se guarda la marca).
- **Focos espontáneos**:
  - Aparecen en puntos fijos del escenario (los "focos posibles").
  - La frecuencia sube con el tiempo: de ~6 s entre focos al inicio a ~2 s.
  - Puede haber **1 foco** al principio y hasta **3–4 a la vez**.
  - Cada foco "arde" más con el tiempo: su vida (`hp`/`maxHp`) crece según un
    medidor de **intensidad (1–5)**. Un foco viejo tarda más en apagarse.
- **Conejos nerviosos**:
  - Deambulan asustados por el escenario.
  - Al calmarlos (mantener Acción 1 cerca, como un rescate) **salen de la escena**.
  - Pueden aparecer conejos nuevos más tarde, hasta un máximo por escenario.
  - Calmar conejos da puntos y **+5 s** al contador. Es clave al principio.
- **Puntuación**: puntos por foco apagado (con bonus por extintor ideal, que aquí
  siempre es el fijo), por conejo calmado y por tiempo restante al terminar.
- **Sin guardado de partida por piso**: al ser un modo de puntuación, se guarda
  solo la mejor marca (`localStorage`), no el estado de la partida a medias.

Cada escenario tiene su clase de fuego, su extintor, su paleta, su mobiliario y
su disfraz de conejo. Los 5 escenarios son independientes y desbloqueados; no
hay progresión obligatoria entre ellos.

---

## 2. Arquitectura y datos

### 2.1 Archivos nuevos

| Archivo | Contenido |
| --- | --- |
| `src/game/scenarios.ts` | Definición de los 5 escenarios: id, nombre, clase de fuego, extintor fijo, paleta, disfraz de conejo, lista de puntos de foco, decoración y textos. |
| `src/game/scenarioLevel.ts` | Generador del `LevelDef` de cada escenario: suelo, muros, obstáculos, zonas de foco, `playerStart` y `npcSpots`. |
| `src/game/scenario.ts` | Lógica del modo: temporizador, oleadas de focos, intensidad, límite de conejos. Se integra en `engine.ts` o se llama desde él. |

### 2.2 Archivos que se tocan

- `src/game/level.ts`
  - Añadir a `LevelDef` los campos opcionales `scenario?: ScenarioId` y
    `scenarioSpots?: Array<{ x: number; z: number; objectName: string }>`.
  - Añadir a `FurnitureKind` los muebles nuevos: `tree`, `log`, `stump`,
    `canopy`, `fuelPump`, `oilDrum`, `workbench`, `serverRack2` (si hace falta),
    `stove`, `fryer`, `hood`, `pot`, `furnace`, `crucible`, `anvil`, `conveyor`,
    `toolbox`, `sack`, `crate` (reutilizar `box` si se puede).
  - `levelColliders()`: respetar el modo (`scenario` no tiene escalera).
- `src/game/furniture.ts`
  - `buildFurniture()`: caso de dibujo para cada mueble nuevo. Mismos primitivas
    del `Builder`, estilo toon ya existente.
- `src/game/extinguishers.ts`
  - `IDEAL_EXTINGUISHER` ya cubre A/B/C/D/K. No hace falta tocar tipos; sí añadir
    una tabla `SCENARIO_FIRE_TYPE` si se centraliza en `scenarios.ts`.
- `src/game/npc.ts`
  - `createRabbit(mobile, { scientist })` → añadir `costume`:
    `"campero" | "overol" | "lentes" | "cocinero" | "fundidor"`.
    Cada disfraz cambia tela, color de peto/overol, gorro o casco, y se construye
    dentro de la misma geometría fusionada (un solo draw call).
- `src/game/engine.ts`
  - `EnginePhase`: añadir `"scenario"` si hace falta un HUD propio.
  - `buildLevel(...)`: reconocer `scenario` y no generar escalera, portales ni
    basura.
  - `startRun`/`startTutorial`: añadir `startScenario(id: ScenarioId)`.
  - Temporizador y oleadas dentro del `update()` del motor.
  - Desactivar cambio de extintor y minimapa cuando el modo es `scenario`.
- `src/game/balance.ts`
  - Constantes: `SCENARIO_START_TIME = 15`, `SCENARIO_BONUS_TIME = 15`,
    `SCENARIO_MIN_SPAWN = 2`, `SCENARIO_MAX_SPAWN = 6`,
    `SCENARIO_MAX_FIRES = 4`, `SCENARIO_INTENSITY_MAX = 5`.
- `src/game/progress.ts`
  - `RunSave` **no** guarda partidas de escenario (basta con no escribir
    checkpoints en este modo). Añadir `generatorVersion` si cambia la geometría.
- `src/game/storage.ts`
  - Nueva clave `raton-bombero:scenario-scores:v1` con `{ scenario, score, time,
    extinguished, calmados, date }` y sus funciones de lectura/escritura.
- `src/components/StartScreen.tsx` (`LevelsModal`)
  - Sección **Supervivencia** con 5 tarjetas (una por escenario), marca personal
    y botón Jugar.
- `src/components/GameHud.tsx`
  - Mostrar en este modo: temporizador grande, intensidad (1–5), focos activos y
    conejos calmados. Ocultar piso, escalera y mapa de ruta.
- `src/components/Overlays.tsx`
  - Fin de partida de escenario: tiempo aguantado, focos apagados, conejos
    calmados, récord. Sin botón "Subir piso".
- `src/App.tsx`
  - Rutas de pantalla: `startScenario(id)`, HUD condicionado, salida al menú.
- `src/game/audio.ts` / `music.ts`
  - Sonido de cuenta atrás (últimos 5 s), aviso de foco nuevo, sonido ambiente
    propio de cada escenario (opcional en una segunda pasada).
- `sw.js`
  - Subir la versión de caché al publicar.
- `Version`
  - `0.4.0` al terminar la primera fase visible (función nueva).

### 2.3 Versionado y publicación

- Primera entrega del modo con 1 escenario: `0.4.0`.
- Cada escenario adicional: `0.5.0`, `0.6.0`, `0.7.0`, `0.8.0`.
- Correcciones intermedias: `+1` en PARCHE.
- Publicar con `bash deploy.sh` después de cada escenario terminado.

---

## 3. Fases de implementación

### Fase 1 — Base del modo (sin escenarios) — COMPLETA

- [x] Crear `scenarios.ts` con el tipo `ScenarioId` y la interfaz `ScenarioDef`.
- [x] Crear `scenarioLevel.ts` con un generador común: suelo, muros exteriores,
      obstáculos interiores, puntos de foco y punto de inicio.
- [x] Añadir `startScenario(id)` en `engine.ts` y `App.tsx`.
- [x] Añadir el temporizador de 15 s, el bonus de +15 s y el fin de partida.
- [x] Bloquear cambio de extintor y minimapa en este modo.
- [x] HUD del modo: tiempo, intensidad, focos, conejos calmados.
- [x] Guardar marca personal en `storage.ts`.
- [x] Probar con un escenario de prueba (caja vacía).

**Criterio de terminado:** se entra, aparece un foco, se apaga, sube el tiempo,
se acaba al llegar a 0 y se guarda la marca.

### Fase 2 — Focos, intensidad y oleadas — COMPLETA

- [x] Sorteo de puntos de aparición sin repetir el que ya arde.
- [x] Frecuencia de aparición según el tiempo transcurrido.
- [x] Intensidad 1–5: sube `hp` y `maxHp` de cada foco nuevo.
- [x] Aviso visual (flecha fuera de pantalla y destello) y sonoro al salir.
- [x] Tope de focos simultáneos: 1 al inicio y hasta 4 según el tiempo.
- [x] Ajuste de puntos y bonus.

**Criterio de terminado:** una partida de 90 s tiene focos más duros al final
que al principio y no supera el tope.

### Fase 3 — Conejos del escenario — COMPLETA

- [x] Añadir `costume` a `createRabbit` con los 5 disfraces.
- [x] Conejos que deambulan nerviosos (`mood: "panic"` + paseo).
- [x] Calmar con Acción 1 cerca: el conejo sale de la escena y da puntos.
- [x] Reaparición de conejos nuevos con un máximo por escenario.
- [x] Los conejos no bloquean el paso ni tapan los focos.

**Criterio de terminado:** se calman 3 conejos, salen, y luego aparecen 2 nuevos.

### Fase 4 — Escenarios (uno por entrega)

Cada escenario repite esta lista:

1. Geometría abierta y recorrido complejo en `scenarioLevel.ts`.
2. Mobiliario y decoración nuevos en `furniture.ts`.
3. Paleta, ambiente y textos en `scenarios.ts`.
4. Disfraz de conejo asignado.
5. Puntos de foco colocados en objetos creíbles (nunca en el suelo vacío).
6. Validación de navegación: `inspectNavigation` debe dar `playerClear` y todos
   los puntos de foco alcanzables.
7. Prueba de 2 minutos y ajuste de dificultad.
8. Publicación y subida de versión.

#### 4.1 Forestal — extintor **A**, clase **A** — COMPLETO

Implementado en 0.4.0: mapa de 46 × 34, 18 puntos de foco, 8 puntos de conejo,
entre 40 y 50 árboles, rocas y setos. No hay minimapa.

- **Ambiente**: bosque de día, suelo de tierra y hojas, troncos, tocones, tienda
  de campaña, fogata apagada, carteles de prevención.
- **Muebles nuevos**: `tree`, `log`, `stump`, `canopy`, `sack`, `crate`.
- **Focos posibles**: troncos, ramas secas, tienda, cajas, hojarasca (8–10 puntos).
- **Conejo**: **Campita** (camiseta verde, mochila, sombrero de explorador).
- **Recorrido**: claro central con árboles que hacen de columnas y un sendero en
  S. La maleza tapa la vista, así que hay que rodear.
- **Riesgo de dificultad**: poca luz y árboles que ocultan focos; el aviso de
  foco nuevo compensa.

#### 4.2 Gasolinera — extintor **B**, clase **B**

- **Ambiente**: surtidor de gasolina, aceite en el suelo, señales de peligro,
  luces fluorescentes, isla de carga con techo.
- **Muebles nuevos**: `fuelPump`, `oilDrum`, `workbench`, `crate`.
- **Focos posibles**: surtidores, bidones, coche aparcado (caja), trapos (8–10).
- **Conejo**: **Overol** (overol azul y llave inglesa).
- **Recorrido**: isla central, columnas del techo, bidones en pasillos estrechos.
- **Riesgo de dificultad**: bidones juntos; un foco puede tapar al de al lado.

#### 4.3 Servidores — extintor **BC**, clase **C**

- **Ambiente**: sala de servidores, suelo técnico, cables, luces azules, aire
  acondicionado, rejillas.
- **Muebles nuevos**: `serverRack` (reutilizar `rack` con variante nueva),
  `cableTray`, `upsBox`, `console`.
- **Focos posibles**: racks, armarios de red, enchufes, equipos de aire (8–12).
- **Conejo**: **Lentes** (bata corta, gafas y carpeta).
- **Recorrido**: dos filas de racks en pasillos paralelos con una puerta al
  centro; hay que rodear para ver el otro pasillo.
- **Riesgo de dificultad**: pasillos estrechos y focos a ambos lados.

#### 4.4 Cocina — extintor **K**, clase **K**

- **Ambiente**: cocina industrial, azulejo, campana, fogones, ollas, aceite.
- **Muebles nuevos**: `stove`, `fryer`, `hood`, `pot`, `table` (reutilizar),
  `fridge` (reutilizar).
- **Focos posibles**: freidora, fogón, horno, campana, sartén (8–10).
- **Conejo**: **Cocinero** (delantal, gorro y cuchara).
- **Recorrido**: isla de cocina central, dos pasillos laterales, almacén al fondo.
- **Riesgo de dificultad**: focos pegados a la pared; el humo tapa la vista.

#### 4.5 Fundidora — extintor **D**, clase **D**

- **Ambiente**: nave industrial oscura, hierro, chispas, cinta transportadora,
  crisol, humo.
- **Muebles nuevos**: `furnace`, `crucible`, `anvil`, `conveyor`, `toolbox`,
  `ingot` (reutilizar con variante).
- **Focos posibles**: crisol, lingotes, cinta, yunque, horno (8–10).
- **Conejo**: **Fundidor** (overol grueso, casco y guantes).
- **Recorrido**: nave en anillo alrededor del horno central; hay que dar la
  vuelta completa para revisar.
- **Riesgo de dificultad**: escenario grande; el tiempo extra es clave.

---

## 4. Detalle de mecánicas

### 4.1 Temporizador

- Arranca en `15.0` s al entrar.
- Baja en cada `update()` con `dt`.
- Al apagar un foco: `+15 s` (sin tope).
- En los últimos 5 s: tic-tac, HUD en rojo y temblor suave.
- Al llegar a 0: `gameover` del modo, se para la simulación y se guarda la marca.

### 4.2 Aparición de focos

- Cada escenario define `spots: Array<{x, z, objectName, anchorFurnitureId}>`.
- Se elige un punto libre al azar (no el que ya arde, y no el mismo dos veces
  seguidas).
- Intervalo: `lerp(6 s, 2 s, min(1, t / 120))`, donde `t` es el tiempo jugado.
- Tope simultáneo: 1 al inicio, 2 a los 20 s, 3 a los 45 s, 4 a los 75 s.
- Cada foco nace con `maxHp = 1 + intensidad * 0.35`.

### 4.3 Intensidad

- Medidor global 1–5. Sube con el tiempo y con cada foco apagado.
- Repercute en: vida del foco, tamaño de la llama y velocidad de propagación
  visual. No cambia la clase de fuego del escenario.

### 4.4 Conejos

- `npc.ts`: `costume` cambia colores y añade gorro/casco/gafas al cuerpo
  fusionado.
- Estados: `walk` (deambula), `panic` (nervioso cerca del fuego), `safe` (sale).
- Calmar: mantener Acción 1 dentro de `RESCUE_RANGE` durante ~0.8 s.
- Al calmar: animación de salto y retirada hacia el borde del mapa; se elimina.
- Máximo en escena: 3. Reaparición: 1 nuevo cada 25 s, hasta 6 por partida.

### 4.5 Fin de partida

- Motivo: tiempo a 0.
- Resumen: escenario, tiempo aguantado, focos apagados, conejos calmados,
  puntuación total y récord anterior.
- Botones: **Reintentar** y **Menú**.

---

## 5. Interfaz

- **Menú principal** → **Niveles** → pestaña **Supervivencia** con 5 tarjetas.
- Tarjeta: ilustración o icono del escenario, nombre, extintor/clase y récord.
- **HUD** del modo:
  - Arriba al centro: tiempo en grande.
  - Bajo el tiempo: barra de intensidad con 5 segmentos.
  - Izquierda: focos activos.
  - Derecha: conejos calmados / total.
  - Ocultos: piso, mapa de ruta, escalera.
- **Táctil**: reutilizar `TouchControls`; quitar el botón de cambio de extintor.

---

## 6. Validación y pruebas

- [ ] `inspectNavigation` sin escalera: `playerClear === true` y todos los puntos
      de foco alcanzables a distancia de disparo (`SAFE_SHOT_MIN`–`SAFE_SHOT_MAX`).
- [ ] Ningún mueble tapa un punto de foco.
- [ ] Todos los conejos tienen camino al borde del mapa (`findPath`).
- [ ] El temporizador no se descuadra al pausar o cambiar de pestaña.
- [ ] Cambiar de escenario reinicia el estado por completo (sin restos del
      anterior).
- [ ] Funciona en móvil y escritorio; sin minimapa ni cambio de extintor.
- [ ] `npm run build` compila sin errores de tipos.
- [ ] Versión actualizada en `Version` y caché de `sw.js` subida.

---

## 7. Orden sugerido de trabajo

1. Fase 1 y 2 con un escenario de prueba.
2. Fase 3 (disfraces y conejos).
3. Forestal (valida el sistema completo).
4. Servidores y Cocina (recorridos con pasillos).
5. Gasolinera y Fundidora (escenarios más peligrosos).
6. Ajuste de dificultad común y textos.
7. Publicación `0.4.0`…`0.8.0` con `bash deploy.sh`.

---

## 8. Decisiones tomadas

- Gasolinera usa **overol azul** y Fundidora usa **overol de fundición con
  casco**. Los 5 disfraces ya existen en `npc.ts`.
- La intensidad castiga con más vida del foco y con más focos a la vez, con
  tope de 4 focos.
- Los escenarios están abiertos desde el inicio; cada uno guarda su marca.

## 9. Siguiente entrega

Gasolinera (extintor B, clase B): surtidores, bidones y coche aparcado.
Reutiliza todo el modo, `scenarioLevel.ts` y el disfraz `"overol"`.

## 10. Historial anterior

Sin pendientes abiertos de la 0.3.0. Completado en esa versión: minimapa con
escombros retirados, extintor X desbloqueable y activable, 3 quesos por piso,
y propagación según focos activos.

---

## 11. Plan pedido — Centro seguro y oleadas (APLICADO EN FORESTAL)

> Estado (0.6.0): **aplicado en Forestal**. Falta repetirlo en los demás
> escenarios **según corresponda** (cada mapa tendrá su propio centro, sus
> personajes y sus textos).
>
> Decisiones tomadas al implementar:
> - El centro es una zona despejada de radio 9 sin puntos de foco ni conejos
>   nerviosos. Los focos solo nacen fuera de él.
> - La partida empieza en calma; el temporizador solo corre durante una oleada.
>   Entre oleadas se puede descansar y canjear puntos.
> - Los focos de cada oleada salen por tandas, respetando `maxFires` (4).
>   La oleada termina al apagar todos sus focos. Tras la oleada 4 se repite
>   el tamaño 40.
> - El Conejo Bombero pregunta si quieres cambiar de extintor o mejorar la
>   habilidad. Cambiar extintor muestra la lista A/ABC/X (X solo si está
>   desbloqueado y activado). Mejorar revisa los puntos y sube Control Contra
>   Focos hasta 3 niveles. Los fuegos siguen siendo de clase A.
> - El Conejo Instructor pregunta si quieres una oleada (Sí/No) y, si dices Sí,
>   eliges tamaño: 10, 20, 30 o 40 focos. Con No no pasa nada.
> - Recompensa por oleada: `80 + 40 × número de oleada`. Mejora Control Contra
>   Focos: 3 niveles, coste `100 + 80 × nivel`, −12 % de tiempo por nivel en
>   fuegos tipo A. La mejora dura solo la partida.
> - Diálogo con el sonido de voz del tutorial y texto letra a letra. Mientras
>   hablas, el jugador no se mueve y el conejo se detiene y te mira.
> - El tiempo límite solo cuenta durante las oleadas. Si se agota, no se pierde:
>   salen conejos bomberos de agujeros, apagan los focos y vuelven al mismo
>   agujero. La oleada no cuenta.
> - Salida del modo: carpa pequeña con cartel EXIT en el centro.
> - Sin oleada activa, los conejos del campamento son hablables y dan textos
>   sobre el bosque, seguridad, control de focos y primeros auxilios.
> - En pantalla el modo se llama solo **Forestal** (sin la palabra Supervivencia).
> - El centro tiene 3 carpas (bomberos, primeros auxilios y entrenamiento) y
>   3 conejos fijos: Bombero, Rescatista e Instructor.
> - Los conejos nerviosos siguen apareciendo fuera del centro durante la oleada.

### 11.1 Mapa más recorrible y conectado

- Reducir obstrucciones: menos setos/muros interiores y pasos más anchos.
- Garantizar varios caminos entre cualquier zona y el centro (recorrido en
  anillo o en cruz, sin callejones sin salida ni pasos estrechos).
- Mantener decoración de densidad alta pero **sin colisión**: maleza, flores,
  hojarasca, piedrecitas y similares. Los árboles y rocas con colisión bajan
  en número y nunca cierran un paso.
- Validar con `checkScenarioNavigation`: `playerClear` y todos los puntos de
  foco alcanzables.

### 11.2 Centro seguro en medio del mapa

- Zona abierta y despejada en el centro del mapa, sin focos y sin obstáculos.
- El personaje **empieza en el centro** (nuevo `PLAYER_START`).
- Tres instalaciones en el centro:
  - **Carpa de Bomberos** (uniforme/equipo).
  - **Primeros Auxilios** (puesto de curación visual).
  - **Entrenamiento** (zona del instructor).
- El centro es lugar de descanso entre oleadas: los focos no nacen dentro.
- Aplicado en Forestal: el centro no genera focos y los conejos nerviosos
  aparecen fuera. Los tres conejos fijos no se calman ni se van.

### 11.3 Conejos fijos del centro

Tres conejos caminan siempre por el área del centro y se habla con ellos con
la tecla de interacción (Acción 1 cerca, como los rescates):

- **Conejo Bombero**: cambia el extintor entre **A**, **ABC** y **X** (X solo
  si está desbloqueado y activado). Sustituye al extintor fijo en este modo;
  la clase de fuego sigue siendo A.
- **Conejo Rescatista**: da consejos para socorrer a otros conejos y textos de
  lore sobre el pánico y cómo buscar lugares seguros. Textos rotatorios sin
  límite.
- **Conejo Instructor**: inicia la oleada de focos. Antes de iniciar se puede
  hablar con él para canjear puntos. La partida empieza en calma; el
  temporizador de 15 s arranca con la primera oleada.

### 11.4 Oleadas de focos

- Las oleadas las inicia el Conejo Instructor (no aparecen focos solos).
- Tamaño de oleada: **10, 20, 30, 40** focos; después se repite 40.
- Entre oleadas se vuelve al centro a descansar y canjear puntos.
- Los focos salen por tandas respetando el tope de `maxFires`. La oleada
  termina al apagar todos sus focos. Si se acaba el tiempo a mitad de oleada,
  termina la partida.
- La intensidad 1–5 y el bonus de +15 s por foco siguen igual que antes.

### 11.5 Puntos y mejora de Control Contra Focos

- Superar una oleada da **puntos** canjeables con el Conejo Instructor.
- La mejora **Control Contra Focos** reduce el tiempo de apagar fuegos tipo A.
- Aplicado en Forestal: recompensa `80 + 40 × oleada`; 5 niveles de mejora;
  coste `100 + 80 × nivel`; −12 % de tiempo por nivel en fuegos tipo A.
  La mejora dura solo la partida.

### 11.6 Aplicar al resto de mapas (según corresponda)

Repetir en Gasolinera, Servidores, Cocina y Fundidora con su propio centro,
personajes y ambientación. **PREGUNTAR**: ¿el Centro de cada mapa tiene los
mismos tres conejo-función (Bombero, Rescatista, Instructor) con otro disfraz,
los mismos extintores A/ABC/X o los propios de su clase, y las mismas oleadas
10-20-30-40?

### 11.7 HUD mínimo y bosque ampliado (0.8.0)

- HUD del modo Forestal: solo nombre del modo, **PTS del modo** (los mismos que
  sirven para mejorar Control Contra Focos) en el lugar donde el resto de modos
  muestra la puntuación, focos, tiempo en segundos, tipo de extintor,
  intensidad, pantalla completa y pausa. Se quitaron los conejos calmados y la
  fila de oleada/control.
- Mapa Forestal ampliado a **64 × 46**: río de oeste a este con dos puentes,
  zona de acampada al otro lado del río, mesas de picnic, más focos (23) y
  conejos (17) repartidos, y pinos altos fuera de la valla para dar profundidad.
- Muebles nuevos: `water`, `bridge`, `picnic`, `pine`.
