# Instrucciones para la IA

## Versionado

- El proyecto usa versionado clásico `MAYOR.MENOR.PARACHE` (por ejemplo `0.0.1`).
- La versión vive en el archivo `Version` en la raíz del proyecto. Contiene solo el número y un salto de línea, sin extensión.
- Al publicar un cambio con `bash deploy.sh`, actualiza el archivo `Version` antes de compilar (o avisa al usuario si no se cambió).
- Cómo subir los contadores:
  - `PARACHE` (+1): correcciones de errores y ajustes pequeños que no cambian funciones.
  - `MENOR` (+1, y `PARACHE` vuelve a 0): funciones nuevas o cambios visibles de comportamiento.
  - `MAYOR` (+1, y `MENOR` y `PARACHE` vuelven a 0): cambios grandes o incompatibles (por ejemplo, perder partidas guardadas).
- Mientras el juego no esté publicado oficialmente, se usa la serie `0.x.y`.
- Si dudas entre dos niveles, elige el menor que describa el cambio.

## Publicación

- Cada cambio que el usuario pida ver debe publicarse con `bash deploy.sh`.
- Responder en español, breve y directo.

## Arquitectura

- Antes de añadir o mover código, seguir `ARQUITECTURA.md` (capas, carpetas y dónde va cada cosa).
- Al terminar, pasar `npx vitest run tests/architecture.test.ts`. Los topes de tamaño solo pueden bajar.
