# Raton-Bombero: Sistema de Extintores

## Tipos de fuego y extintores

| Clase | Fuego | Extintor | Colores |
|------|-------|----------|---------|
| **A** | Madera, papel, tela | `A` | Rojo cuerpo (`#c1272d`), banda blanca |
| **B** | Líquidos inflamables (gasolina, solventes) | `B` | Rojo cuerpo espuma (`#c1272d`), banda espuma rosa (`#ffe0b2`) |
| **ABC** | Madera, líquidos, electricidad | `ABC` | Rojo cuerpo, banda azul (`#2456a6`) |
| **BC** | Líquidos, electricidad | `BC` | Rojo oscuro (`#a51f26`), banda negra (`#1b1b1d`) |
| **D** | Metales combustibles | `D` | Verde oliva (`#8a9a2b`), banda gris oscuro metalico (`#3b3832`, polvo metalico oscuro) |
| **K** | Aceites y grasas vegetales | `K` | Negro mate (`#232326`), banda negro mate profundo (`#17171a`) |

## Coberturas (`canExtinguish`)

- `A` apaga solo **A**.
- `B` (espuma) apaga **B** (fuegos de líquidos).
- `ABC` apaga **A, B, C**.
- `BC` apaga **B, C** (no A).
- `D` apaga solo **D**.
- `K` apaga solo **K**.

> `idealExtinguisherForFireType`: A→A, **B→B**, C→BC, D→D, K→K. ABC es válido pero **no ideal** (deja polvo blanco, sin bonus). Cada piso reparte los 6 tipos de extintor (A, B, ABC, BC, D, K) en 6 salas distintas elegidas de forma semialeatoria.

> **Advertencia de extintor equivocado**: Si se usa extintor **A** (agua) sobre fuego **B** (líquidos/espuma), **no apaga el fuego y esparce el combustible**, aumentando el riesgo (panic, spreadRemaining) y dejando residuo. El sistema evita reducir HP, pero muestra aviso throttled y el fuego se propaga. Otros extintores incorrectos solo no apagan y muestran aviso, sin propagación adicional.

## Generación por habitación

Cada sala tiene `SpawnPoint` con `fireType` asignado según el mueble:

| Mueble | Variante | Fuego |
|--------|----------|-------|
| desk / table / sofa / shelf | cualquier | **A** |
| printer / rack | - | **C** |
| counter / fridge | - | **K** |
| cabinet | 3 (polvo metálico) | **D** |
| cabinet | resto | **A** |
| cart | < 2 | **B** |
| cart | ≥ 2 | **D** |

- `GENERATOR_VERSION` subido a `14` (guardados antiguos invalidados automáticamente).
- Cada piso tiene 12 habitaciones (mapa 4x3) y coloca 6 estaciones decorativas (`extinguisherStations`): una de cada tipo (A, B, ABC, BC, D, K), siempre en 6 habitaciones distintas elegidas de forma semialeatoria. Nunca hay más de 1 estación por habitación. Se ubica solo en la esquina superior visible desde la cámara isométrica o en la pared izquierda/derecha junto a esa esquina, fuera del muro, con un cartel de su letra y colores característicos. No se coloca mobiliario, adorno ni cuadro cerca. No tienen collider ni pickup: Momo porta todos los tipos y cambia con la tecla secundaria `B`.

## Tecla secundaria `B`

- Cambia el extintor en orden: `A → B → ABC → BC → D → K → A`.
- Es remapeable en el menú de controles (`switchExtinguisher`, default `KeyB`).
- El botón táctil secundario junto a rociar también cambia el tipo.
- En mandos, `LB` cumple la misma función.
- Si el extintor es incorrecto **no se reduce el HP**, solo aparece aviso con límite de tiempo.
- El color del tanque de Momo cambia al tipo actual (`setExtinguisher` en `src/game/rat.ts`).

## Visuales

- Letra sobre cada fuego (`FIRE_VISUALS`): fondo y color de texto por clase.
- Estaciones 3D con cuerpo y banda fieles (`EXTINGUISHER_VISUALS`).
- Chip HUD con el tipo actual y nombre del extintor.
- Botón táctil circular para cambiar extintor.

## Archivos nuevos / modificados

- `src/game/extinguishers.ts` — tipos, coberturas, colores, utilidades (`idealExtinguisherForFireType`, `nextExtinguisher`, `canExtinguish`, `fireTypeForFurnitureKind`).
- `src/game/level.ts` — `fireType` en `SpawnPoint`, generación `extinguisherStations`, `GENERATOR_VERSION = 7`, `fireTypeForFurnitureKind`.
- `src/game/controls.ts` — `switchExtinguisher: "KeyB"` en `ControlBindings` y `DEFAULT_CONTROLS`.
- `src/game/engine.ts` — combate con `canExtinguish(target.fireType, extinguisher)`, no baja HP si es incorrecto, aviso throttled, badges de clase sobre fuego, estaciones 3D `buildExtinguisherStations()`, `cycleExtinguisher()`/public API.
- `src/game/rat.ts` — `setExtinguisher(type)` que recolorea cuerpo y banda del tanque según `EXTINGUISHER_VISUALS`.
- `src/components/GameHud.tsx` — chip de extintor, letras sobre fuego en minimapa y overlay, hint de aviso erróneo.
- `src/components/TouchControls.tsx` — botón secundario para cambiar extintor.
- `src/components/ControlsMenu.tsx` — entrada remapeable para `switchExtinguisher`.
- `doc/README.md` — esta documentación.
- `PENDIENTES.md` — pendientes actualizados.
- `tests/extinguishers.test.ts` — seeded floors garantizan los 6 tipos en 6 salas distintas, máximo 1 estación por habitación, reparto semialeatorio y posición correcta.

## Sin barra de cargas ni recarga

El sistema **no usa** barra de cargas ni sistema de recarga. Lo que decide si un foco se apaga es el tipo de extintor elegido. Cada piso muestra los 6 tipos de extintor en 6 salas distintas; el jugador debe buscar el adecuado.

## Despliegue en GitHub Pages (subpath `/LExtintor/`)

**Problema:** Al desplegar en `https://coiponorte.github.io/LExtintor/`, el sitio se visualizaba como fondo negro en vez del juego.

**Causa:** Vite no tenía configurado `base` para el subpath, y el script tag usaba ruta absoluta `/src/main.tsx` en lugar de relativa.

**Solución:**
1. Agregado `base: "/LExtintor/"` a `vite.config.ts`.
2. Cambiado script src en `index.html` de `/src/main.tsx` a `src/main.tsx` (ruta relativa).
3. `npm run build` y `bash deploy.sh` generan la build correcta.

Ahora el juego carga correctamente en la URL de publicación.

## Últimas correcciones aplicadas

- **Sin franjas negras en minimap**: `buildSigns()` vacío - removed 3D room name plates
- **Extintores máx 2 por habitación**: Colocados solo en esquinas exteriores, correlacionados con focos
- **Extintores en paredes/esquinas**: Filtrado de paredes exteriores - sin pasillos interiores
- **Carteles USO más grandes**: Ahora muestran tipo de extintor + nombre de fuego debajo
- **HUD más delgado**: Reducción de padding y gaps en `GameHud.tsx`
- **Modal de cambio de extintor arriba**: Offset y aumentado para no tapar la vista
- **Compilación y despliegue**: TypeScript limpio, build exitoso, deployed a gh-pages

Para ver el historial completo revisa `PENDIENTES.md`.

