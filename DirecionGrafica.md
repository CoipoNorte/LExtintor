# Dirección gráfica · Patitas al Rescate

Guía para reutilizar el estilo, las medidas, los modelos y la cámara en otro proyecto. Todos los valores salen del código de la versión 0.24.0. Tecnología: Three.js 0.187, sin modelos ni texturas externas: todo se construye con primitivas.

## 1. El estilo en una página

- **Maqueta de juguete vista desde arriba**: cámara ortográfica a 45°, sin fugas de perspectiva.
- **Volúmenes blandos**: esferas, cápsulas, conos truncados y cajas de cantos redondeados. Casi nada termina en punta viva.
- **Color liso por pieza**, sin texturas. El detalle se hace con más piezas pequeñas, no con dibujo.
- **Animales cabezones**: la cabeza ocupa casi la mitad de la altura. Cara mínima: dos ojos oscuros con brillo, nariz y poco más.
- **Luz cálida de tarde**, sombras marrones; nunca negro puro ni gris neutro.
- **Solo los protagonistas llevan contorno.** Así se distinguen de los demás sin flechas ni carteles.
- **Interfaz de papel crema**: píldoras redondas, sombra sólida corta y sin bordes.

## 2. Escala y ejes

| Concepto | Valor |
|---|---|
| Unidad | 1 unidad ≈ 1 paso largo; el personaje mide ~1 |
| Eje vertical | `y`, suelo en `y = 0` |
| Frente de un modelo | `+z` (con `rotation.y = 0`) |
| Rumbo | `facing = Math.atan2(dx, dz)` |
| Velocidad al correr | 3,9 unidades por segundo |
| Radio de choque del personaje | 0,30 |
| Hueco mínimo para pasar | 1,5 entre objetos |
| Alto de muro de oficina | 1,0 (cortado, para ver dentro) |
| Alto de cerca exterior | 0,78 |
| Alto de muro de cabaña por dentro | 1,15 |
| Sala de oficina | 6,5 × 6,5 |
| Mapa exterior | campamento 64 × 46; sendero 60 × 38 |

En el plano, `+x` va a la derecha y `+z` hacia abajo.

## 3. Cámara

### Vista principal (ortográfica)

```ts
const camera = new THREE.OrthographicCamera(-10, 10, 8, -8, 0.1, 120);
const cameraDir = new THREE.Vector3(1.18, 1.62, 1.18).normalize();

// objetivo = punto del suelo que se sigue
camera.position.copy(target).addScaledVector(cameraDir, 40);
camera.lookAt(target);
camera.left = -halfH * aspect;  camera.right = halfH * aspect;
camera.top = halfH;             camera.bottom = -halfH;
camera.updateProjectionMatrix();
```

| Parámetro | Valor |
|---|---|
| Azimut | 45° (mira desde `+x +z`) |
| Elevación | 44,2° sobre el horizonte |
| Distancia | 40 (en ortográfica no cambia el tamaño, solo el recorte) |
| Alto visible en escritorio | 7,2 unidades (`halfH = 3.6`) |
| Alto visible en teléfono horizontal | 7,0 |
| Teléfono vertical | ancho de 7,9: `halfH = 7.9 / 2 / aspect` |
| Entre árboles gigantes | todo × 1,28 |
| Conversación | alto de 3,3 (ancho de 3,3 en vertical) |
| Zoom del jugador | × 0,4 a × 2,2 |
| Seguimiento | `k = 1 - Math.exp(-5.5 * dt)`, adelantado 0,42 s de velocidad |
| Entrada a conversación | `1 - Math.exp(-5 * dt)` con suavizado `f*f*(3-2f)` |
| Margen con el borde del mapa | 1,6 |

Para que «arriba» en el mando sea arriba en pantalla:

```ts
const right = new THREE.Vector3(cameraDir.z, 0, -cameraDir.x).normalize();
const up    = new THREE.Vector3(-cameraDir.x, 0, -cameraDir.z).normalize();
// movimiento = right * input.x + up * input.y
```

**Regla de composición:** lo que esté hacia `+x +z` tapa lo que tiene detrás. Junto a una escena importante no se planta nada alto en esa diagonal (se dejan claros a 1,9 y 3,4 unidades), y los pinos del borde se alejan 3,2 más por ese lado. Las caras, frutas y carteles se orientan hacia `+x +z`.

### Primera persona y minijuegos (perspectiva)

| Vista | FOV vertical | Notas |
|---|---|---|
| Arco del campamento | 38 | `near 0.12`, `far 170` |
| Binoculares | 30; con zoom, 15 | inclinación de −0,62 a 0,30 rad |
| Minijuegos | 40–46 | con un horizontal mínimo de 32–52° para que quepa en vertical |

```ts
// Asegura el ancho en pantallas verticales
fov = max(v, 2 * atan(tan(h / 2) / aspect))
```

## 4. Render y luces

```ts
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.type = THREE.PCFShadowMap;   // apagado en móvil
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 1.75));
```

| Luz | Día | Noche |
|---|---|---|
| Hemisférica: cielo | `#fff4df` | `#7f9cf0` |
| Hemisférica: suelo | `#4a3527` | `#1c2338` |
| Hemisférica: intensidad | 1,6 | 1,15 |
| Ambiental | `#ffe9cd` · 0,45 | `#7f8fd0` · 0,75 |
| Direccional | `#ffe4bd` · 2,3 | `#a9bcff` · 0,8 |

La direccional está en `objetivo + (9, 18, 7)` y se mueve con la cámara. Sombra de 1024 × 1024, caja de ±11, `bias -0.0008`, `normalBias 0.02`.

Los personajes llevan además una sombra redonda plana, para que se vean apoyados también en móvil: radio 0,40 `#2b1a10` al 24 % (protagonista) o 0,27 `#26180f` al 20 % (resto).

Cielo en primera persona: día `#aedcec`, noche `#1c2747`; niebla de 30 a 110 (85 de noche) y un disco de horizonte `#7f9f5c`.

## 5. Materiales

| Uso | Material |
|---|---|
| Escenario y muebles | `MeshLambertMaterial` con color por vértice |
| Personajes | `MeshToonMaterial` con color por vértice |
| Protagonista ratón | el mismo, con mapa de 3 tonos: 105, 185 y 255 (`NearestFilter`) |
| Agua, brillos, sombras planas | `MeshBasicMaterial` transparente, `depthWrite: false` |

**Contorno** (casco invertido, solo protagonistas): segunda malla con `side: THREE.BackSide`, grosor 0,0075 y color `#6b4a38`. Ojos, nariz, rubor y dientes van en una malla aparte sin contorno, porque se los comería.

```glsl
vec3 p = position + normalize(normal) * 0.0075;
gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
```

## 6. Piezas básicas

Todo sale de estas funciones (`src/game/builder.ts`):

| Función | Forma | Para qué |
|---|---|---|
| `box` | caja | tablas, muros |
| `soft` | caja redondeada, radio 0,05 | muebles, cojines |
| `sphere(..., r, color, scaleY)` | esfera 14 × 10 | copas, frutas, piedras |
| `cylinder` | cilindro de 14 lados | postes, losas |
| `taper(abajo, arriba, alto)` | cono truncado | troncos, macetas, vasos |
| `hoop` | aro | asas, bordes |
| `gable` | triángulo extruido | faldón de tiendas y tejados |
| `flat` | plano en el suelo | alfombras, marcas |

Las piezas diminutas (radio < 0,065) usan versiones de menos caras: esfera 7 × 5 y cilindro de 8 lados.

## 7. Personajes

### Proporciones del animal base

Medidas en unidades, con los pies en `y = 0` y mirando a `+z`. Los radios son `x, y, z`.

| Parte | Centro | Radios |
|---|---|---|
| Cuerpo | 0, 0,30, 0 | 0,215 · 0,24 · 0,20 |
| Barriga clara | 0, 0,30, 0,10 | 0,135 · 0,15 · 0,108 |
| Cráneo | 0, 0,65, 0,015 | 0,232 · 0,208 · 0,205 |
| Ojos | ±0,098, 0,67 | 0,025 · 0,034 · 0,014 |
| Brillo del ojo | +0,007, +0,011 | 0,006 · 0,007 · 0,004 |
| Hombro | ±0,19, 0,42, 0,02 | brazo: cápsula de 0,053 |
| Mano | a 0,175 del hombro | 0,052 |
| Pie | ±0,09, 0,052, 0,05 | 0,074 · 0,052 · 0,112 |
| Orejas | ±0,085, 0,78 | según especie |
| Cuello (eje de giro) | y = 0,46 | – |

Variaciones: ancho (`girth`) y alto (`height`) de 0,86 a 1,16. La cabeza compensa ese estirón para no deformarse. Los niños son el mismo modelo a escala 0,58–0,62.

### Cráneo por especie

| Especie | Centro y, z | Radios | Ojos x, y | Altura de orejas |
|---|---|---|---|---|
| Conejo | 0,65 · 0,015 | 0,232 · 0,208 · 0,205 | 0,098 · 0,67 | 0,78 |
| Ratón | 0,65 · 0,015 | 0,232 · 0,208 · 0,205 | 0,098 · 0,67 | 0,80 |
| Zorro | 0,668 · −0,005 | 0,218 · 0,182 · 0,19 | 0,098 · 0,69 | 0,79 |
| Lobo | 0,672 · −0,005 | 0,222 · 0,188 · 0,195 | 0,10 · 0,70 | 0,80 |
| Perro | 0,665 · 0 | 0,226 · 0,20 · 0,20 | 0,10 · 0,695 | 0,80 |
| Gato | 0,66 · 0,005 | 0,24 · 0,194 · 0,20 | 0,104 · 0,68 | 0,79 |
| Oso | 0,665 · 0 | 0,252 · 0,212 · 0,216 | 0,10 · 0,70 | 0,82 |
| Koala | 0,66 · 0,005 | 0,244 · 0,206 · 0,204 | 0,112 · 0,685 | 0,77 |
| Castor | 0,665 · 0 | 0,232 · 0,20 · 0,205 | 0,10 · 0,705 | 0,81 |
| Dragón de Komodo | 0,665 · −0,02 | 0,196 · 0,148 · 0,20 | 0,142 · 0,725 | 0,70 |
| Cabra | 0,67 · −0,005 | 0,205 · 0,196 · 0,192 | 0,112 · 0,70 | 0,735 |
| Mono capuchino | 0,665 · 0 | 0,222 · 0,206 · 0,202 | 0,078 · 0,682 | 0,67 |

**Lección aprendida:** las orejas deben entrar en el cráneo y los ojos apoyarse en la superficie real de la cara. Si el hocico o la careta sobresalen, hay que sumarlos al calcular la profundidad; si no, los ojos quedan enterrados.

### Ratón protagonista

Cabeza de 0,25 · 0,23 · 0,235 centrada en `y = 0,67`; orejas redondas de 0,12 a ±0,20; cuerpo de 0,235 · 0,25 · 0,22 en `y = 0,31`; ojos de 0,027 · 0,036 · 0,018 a ±0,105. Con casco llega a 0,97 de alto.

| Pelaje | Base | Claro | Rosa | Nariz |
|---|---|---|---|---|
| Crema | `#f4e4cd` | `#fdf5e8` | `#ec9f95` | `#e67f7b` |
| Gris | `#9da5ab` | `#ded8cf` | `#c28887` | `#b86b76` |
| Cacao | `#8b6044` | `#e2c9ab` | `#c07d6f` | `#cf6f79` |
| Madera | `#b5824f` | `#dcb580` | `#8f6039` | `#5a3b26` |

Uniforme: chaqueta `#30506a`, banda `#f5d25a`, reflectante `#e6edef`, pañuelo `#da4a2f`, casco `#f4b63b`, botas `#3a2a22`, extintor `#d33f2b`.

### Animación

- **Andar:** el cuerpo sube `cos² × 0,065` y los pies avanzan ±0,12 y se levantan 0,085. Brazo contrario al pie, con giro de 0,85 rad.
- **Reposo:** respiración del 2,2 %, parpadeo breve cada ~3 s y la cabeza mira alrededor.
- **Retraso con encanto:** orejas, cola y cabeza llegan un poco tarde al movimiento del cuerpo.
- **Carácter:** cada personaje multiplica ritmo (`tempo`), salto (`bounce`) y balanceo (`sway`), entre 0,8 y 1,5.
- Los cambios de postura se persiguen con `dt * 13`; nunca saltan.
- Zorros, lobos y gatos se deslizan; el resto va a saltitos.

## 8. Escenario y objetos

Medidas `ancho × fondo × alto`:

| Objeto | Medida | | Objeto | Medida |
|---|---|---|---|---|
| Escritorio | 1,65–2,7 × 0,85 × 0,76 | | Carpa mediana | 2,9 × 2,3 × 1,6 |
| Silla | 0,5 × 0,5 × 0,5 | | Carpa grande de Flora | 3,6 × 3,2 × 2,3 |
| Sofá | 2,6 × 0,85 × 0,85 | | Cabaña | 4,2 × 3,0 × 2,2 |
| Mesa | 1,2 × 1,2 × 0,72 | | Torre | 2,4 × 2,4 × 4,2 |
| Mostrador | 2,3 × 0,8 × 0,9 | | Mesa de pícnic | 2,1 × 1,5 × 0,74 |
| Nevera | 0,8 × 0,8 × 1,5 | | Mantel | 2,2 × 1,9 × 0,1 |
| Impresora | 1,1 × 0,8 × 0,9 | | Fogata | 1,3 × 1,3 × 0,3 |
| Archivador | 0,85 × 0,75 × 1,15 | | Tronco asiento | 1,8 × 0,55 × 0,45 |
| Caja | 1,0 × 0,9 × 0,8 | | Canoa | 3,2 × 0,95 × 0,45 |
| Diana | 1,2 × 0,6 × 1,9 | | Puente de madera | 5,2 × 7,6 × 1,0 |

Naturaleza:

| Elemento | Medida |
|---|---|
| Árbol | tronco 0,75–1,2; alto 2,4–3,9; copa de radio `1,1 × w` centrada al 78 % de la altura |
| Pino del borde | alto 3,5–4,9; 4 o 5 pisos |
| Árbol gigante | tronco 1,2–1,7; alto 9,5–12,5 |
| Roca | 0,8–1,4 × 0,35–0,57 |
| Arbusto | 0,75–1,55 × 0,26–0,46 |
| Flor | 0,45–0,85 × 0,18–0,32 |
| Río | ancho 4,6; arroyos 1,15–1,7 |

El choque es más pequeño que el dibujo (tronco del árbol 50 %, carpa 78 %, cabaña 88 %): se puede pasar bajo las copas y rozar esquinas sin atascarse.

**Capas del suelo:** cada mancha tiene su propia altura (base 0,012; hierba desde 0,020; tierra desde 0,041; losas y caminos desde 0,060; agua 0,086–0,108). Dos piezas a la misma altura parpadean.

**Agua:** cinta con orilla `#7d6a48`, borde `#6b5839`, agua `#3f86a6`, centro `#4b9cbd` y dos capas de vetas claras que corren a 1,7 y 1,0.

## 9. Paleta

### Interfaz

| Nombre | Color | Nombre | Color |
|---|---|---|---|
| Tinta | `#241b14` | Fuego | `#ed6a36` |
| Tinta suave | `#4a3b2d` | Fuego hondo | `#c94a21` |
| Crema | `#f5ecda` | Ascua | `#f3b04a` |
| Crema honda | `#e9dcc2` | Salvia | `#96a78e` |
| Papel | `#fbf5e8` | Musgo | `#4f6554` |
| Botón claro | `#fff9ec` | Arcilla | `#c9b28d` |
| Botón principal | `#ffd27a` | Peligro | `#d4462c` |
| Acierto | `#d8ebcf` con texto `#2f4a34` | Fondo de página | `#17110d` |

### Mundo

| Grupo | Colores |
|---|---|
| Hierba | `#6f8a4a` · `#5d783d` |
| Tierra y camino | `#8f7d55` · `#7a6a46` · `#b09a70` |
| Hojas | `#4f7a3f` · `#5c8a48` · `#3f6b39` · `#6b9450` |
| Hojas con luz | `#6f9b55` · `#7aaa5f` · `#5c8a48` · `#86b069` |
| Pinos | `#2f5236` · `#3b6543` · `#4a7a50` |
| Troncos | `#7a5638` · `#8a6242`; abedul `#efe6d4` |
| Árbol en flor | `#eba3b5` · `#f8c6d0` |
| Madera de cabaña | `#a67c4e` · `#7a5638` · `#6b4630` |
| Piedra | `#8f8b80` · `#9c9382` · `#ada391` |
| Pétalos | `#f4a6b8` · `#fff3ea` · `#f7cf6b` · `#c9a7e4` · `#f08a8a` · `#8fc0e0` |

Cada volumen grande usa **dos tonos**: el base y uno más claro en las piezas que dan a la luz.

## 10. Interfaz

- **Letras:** Bricolage Grotesque para títulos y botones (700–800), DM Sans para textos e Instrument Serif para detalles.
- **Botón redondo:** 32 px, con zona táctil ampliada 6 px arriba y abajo.
- **Botón de acción:** alto mínimo de 44 px, radio 999 px, texto de 15 px.
- **Sombra:** sólida y corta, `0 3px 0 rgba(58, 44, 33, 0.25)`. Al pulsar baja 2 px.
- **Caja de diálogo:** ancho máximo de 520 px, radio 26 px, texto de 16 px y nombre en una píldora de color que sobresale.
- **Aparición:** 220 ms con `cubic-bezier(0.2, 1.3, 0.4, 1)`, un rebote leve.
- **Colocación:** el centro queda libre; marcadores arriba a la izquierda, pausa arriba a la derecha y acciones abajo. En teléfono horizontal, las acciones pasan a la derecha.
- Respetar `prefers-reduced-motion` y los márgenes seguros del teléfono.

## 11. Rendimiento

1. Construir el escenario con piezas sueltas y después **unirlo en una sola malla** con color por vértice (`mergeSolid.ts`).
2. Marcar con `userData.dynamic = true` lo que se mueve, para que no se una.
3. Compartir geometrías de una unidad y escalarlas; guardar los materiales por color.
4. Una malla por parte animada del personaje, no por pieza.
5. Sin sombras proyectadas en móvil; densidad de píxeles que baja sola si cae la fluidez.
6. Repetidos pequeños (partículas, confeti) con `InstancedMesh` o un único sistema de puntos.

## 12. Qué archivos copiar

| Archivo en `src/game/` | Contiene | Depende de |
|---|---|---|
| `builder.ts` | piezas básicas | Three.js |
| `mergeSolid.ts` | unión de mallas | Three.js |
| `critterShapes.ts` | formas y colores de animales | Three.js |
| `animalParts.ts` | cráneo, cara, orejas y cola por especie | `critterShapes`, `rabbitCast` |
| `rabbitCast.ts` | aspecto de cada personaje | nada |
| `npc.ts` | montaje y animación de los animales | los tres anteriores |
| `rat.ts` | ratón protagonista y contorno | `extinguishers.ts` (colores del depósito) |
| `furniture.ts` | muebles y naturaleza | `builder`, `level.ts` y varios archivos de muebles |
| `waterways.ts` | ríos y lagos | `river.ts` |
| `arcade/stage.ts` | base de los minijuegos | `builder`, `mergeSolid` |

### Arranque mínimo

```ts
import * as THREE from "three";
import { Builder } from "./builder";
import { createRabbit, animateRabbit } from "./npc";
import { OFFICE_CAST } from "./rabbitCast";

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xfff4df, 0x4a3527, 1.6), new THREE.AmbientLight(0xffe9cd, 0.45));
const sun = new THREE.DirectionalLight(0xffe4bd, 2.3);
sun.position.set(9, 18, 7);
scene.add(sun);

const b = new Builder(false);
b.flat(scene, 0, 0, 0, 20, 20, "#6f8a4a");
b.taper(scene, 2, 0.9, -1, 0.25, 0.15, 1.8, "#7a5638", 10);   // tronco
b.sphere(scene, 2, 2.2, -1, 1, "#4f7a3f", 0.86);               // copa
b.sphere(scene, 2.5, 2.5, -0.8, 0.62, "#6f9b55", 0.9);         // copa con luz

const rabbit = createRabbit(false, { look: OFFICE_CAST[0].look });
rabbit.root.rotation.y = Math.PI / 4;                          // mira a la cámara
scene.add(rabbit.root);
// en cada fotograma: animateRabbit(rabbit, "walk", false, 0, tiempo, dt)
```

## 13. Lista de control para un modelo nuevo

- ¿Se reconoce por la silueta, sin color?
- ¿Mira a `+z` y apoya en `y = 0`?
- ¿Tiene dos tonos por volumen y ninguna pieza suelta?
- ¿La cara y lo importante se ven desde `+x +z`?
- ¿Cabe junto a un personaje de altura 1?
- ¿Su choque es más pequeño que su dibujo?
- ¿Se une a la malla del escenario si no se mueve?
