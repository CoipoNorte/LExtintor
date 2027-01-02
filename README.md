# Patitas al Rescate

Un juego 3D isométrico, procedural e infinito para navegador. Eres **Momo**, una pequeña vizcacha bombera que entra a un edificio de oficinas que nunca termina. Apaga todos los focos de la planta, corre a la escalera y sube antes de que el fuego se propague.

> **URL de publicación:** [https://coiponorte.github.io/LExtintor/](https://coiponorte.github.io/LExtintor/). Se actualiza al ejecutar el despliegue con permisos sobre el repositorio.

---

## Dos maneras de jugar

- **Aventura**: el mundo se descubre de a poco. Tutorial, Centro, primer turno en el Edificio X y Forestal; después se abren a la vez Fundidora, Restaurante, Centro de datos y Gasolinera; con los cuatro, el Laboratorio; y al final la Reserva, cuando se ha ayudado en todas las demás. Playa y Represa están siempre al alcance del bus. El Forestal solo se alcanza en Metro; el Laboratorio, solo en el bus de la Línea Roja. Un lugar aparece en el menú cuando se llega y se saluda. Las reglas viven en `src/game/rules/journey.ts`.
- **Arcade**: partidas rápidas por puntos, que dejan monedas. **Edificio X** (treinta pisos) y **Reserva en apuros** (el fuego siempre gana: se salva a quien se pueda).

## Cómo se juega

| Acción | Teclado | Táctil |
| --- | --- | --- |
| Mover | `WASD` / flechas | Tocar el suelo (o mantener el dedo) y va solo; también joystick o inclinar el móvil |
| **Acción 2** · Apagar fuego | `ESPACIO` (configurable) | Botón **ROCIAR** (mantener) |
| **Acción 1** · Interactuar | `E` (configurable) | Botón contextual: **CALMAR**, **LIMPIAR** o **SUBIR** (solo aparece cerca) |
| Mando | Palanca izq. mover · der. mirar y apuntar · A interactuar · X/RT rociar · Y/LB cambiar extintor · RB otra opción · B dejar | — |
| Pausa | `ESC` | Botón de pausa |
| Mapa de rutas | `Tab` | Tocar el minimapa |
| Silenciar | `M` | Icono de sonido |
| Empezar / continuar | `Enter` | Botones de la interfaz |

**Objetivo del piso**

1. Aparecen varios focos sobre muebles de la planta generada.
2. Acércate y mantén el rociado. El alcance es **corto (3,4 u)**: hay que posicionarse, no disparar desde la otra punta. El extintor apunta solo al foco visible más cercano; las paredes bloquean el agua y el calor, el mobiliario bajo no.
3. Si el fuego te toca, la pantalla parpadea en rojo y **el calor bloquea el agua**. Aléjate, recupera el aire y vuelve a rociar.
4. Cuando no queden focos, la escalera se ilumina. Acércate y pulsa **Acción 1** para subir (pisarla ya no basta).
5. **Escombros**: cada planta coloca entre 1 y 5 montones que taponan accesos. Mantén **Acción 1** junto a uno para llenar la barra y apartarlo. Nunca bloquean la escalera, pero abren atajos.
6. Cada piso es más grande en dificultad: más focos, propagación más rápida y un edificio recién generado.

**Peligros**

- El contador de **propagación** se agota y el fuego salta a otra habitación, cubículo o mueble. Los focos se multiplican hasta un máximo de 8.
- El **humo** sube cuando te quedas junto a las llamas. Si llega al 100 %, se termina el turno.
- Extinguir rápido crea combos (`x2`…`x5`), suma puntos extra y regala unos segundos de margen.
- Los **conejitos de oficina** entran en pánico en sus sectores. Al acercarte aparece un **botón CALMAR exclusivo** (verde, con un anillo en el suelo) que solo existe mientras estás a menos de 1,85 u: un toque los tranquiliza y salen solos hacia la escalera usando pathfinding real. El agua **no** los calma, así puedes rociar y rescatar a la vez con dos dedos. Cada rescate suma puntos.

Los récords se guardan localmente en el navegador (top 6) con piso y cantidad de focos apagados.

### Guardar y continuar

- La partida activa se guarda en **IndexedDB**, base `raton-bombero-progress`, almacén `checkpoints`, clave `active`.
- Autoguardado cada **2 segundos**, al apagar un fuego, al propagarse, al pausar y al cambiar de planta. También se intenta guardar al ocultar o cerrar la pestaña.
- Se conserva la semilla del mapa, piso, posición, orientación, puntuación, humo, combos, fuegos con su vida restante y contador de propagación. El tiempo no avanza mientras no estás jugando.
- **Continuar turno** recupera la misma planta. Si ya habías alcanzado la escalera, se conserva la pantalla de planta despejada sin duplicar el bonus.
- **Guardar y salir**, en la pausa, espera a que termine la transacción antes de volver al menú. Un cierre forzado puede perder los últimos segundos; no se depende exclusivamente del evento de cierre.
- Un turno nuevo pide confirmación antes de reemplazar un guardado. Un game over borra la partida activa, no los récords.
- Si IndexedDB está bloqueado, sin espacio o no disponible, el juego sigue funcionando, avisa del fallo y permite reintentar desde la pausa o salir explícitamente sin guardar los últimos cambios. Las escrituras fallidas tienen espera antes del siguiente intento.
- Es un guardado **local, no en la nube**: corresponde a este navegador y origen. No se comparte entre dispositivos, localhost y GitHub Pages. Borrar los datos del sitio también borra el progreso; el modo privado puede eliminarlo al cerrar.

### Música

**Turno de Momo** es una composición arcade original generada con Web Audio: melodía de marimba, bajo y percusión suave a 112 BPM, con swing ligero y variaciones de frase. No requiere descargas ni archivos de audio de terceros.

La música arranca después de una interacción, baja de intensidad en la pausa y se detiene al ocultar la pestaña. Puedes apagarla independientemente de los efectos o ajustar su volumen en la pausa. El botón de sonido silencia todo. Las preferencias se conservan en `localStorage`.

### Instalarlo como aplicación (WebAPK)

El menú muestra **«Instalar en tu teléfono»** cuando Chrome ofrece la PWA. En uno o varios toques:

- Chrome genera y firma un paquete **WebAPK** en sus servidores de acuñación, por lo que se instala silenciosamente sin activar fuentes desconocidas. No hay archivo `.apk` descargado desde GitHub; es un requisito de seguridad.
- Consigue un icono normal, ventana independiente, entrada en *Aplicaciones*, acceso directo «Continuar turno» y modo offline gracias al service worker.
- En otros navegadores y iOS se muestran las instrucciones para «Añadir a pantalla de inicio».
- Para una distribución oficial en Google Play conviene empaquetar esta misma PWA como **Trusted Web Activity** (Bubblewrap/PWABuilder) con `assetlinks.json` en `.well-known/`. Ese signing te lo reserva tu cuenta; aquí queda preparada la parte web.

### Circuitos arcade y multitáctil

Cada planta tiene **12 sectores** unidos por un circuito procedural, con al menos dos accesos por sector y **2 o 3 atajos turquesa**. Las entradas desplazadas y las islas de muebles generan giros, rodeos y rutas alternativas. La escalera se coloca lejos del inicio según la distancia del grafo, no siempre en el mismo lado.

Antes de usar una planta, el generador recorre su geometría de colisión para verificar que los accesos y la escalera son alcanzables. Solo permite fuego en objetos con una posición de disparo segura y accesible. El primer foco siempre está a alcance desde una posición segura; los focos iniciales se distribuyen en sectores diferentes.

El mapa ampliado muestra paredes, obstáculos, accesos, atajos y salida, y pausa la partida mientras eliges la ruta. El primer intervalo de propagación es de **100 segundos** y baja gradualmente hasta **60 segundos**, dejando tiempo para explorar los circuitos.

El joystick, el extintor y el botón de calmar conservan un `pointerId` independiente cada uno. Puedes mantener el movimiento con un dedo, rociar con otro y calmar con un tercero sin que ninguno se interrumpa; soltar uno no afecta a los demás. Un toque perdido o la app en segundo plano libera solo su contacto. La pérdida de captura, cancelación o salida de la aplicación libera solo el contacto correspondiente, o ambos cuando la aplicación pierde el foco. Ya no hay una micro-pausa de movimiento al apagar ni reducción de velocidad al rociar.

---

## Características

- Escenarios **procedurales arcade**: circuitos conectados, 12 sectores con múltiples accesos, islas de mobiliario y atajos, conservando la estética de oficina.
- **3D isométrico real** con Three.js: luz cálida, sombras, diorama de oficina y **cámara cercana** que sigue a Momo anticipando su movimiento (vista general solo en el menú).
- **Indicadores en los bordes** que señalan los focos fuera de pantalla y la escalera abierta, más barra de vida sobre el foco objetivo.
- Control de **inclinación** del teléfono (con petición de permiso en iOS) además del joystick táctil.
- **Tocar para ir**: se toca un lugar, un vecino, una puerta, un mueble o un foco y el personaje llega solo, rodeando obstáculos, y lo usa. Junto a un foco se detiene a distancia segura.
- **Aventura por misiones** (`rules/quests.ts`, `rules/unlocks.ts`, `sites/acts/`): cada misión enseña una cosa y abre sus llaves; lo que aún no se abre no se dibuja. Con flecha, botón «Llévame» y premio. Las escenas propias (humo, flores, excavaciones, ataque al bosque, vereda que arde con la 33) viven en `engine/stage.ts`. Las partidas anteriores conservan todo abierto y pueden empezar la historia desde «Aventura». Hay seis actos; en el tercero, la Gasolinera y el Centro de datos se hacen en cualquier orden (`branch`), y en el quinto, la segunda vuelta de la Fundidora y el Laboratorio. Ahí los animales huyen y nada brota hasta aprender a esperarlos quieto y a sembrar hongos. El sexto va de la Reserva, donde nada se extrae y el gran fuego solo se contiene, a la Represa; forma a tres aprendices y termina con el walkie-talkie (botón bajo el marcador o tecla T): en una oleada o en un incendio de la Reserva, el equipo ayuda un minuto y descansa cinco.
- **Mi entrenamiento** (`rules/skills.ts`, `rules/trades.ts`): seis extintores de 20 niveles, dos mejoras generales de 40 y cinco oficios que enseñan los vecinos. Todo se paga con monedas; la pantalla, en Pausa, dice qué da el siguiente nivel, cuánto cuesta y quién lo enseña.
- **Acompañantes** (`companions.ts`): cualquier vecino que no esté de servicio sale a pasear y juega contigo; con él al lado, su confianza sube el doble.
- **Amistades** (`friends.ts`): dieciséis vecinos especiales regalan un recuerdo único tras conversar en tres días distintos. Los recuerdos se ponen en casa y traen trajes y personajes (Copihue, Bidón, Anya y la Capitana Raulí).
- **Fuego con shader propio**: llamas animadas con ruido procedural, lenguas que se desprenden, brillo aditivo, luz falsa en el suelo, humo, brasas, anillo de peligro con trazos en movimiento y marcas de quemado. Al propagarse, un arco de brasas vuela hasta el nuevo foco.
- **Agua con física**: chorro balístico que traza un arco hasta el foco, salpicaduras, vapor al impactar, ondas en el suelo y charcos brillantes que se evaporan.
- **Momo rediseñado y personalizable**: tres pieles (crema, gris, cacao) guardadas como preferencia. Sombreado toon con contorno, casco con cresta, uniforme y retroceso al apagar, parpadeo, alegría y susto; sombra circular propia que se mantiene sobre alfombras.
- **Lola y la naturaleza (Forestal)**: Lola pasea por el campamento, acompaña y va contando cosas de bichos, aves, peces y árboles; a veces hace parar para mirar algo de cerca. Anya hace lo mismo y además apaga, pero solo acompaña a Nickolai.
- **Un solo mapa** (104 × 180): el Forestal arriba y la Pradera abajo, igual de grandes. Se pasa andando por el puente de troncos, por el vado del este o por el oeste. En el código, `inMeadow(z)` dice en cuál se está. Para que tanto mapa no pese, `solidGrid.ts` mira solo los choques cercanos y `lighten.ts` deja de recorrer lo vacío o lo que no se ve.
- **Pradera y bosque antiguo**: la Pradera no tiene focos, con gente fotografiando el bosque. Al final, un aro de piedra abre el bosque antiguo: gigantes, un lago con tres ríos y seis momentos de diez minutos que siguen el reloj real (neblina, llovizna, viento, atardecer, luciérnagas y primavera).
- **Rincones de la Pradera**: al este, la carpa florida de Flora, la fogata con troncos tallados y el huerto; al oeste, los juegos. Pícnic a solas o en compañía, tenis, mirar nubes, pesca tranquila o competencia de un minuto, galería de arco de tres rondas y carrera de canoas. Con Lola o Anya, además, carrera de caracoles, vuelo de pájaros y salto de abejas.
- **Encargos de la Pradera**: Flora presta su pala para buscar las 19 tallas del Halo, en etapas de 3, 13 y 19 (el traje de madera de Momo), y pide llenar su huerto: se cambia el extintor por pala y maceta, se sigue a la abeja Zumba hasta las flores y se replantan (tres clases; al acabar desbloquean a Flora). Encino, el guardabosques, pide mirar un foco que la lluvia apaga sola. El código está en `src/game/trail*.ts`, `src/game/furniture/haloStatues.ts` y `src/game/arcade/`; el avance se guarda en `raton-bombero:trail:v1`.
- **Forestal ampliado**: mapa de 104×90 con arroyos que se unen al río. Arriba, el viñedo de Parra (una botella por 30 puntos o por ayudar en la vendimia); a la derecha, frutales que se riegan y dan fruta; abajo, la cocina, las mesas largas y los peques; abajo a la derecha, la huerta con su minijuego. Las canastas, los sándwiches y el vino se dejan en los manteles y se quedan ahí hasta terminar el pícnic (no se guardan al cerrar el juego). El código está en `src/game/land*.ts`, `campLands.ts`, `lodgeLevel.ts` y `larder.ts`.
- **Cabaña de Nickolai y juegos de decoración**: junto al viñedo vive Felipito, el halcón de Chicureo. Los muebles con juego dentro (percha, mesa de ping-pong, mesita de té, ruleta, tragaperras) están en `playables.ts`: basta con ponerlos en un mapa para que se pueda jugar. Los gestos al hablar salen de `expression.ts` y la charla extra, de `chatter.ts`.
- **Gasolinera** (52 × 40): mapa de trabajo con fuegos B, C y A mezclados. En calma se da la ronda: seis descuidos distintos cada vez, y cada uno corregido quita un foco de la oleada siguiente. Durante la oleada, la parada de emergencia corta los surtidores y el derrame se frena con arena; el extintor se cambia en los puestos repartidos o con el bombero. Al final hay resumen y una lección. Todo lo propio está en `src/game/sites/`: `index.ts` reúne la ficha de cada mapa y `siteLife.ts` lleva riesgos, derrame y corte.
  - Cinco minijuegos: carga justa, contén el derrame, descarga segura, lavado de autos y cambio de rueda. Se abren en su mueble o hablando con Bidón y Chispita, y pagan tapas de gasolina. Con medalla en los cinco se consigue a Chispita como personaje.
- **Cocina** (44 × 32): el restaurante LomitosAlpaso, con fuegos K, A, B y C. Misma ronda de riesgos. Durante la oleada las sartenes humean antes de prender: se tapan con una tapa del colgador o se corta el gas de toda la cocina.
  - **¡Comedor lleno!** (cocina frenética): campaña de ocho cocinas con tres estrellas cada una; una estrella abre la siguiente. Trucos: curvas, olas, apagón, cintas, hielo, mesón que se mueve y platos que lavar. Las cocinas, recetas y pagos están en `src/game/arcade/kitchens.ts`; el paisaje, en `kitchenScenes.ts`.
  - Cinco minijuegos: tapa la sartén, hora punta, campana reluciente, pizza al vuelo y bandeja en equilibrio. Pagan gorros de chef y, con medalla en los cinco, se consigue a Canela. También se puede cortar verduras, armar el sándwich gigante y preparar café.
- **Centro de datos** (48 × 36): la sala de Nube Oscura, con fuegos C, B y A. Los servidores van en cuatro filas de colores. Mientras una fila tenga corriente, lo apagado vuelve a prender y el calor pasa al armario vecino: se corta su interruptor, del mismo color. Cortar una fila sana quita puntos.
- **Trabajo de campo (Forestal)**: Lola o Anya encargan un álbum de quince aves (etapas en 5, 10 y 15; al completarlo, el Disfraz de Ave de Momo): se corre hasta el avistamiento, se frena para no espantarla y se hace la foto con la cámara. Caléndula, la rescatista, pide ayuda para llevar bichitos protegidos en una camilla enorme sin tambalear. En los hormigueros se atrapan hormigas en primera persona. El código está en `src/game/rules/fieldwork.ts`, `fieldLines.ts` y `arcade/{ants,photo}.ts`; el avance se guarda en `raton-bombero:field:v1`.
- **Giroscopio**: en Ajustes → Controles se activa para mirar moviendo el teléfono en las vistas en primera persona. La señal se suaviza para que la imagen no tiemble (`gyro.ts`).
- **Música**: 21 canciones con introducción, estrofas, estribillo con coro, puente o solo y final. Se escriben en `src/game/audio/bandSongs.ts` y qué suena en cada lugar se decide en `musicPlan.ts`; cada lugar tiene su ritmo y sus instrumentos (`townBand.ts`, con temas en `townSongs.ts`), y lo contemplativo queda para lo silvestre (`calmBand.ts`). Suenan con instrumentos grabados (`public/audio`, `samples.ts`), que se bajan cuando hacen falta; sin conexión entra el sintetizador de siempre. Grabaciones con licencia CC BY 3.0: piano Salamander Grand Piano, de Alexander Holm (vía Tone.js), y el resto FluidR3 GM, de Frank Wen (vía midi-js-soundfonts); recortadas y con el volumen igualado. Todo está en `CREDITOS.md`.
- **Control de cada minijuego**: en Ajustes → Controles, por grupos (mirar, mover y tocar). Se elige arrastrar, tocar los lados, inclinar o giroscopio, según el juego. Las fichas están en `src/game/input/gameControls.ts`.
- **Música por zona**: además del tema principal y el del bosque, praderas (andina), bosque antiguo, pisos 11 a 20 y pisos 21 a 30. Se sintetiza en `src/game/audio/zoneMusic.ts`.
- **Nube Oscura**: la trama de la empresa dueña del edificio se cuenta en los diálogos, el tablón de normas, los correos y la sala de juntas (`src/game/dialogue/nubeLore.ts`).
- **Interacción por objetos** (`src/game/rules/interact.ts`): el botón de cambio elige con qué objeto o vecino; si ese objeto ofrece varias cosas, un diálogo pregunta cuál. Quien ofrece algo solo declara la acción y su dueño (`owner`); `gatherThings` las junta. Los textos están en `src/game/dialogue/interactText.ts`.
- **Degustación** (`src/game/arcade/tasting.ts`): al acabar café, matcha, sopa o sándwich, el personaje lo prueba en primer plano y opina según la nota. Las frases están en `tastingLines.ts`.
- **Choques entre personajes** (`src/game/actors/bodies.ts`): se resbala alrededor de los vecinos; si se insiste, se apartan. Calmar es una pulsación y cambiar de extintor, un instante (`src/game/actors/gestures.ts`): los gestos se ven mientras se sigue jugando.
- **Dormir**: en cualquier cama o al acampar, el personaje se tumba, cambia la luz y se levanta solo (`NAP` y `bedSpot` en `officeLife.ts`).
- **Frutas**: `treeFruit` (`landFurniture.ts`) decide la fruta de cada árbol, y la usan tanto el dibujo como lo que cae al regarlo.
- **Mochila**: en los mapas especiales, junto a la pausa (tecla I). Reúne el bolsillo, los emblemas, las colecciones y las medallas (`BackpackModal.tsx`).
- **Mapa del Forestal**: se acerca con dos dedos, rueda o botones, y se arrastra (`MapView.tsx`). En teléfono (hasta 640 px de ancho o 480 de alto) el plano ocupa la pantalla y las misiones, los filtros y el clima van en una hoja que se despliega desde abajo; ahí se acerca con dos dedos.
- **Vistas**: en Ajustes → Vista se elige isométrica (la principal), sobre el hombro, 1.ª o 3.ª persona. Lo que tapa al personaje se vuelve translúcido. El código está en `src/game/render/viewCam.ts` y `seeThrough.ts`; la elección se guarda en `raton-bombero:view:v1`.
- **Dirección gráfica**: cámara, medidas, modelos, paleta y luces, listos para reutilizar, en `DirecionGrafica.md`.
- **Conejitos por rescatar**: deambulan asustados o aguardan en su puesto, con signo de alarma; al calmarse recalculan su ruta con pathfinding exacto hacia la escalera y se conservan en el guardado.
- **Oficina ambientada**: lámparas cálidas, cuadros, rincones de café y estanterías; las islas de muebles orientan las rutas y marcan el ritmo.
- **Agua en burbujas**: el rociado no usa ningún ruido. Son burbujas sintetizadas como en la realidad (un tono puro cuyo tono sube al cerrarse), suavizadas con un filtro y un eco corto. Al apagar suena un "fwump" grave con tres burbujas. Tono especial al rescatar.
- **Decoración anclada**: los cuadros solo se cuelgan sobre segmentos de pared reales (nunca en una entrada) y lámparas y muebles de esquina son mobiliario con colisión validado por el generador; el cartel de SALIDA tiene su soporte con patas.
- **Fotos reales en el menú**: la tarjeta de portada y el selector de pelaje muestran un render del modelo 3D de Momo de cada color, tal como se ve en el juego.
- **Menú de controles**: reasigna Acción 1 y Acción 2, activa/desactiva el joystick táctil, cámbialo de lado y comprueba si hay un mando conectado.
- Jugo visual: sacudida de cámara, zoom de impacto, popups de puntos, vibración háptica y parpadeo rojo al acercarte al fuego, sin congelar el movimiento.
- Música original y efectos sintetizados con Web Audio: rociado, chispas, alarma y fanfarrias.
- Estados completos: pantalla de inicio, pausa, "piso despejado", fin de turno, reinicio instantáneo y tabla de récords.
- Interfaz responsive, tipografía y componentes propios, minimapa de la planta y HUD para móvil/escritorio.
- **Rendimiento para 60 fps**: toda la oficina se hornea en un único mesh con colores por vértice, llamas/brillos/decals instanciados (3 draw calls para todos los efectos), partículas por GPU, carteles en un único atlas y resolución adaptativa según los FPS. ≈40 draw calls en escritorio y ≈30 en móvil.
- **Diseño responsive para móvil vertical**: HUD compacto, joystick y botón grandes, márgenes de *safe area* (notch) y cámara ajustada a pantallas verticales.

---

## Desarrollo

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto `http://localhost:5173`).

```bash
npm run build     # genera dist/ (archivo único + imágenes públicas)
npm run preview   # sirve la build localmente
```

Stack: **React 19 + TypeScript + Vite + Tailwind CSS 4 + Three.js**.

### Pruebas

```bash
npx tsc --noEmit
npm test          # todas las pruebas de lógica (Vitest)
npx playwright install --with-deps chromium
npx playwright test
npm run build
```

Las pruebas de lógica verifican 300 semillas de mapas, conectividad, posiciones de disparo dentro del alcance corto, rutas de rescate de los conejitos, determinismo, paredes y transacciones IndexedDB con `fake-indexeddb`. Las de navegador usan Chromium en escritorio y un perfil vertical iPhone 13: apagar fuegos, guardar, recargar, continuar, cambiar de planta, game over, música y gotas de agua medidas con un analizador de espectro real, alcance del chorro, botón CALMAR que aparece y desaparece según la proximidad, tres dedos simultáneos por CDP, preferencias de piel/música y metadatos PWA.

El perfil móvil es una emulación: conviene verificar también sensores, audio y rendimiento en un teléfono físico. Los resultados y capturas de pruebas se excluyen de Git.

---

## Estructura

La guía completa, con las reglas y dónde poner cada cosa nueva, está en [ARQUITECTURA.md](ARQUITECTURA.md).

```
src/
  App.tsx                  # estados de la partida y composición de la interfaz
  components/              # hud/, map/, screens/, settings/ y ui/
  hooks/                   # guardado, retratos y pantalla completa
  styles/                  # estilos por pantalla; index.css los reúne
  game/
    engine/                # motor: el bucle y un archivo por sistema
    rules/                 # reglas y progreso, sin dibujo
    actors/                # personajes, animales, ropa y gestos
    world/                 # mapas, generación, terreno y clima
    sites/                 # contenido de cada zona
    furniture/             # muebles y objetos
    arcade/                # minijuegos
    tower/                 # Edificio X
    dialogue/              # textos y voces
    render/ look/          # Three.js, efectos, cámara y acabados
    audio/ input/ save/    # sonido, controles y guardado
  pwa.ts                   # manifest, instalación y estado sin conexión
tests/                     # pruebas de lógica, de arquitectura y de navegador
public/                    # manifest, service worker, iconos, audio y capturas
deploy.sh                  # publicación en GitHub Pages
```

---

## Privacidad

No hay backend ni analítica: todo ocurre en el navegador. La partida activa se guarda en IndexedDB; los récords, sonido, música, piel elegida y preferencia de inclinación se guardan en `localStorage`. El service worker (sin recolección de datos) solo habilita la instalación/offline. No se envían a un servidor. El único recurso externo son las tipografías de Google Fonts (con fallback local si no cargan).

---

Hecho con cariño (y mucho humo) para **CoipoNorte**. Tecnología libre, oficinas de los 70 y una vizcacha con casco.
