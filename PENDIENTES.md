# Raton-Bombero: Sistema de Extintores — Pendientes

## Hecho ✅

- Carpeta `doc/` con `README.md` completo (tipos, coberturas, colores, generación por habitación, teclas, sin barra de cargas).
- `PENDIENTES.md` actualizado con estado real.
- `src/game/extinguishers.ts` — tipos `ExtinguisherType | FireType`, coberturas `EXTINGUISHER_COVERS`, `FIRE_COVERS`, `FIRE_VISUALS`, `EXTINGUISHER_VISUALS`, utilidades: `idealExtinguisherForFireType`, `nextExtinguisher`, `canExtinguish`, `fireTypeForFurnitureKind`, `parseFireType`, `parseExtinguisherType`.
- `src/game/level.ts` — `SpawnPoint.fireType`, asignación por mueble/variant (`fireTypeForFurnitureKind`), generación `extinguisherStations` por habitación con clase ideal, `GENERATOR_VERSION = 7` para invalidar guardados incompatibles.
- `src/game/controls.ts` — `switchExtinguisher: "KeyB"` en `ControlBindings` / `DEFAULT_CONTROLS` con fallback al cargar storage.
- `src/game/engine.ts` — combate con `canExtinguish(target.fireType, this.extinguisher)`; HP no baja si el extintor es incorrecto; aviso throttled (`lastWrongExtinguisherAt`); badges de clase sobre fuego en overlay; estaciones 3D `buildExtinguisherStations()` con colores reales; `cycleExtinguisher()`/public API; `setExtinguisher(type)`; guardado/restaurado de `extinguisher`; gamepad `LB` cambio.
- `src/game/rat.ts` — `setExtinguisher(type)` que recolorea cuerpo y banda del tanque usando `EXTINGUISHER_VISUALS` (colores exactos por tipo).
- `src/components/GameHud.tsx` — chip con extintor actual (`hud.extinguisher`) y botón `ExtinguisherIcon`; letras sobre fuego en overlay DOM (`fireBadges`); minimap con puntos por estación y letra de clase `FIRE_VISUALS`; hint de aviso erróneo (`FUEGO ${type}: CAMBIA DE EXTINTOR (B)`).
- `src/components/TouchControls.tsx` — botón circular secundario junto a rociar (`onCycleExtinguisher`) para cambiar extintor.
- `src/components/ControlsMenu.tsx` — entrada remapeable `switchExtinguisher` con default `KeyB`; label dinámico en hints.
- `tests/extinguishers.test.ts` — 300 seeded floors garantizan estación ideal por habitación; cobertura correcta; clasificación por mueble.
- Build `npm run build` verde.

## Pendientes / en progreso

- ~~Documentar clases y coberturas~~ ✅ (doc/README.md).
- ~~Tests de cobertura~~ ✅ (tests/extinguishers.test.ts, 11 tests pasando).
- ~~Compilación TypeScript~~ ✅ (`npx tsc --noEmit` sin errores).
- ~~Build Vite~~ ✅ (`npm run build` exitoso).

## Lista pendiente antigua (archivado)

- Barra de cargas / recarga: el sistema **no usa** barra de cargas ni recarga; decide el HP el tipo escogido.
- Tecla fija `KeyB`: ahora es remapeable con default `KeyB` y compatibilidad al cargar controles guardados.
- Código `any` en `fireTypeFromSpawn`: reemplazado por `fireTypeForFurnitureKind(kind, variant)` tipado.

## Próximo paso opcional

- Probar en dispositivo real móvil (retrato) el HUD, el joystick y el minimapa; el CSS de retrato y los insets de cámara están en código, pero no hay verificación visual en navegador en este entorno.
- Añadir tutorial visual en pantalla inicial sobre la tecla B y las letras sobre el fuego.