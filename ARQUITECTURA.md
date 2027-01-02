# Arquitectura

Cómo está ordenado el proyecto, dónde va cada cosa y qué reglas lo mantienen así. `tests/architecture.test.ts` vigila las reglas.

## Capas

```
App.tsx · components/ · hooks/     interfaz (React)
            │  órdenes ↓    ↑ HudState y avisos
        game/engine/               motor: el bucle y sus sistemas
            │
 rules · world · actors · furniture · sites · arcade · tower · dialogue
            │
   render · look · audio · input · save
```

1. La interfaz usa el motor; el juego nunca importa de `components/`, `hooks/` ni React.
2. Solo la interfaz crea el motor. Lo demás de `game/` puede usar sus **tipos** (`import type`), nunca su código.
3. No hay ciclos de importación. Lo que comparten mapas y modelos va en archivos hoja: `world/variants.ts`, `world/trails.ts`, `world/levelTypes.ts`.
4. Ningún archivo nuevo pasa de 900 líneas. Los que ya eran mayores solo pueden bajar.
5. Las claves de guardado (`raton-bombero:*`, `patitas-*`) no se renombran: borrarían partidas.

## Carpetas de `src/game`

| Carpeta | Qué hay |
| --- | --- |
| `engine/` | El motor y sus sistemas, uno por archivo |
| `rules/` | Reglas y progreso sin dibujo: brigada, amistades, curso, casa, emblemas, encargos |
| `actors/` | Personajes, animales, ropa, gestos y sus modelos |
| `world/` | Mapas, generación de niveles, terreno, clima, rutas |
| `sites/` | Contenido de cada zona de trabajo: gente, locales, cuidados |
| `furniture/` | Dibujo de muebles y objetos |
| `arcade/` | Minijuegos (clases `Arcade`) |
| `tower/` | Edificio X: pisos, plantilla y vida de oficina |
| `dialogue/` | Textos y voces |
| `render/` | Herramientas de Three.js, efectos, cámara, cinemáticas |
| `look/` | Acabados y materiales |
| `audio/` | Sonido, instrumentos y canciones |
| `input/` | Teclado, mando, giroscopio y tocar para ir |
| `save/` | Guardado: `localStorage` e IndexedDB |

`src/components` se divide en `hud/`, `map/`, `screens/`, `settings/` y `ui/` (piezas comunes). Los estilos están en `src/styles/`; `index.css` solo los reúne, y su orden importa.

## El motor

`engine/index.ts` guarda el estado común, arranca, dibuja y lleva el bucle. Cada tarea es un **sistema**: una clase que extiende `System`, con su propio estado, y que llega a lo demás por `this.g`.

```ts
export class Course extends System {
  private lessonWait = 0;                       // estado suyo
  updateLesson(dt: number) { /* … */ this.g.report.emitHud(); }  // habla con otro sistema
}
```

| Sistema | Archivo | Tarea |
| --- | --- | --- |
| `training` | `training.ts` | Academia de extintores: salas, Profesor Mara, rescates y caídas. |
| `touch` | `touchWalk.ts` | Tocar para ir: destino, vecino, foco o puerta elegidos con el dedo. |
| `holster` | `holster.ts` | Extintores a mano: soporte del piso, cambio con su gesto y Tipo X. |
| `pocketPet` | `pocketPet.ts` | MiPudu en la mochila: vive mientras se juega, avisa y se abre donde sea. |
| `treats` | `treats.ts` | Golosinas escondidas del Edificio X. |
| `course` | `course.ts` | Misiones de la Aventura: cuál toca, a dónde llevar y su premio. |
| `missions` | `missions.ts` | Misiones de la brigada, mejoras de equipo y expediciones. |
| `games` | `gameHall.ts` | Minijuegos: elegirlos, abrirlos, jugarlos y cobrar. |
| `cares` | `zoneCare.ts` | Cuidados de cada zona, encargos, viento, derrames y repartos. |
| `shows` | `shows.ts` | Escenas: cuentos, momentos, gags y finales de capítulo. |
| `reserve` | `reserveBlaze.ts` | El gran incendio de la Reserva. |
| `company` | `companions.ts` | Quien acompaña: paseos, juegos con cualquier vecino, ayudantes y Lola, Anya o Nickolai. |
| `seats` | `seatsAndMeals.ts` | Sentarse, comer, ser atendido y los gestos con las manos. |
| `roads` | `roads.ts` | Vehículos: subirse, pasear y el tránsito de la calle. |
| `talk` | `dialogues.ts` | Ventana de diálogo: páginas, voz, opciones y encuadre. |
| `chats` | `conversations.ts` | Qué dice y qué ofrece cada vecino al hablarle. |
| `shops` | `shops.ts` | Tiendas: emblemas, monedas, muebles y ropa. |
| `homes` | `homeKeeper.ts` | La casa propia: arreglarla, comprar y decorar. |
| `waves` | `waves.ts` | Control de focos de cada zona: oleadas, ayudantes y mejoras. |
| `firefight` | `firefight.ts` | El fuego: nace, se propaga, quema y se apaga. |
| `debug` | `debugTools.ts` | Atajos para probar. No se usan al jugar. |
| `world` | `worldBuilder.ts` | Monta y desmonta el nivel, sus letreros y estaciones. |
| `scenery` | `scenery.ts` | Lo fijo del mapa: matas, asiento en la ladera y recorte a lo lejos. |
| `play` | `activityInput.ts` | Dedo, ratón y sensor hacia el minijuego o rato libre abierto. |
| `welcome` | `welcome.ts` | La bienvenida de cada zona la primera vez. |
| `calm` | `calming.ts` | Sacar del pánico, dejar a salvo y despedir a quien se va. |
| `camping` | `campKeeper.ts` | Con qué cuenta cada actividad del campamento y qué pasa mientras dura. |
| `mishaps` | `mishaps.ts` | Descuidos de Nube Oscura: nacen, avisan y crecen. |
| `nature` | `natureBooks.ts` | Álbum de animales, herbario y lo que enseña Flora. |
| `gestures` | `canvasGestures.ts` | Gestos sobre el lienzo: pellizcar, tocar, arrastrar e inclinar el teléfono. |
| `shaders` | `shaderWarmth.ts` | Sombreadores: prepararlos tras el telón y guardarlos entre mapas. |
| `stroll` | `natureStroll.ts` | Paseo con quien sabe de naturaleza: comenta y hace parar a mirar. |
| `backdrop` | `menuBackdrop.ts` | El mundo que se ve detrás del menú. |
| `hints` | `hints.ts` | Pistas a quien se atasca e ideas de qué hacer cerca. |
| `rubble` | `rubble.ts` | Escombros del Edificio: se amontonan y se apartan. |
| `way` | `waymark.ts` | Sitio marcado en el mapa y el camino hasta él. |
| `rooms` | `roomBuilder.ts` | Interiores: paredes, ventanas, pisos, salas y escalera. |
| `terrain` | `terrain.ts` | Exteriores: suelo, costa, río y vida silvestre. |
| `marks` | `screenMarks.ts` | Lo que se pinta sobre la escena: flechas, avisos y globos. |
| `camera3d` | `cameraWork.ts` | La cámara: encuadre, giro y seguimiento. |
| `photos` | `photoMode.ts` | Cámara Polaroid, poses y álbum. |
| `people` | `townsfolk.ts` | Vecinos: aparecen, pasean, trabajan y conversan entre ellos. |
| `tower` | `towerLife.ts` | Vida del Edificio X en calma, con Buu y Nimbo. |
| `tunes` | `tunes.ts` | Avisa a la música de dónde se está. |
| `auto` | `oneTouch.ts` | Modo Tocar: un toque busca el extintor, apaga o usa. |
| `air` | `wildAir.ts` | Aves de paso, techo de copas y voces de la Reserva. |
| `triumph` | `triumph.ts` | Celebraciones, lugares descubiertos y viajes permitidos. |
| `aid` | `fireAid.ts` | Extintor que sale de un agujero y vecinos que apagan lo olvidado. |
| `bus` | `busRide.ts` | Subirse al bus y bajarse, a la vista. |
| `roadside` | `roadside.ts` | Autos que tiran basura por la ventana, y recogerla. |
| `dump` | `dumpLife.ts` | Basural: basura sin fin, ratas en las torres, moscas y baratas. |
| `prompts` | `interactions.ts` | Qué se puede hacer aquí y el botón de acción. |
| `motion` | `heroMotion.ts` | El cuerpo de quien juega: andar, saltar, trepar y animarse. |
| `controls` | `inputControls.ts` | Teclado, mando y pantalla convertidos en intención. |
| `trips` | `trips.ts` | Ir de un sitio a otro: Metro, bus, edificios, visitas y simulacros. |
| `arrivals` | `arrivals.ts` | Presentar una estación: de la calle a la puerta, y de ahí a la sala. |
| `duels` | `duels.ts` | Desafíos contra Nickolai. |
| `light` | `skyAndLight.ts` | Cielo, hora, clima y luces. |
| `saves` | `runSaves.ts` | Guardar y recuperar la partida. |
| `report` | `hudReport.ts` | Resume la partida para la interfaz. |

Con `?debug`, `window.__engine` muestra el motor y sus sistemas como un solo objeto (`flatView.ts`); lo usan las pruebas de navegador.

## Dónde poner algo nuevo

- **Un minijuego**: clase en `arcade/`, y su registro en `arcade/index.ts`.
- **Un mueble o adorno**: dibujo en `furniture/`, tipo en `world/levelTypes.ts` y nombre en `world/level.ts`, y a la venta en `rules/home.ts`.
- **Un traje**: `actors/wardrobe.ts`; si tiene volumen, `actors/suitFlair.ts`.
- **Un personaje jugable**: `actors/hero.ts`.
- **Un vecino o un local**: `sites/`.
- **Un tipo de nivel o de mueble**: `world/levelTypes.ts`; choques y rutas, `world/levelShape.ts`. `world/level.ts` solo genera los pisos de la torre.
- **Un rato al aire libre**: el punto y sus tipos en `rules/campSpots.ts`; cómo se juega, en `rules/campActivities.ts`; fogata, pesca y arco tienen archivo propio (`campRoast.ts`, `campFishing.ts`, `campBow.ts`) y comparten `campCore.ts`.
- **Una misión de la historia**: una línea en `sites/acts/actN.ts` (qué pide, qué abre, a dónde lleva). Si pide algo que aún no se avisa, `course.note({ kind })` donde ocurre. Las que llevan `branch` seguidas son ramas: se hacen en cualquier orden y manda la de la zona en que se está. Al añadirla, apuntarla en `ADDED` (o en `LATER`, si va al final) y subir `EDITION` (`save/actsSave.ts`): así nadie vuelve atrás.
- **Una escena de la historia** (algo que una misión pone en el mapa o que alguien dice solo entonces): `engine/stage.ts`; las del acto 5 (animales con miedo, pared que se mueve, carpas y ronda), en `engine/ashStage.ts`, y las mesas donde se clasifican o reparan piezas, en `engine/bench.ts`; las del acto 6 (claros, aprendices y walkie-talkie), en `engine/rootStage.ts`; los fuegos que no se ganan, sino que se aguantan, en `SIEGES` de `engine/stage.ts`; sus textos, en `dialogue/actLines.ts`, `cityLines.ts`, `ashLines.ts` y `rootLines.ts`; qué vecino dice qué en cada misión, en `dialogue/scenes.ts`; los puntos que se recogen, plantan o excavan, en su acto, reunidos en `sites/acts/spots.ts`.
- **Una mejora o su precio**: `rules/skills.ts` (niveles, efectos y precios juntos). Qué vecino enseña cada oficio, `rules/trades.ts`. Lo que pide cada acto se comprueba en `tests/economy.test.ts`.
- **A qué juega un vecino que acompaña**: su carta (`SITE_OFFERS`) o, en el campo, `LAND_PLAYS` en `dialogue/companyLines.ts`.
- **Algo que se abre con la historia**: su llave en `rules/unlocks.ts` y, en la misma lista, qué opciones la piden. Los diálogos y las acciones se filtran solos; en la interfaz, `has("llave")`. Lo cerrado no se dibuja.
- **Algo de la aplicación que no es pantalla** (sonido, sensores, atajos de teclado): un gancho en `src/hooks/`.
- **Una mecánica**: primero la regla, sin Three.js y con prueba, en `rules/`; después el sistema que la conecta, en `engine/`.
- **Un cambio de escena o de pantalla**: siempre tras el telón (`render/veil.ts`), que tiene cinco formas: `curtain` al llegar a un lugar, `iris` en puertas, `wipe` en minijuegos, `fade` entre pantallas y `act` al empezar un acto. En el motor, `veil.cover`; en la interfaz, `hooks/useScene.ts`. Lo que se retira sin telón se desvanece con `useLinger` o `usePeel` (`components/ui/peel.ts`).
- **Un acto de la Aventura**: su tarjeta en `dialogue/acts.ts` y su dibujo en `render/actArt.ts`.
- **Una pantalla**: `components/screens/` y su estilo en `styles/`.
