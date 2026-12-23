# Dirección gráfica — Ratón Bombero

Guía de estilo y medidas reales del juego, para reutilizar los modelos y el
aspecto en otros proyectos.

> Resumen: diorama 3D isométrico, tierno y legible. Formas simples, colores
> cálidos y pocos detalles. Recuerda a Animal Crossing: personajes de cabeza
> grande, muebles redondeados y un mundo pequeño que se ve como una maqueta.

---

## 1. Principios de estilo

1. **Silueta primero.** Cada objeto debe reconocerse por su forma, no por su
   textura. Un árbol es un tronco con tres bolas. Una silla es un asiento con
   respaldo.
2. **Cabeza grande, cuerpo pequeño.** Proporción cercana a 1:2. Los ojos y el
   casco son lo más importante del personaje.
3. **Pocos colores por objeto.** Entre 2 y 4 tonos. Sin degradados pintados:
   el volumen lo da la luz.
4. **Sin texturas.** Los colores van en los vértices. Solo usan textura los
   carteles, la etiqueta del extintor y los iconos.
5. **Mundo de juguete.** Muros bajos (1 unidad), suelo tipo alfombra y piezas
   grandes. La cámara mira desde arriba y todo se ve.
6. **Luz cálida y suave.** Sol de tarde, sombras cortas, ambiente crema.
7. **Humor amable.** Fuegos redondos, conejos con overol y quesos escondidos.
   Nada gore, nada realista.
8. **Rendimiento como parte del estilo.** Todo se fusiona por color. Menos
   objetos dibujados permite más decoración.

---

## 2. Cámara y encuadre

- **Tipo**: ortográfica (sin perspectiva). Da el aspecto de maqueta.
- **Dirección**: vector `(1.18, 1.62, 1.18)` normalizado. Es una isométrica con
  giro de 45° y elevación de unos 44°.
- **Distancia**: 40 unidades sobre el objetivo.
- **Objetivo**: el jugador, con adelanto de 0.42 s según su velocidad.
- **Ancho visible** (unidades de mundo):
  - Escritorio: 7.2 de alto
  - Móvil horizontal: 7.0 de alto
  - Vertical (móvil o escritorio): 7.9 de ancho
  - Objetivo: una sala entera en pantalla y un poco de las vecinas
- **Zoom**: `0.4` a `2.2` con pellizco o rueda.
- **Sacudida**: hasta 0.55 unidades en golpes fuertes.
- **Vista de menú**: encuadra el piso completo con `overviewHalfH`.

Código: `src/game/engine.ts` (`updateCamera`, `overviewHalfH`, `resize`).

---

## 3. Escala del mundo

La unidad equivale a **1 metro**.

| Elemento | Medida |
| --- | --- |
| Celda de sala | 6.5 × 6.5 |
| Piso normal | 26 × 19.5 (4 × 3 celdas) |
| Escenario Forestal | 46 × 34 |
| Altura de muro | 1.0 (0.78 en escenario) |
| Grosor de muro | 0.28 a 0.3 |
| Hueco de puerta | 2.4 a 2.65 |
| Momo (alto) | ~1.2 |
| Conejo (alto) | ~1.05 a 1.2 |
| Árbol (alto visual) | 2.4 a 3.6 |
| Radio de peligro del fuego | 1.7 |
| Alcance del extintor | 3.4 |
| Rango para calmar conejo | 1.85 |
| Rango de interacción | 2.0 |
| Rango de escalera | 1.8 |

Regla: una persona debe medir menos que una puerta y el doble que un mueble
bajo. Los muros quedan a la altura de la cintura para no tapar el juego.

Código: `src/game/level.ts`, `src/game/balance.ts`, `src/game/scenarioLevel.ts`.

---

## 4. Cámara de luz y materiales

| Luz | Color | Intensidad |
| --- | --- | --- |
| Hemisférica (cielo/suelo) | `#fff4df` / `#4a3527` | 1.6 |
| Ambiente | `#ffe9cd` | 0.45 |
| Direccional (sol) | `#ffe4bd` | 2.3 |
| Posición del sol | `(9, 18, 7)` respecto al objetivo | — |

- Render: `ACESFilmicToneMapping`, exposición `1.08`, espacio sRGB.
- Sombras: mapa de 1024, cámara de ±11. Solo en escritorio.
- **Materiales**:
  - Personaje (Momo): `MeshToonMaterial` con rampa de 3 pasos.
  - Conejos y escenario: `MeshLambertMaterial` con colores por vértice.
  - Partículas: puntos y planos con mezcla aditiva o alfa.
- **Contorno**: solo Momo. Shader de casco trasero (`BackSide`) con grosor
  `0.013` y color `#2a1a12`. Los conejos no llevan contorno.

---

## 5. Paleta

### 5.1 Colores base 3D

| Uso | Color |
| --- | --- |
| Suelo de oficina | `#e9dcc4` |
| Pared | `#efe3cd` |
| Remate de pared | `#cdb898` |
| Pasillo / acento | `#a9b49b` |
| Escalera | `#f2b968` |
| Tinta (contorno y texto) | `#2a2119` |
| Madera clara | `#b98f61` |
| Madera oscura | `#6d5138` |
| Metal | `#8f979e` |
| Hoja de árbol | `#4f7a3f` a `#6f9b55` |

### 5.2 Paletas por piso

| Piso | Pared | Remate | Suelo | Pasillo | Escalera |
| --- | --- | --- | --- | --- | --- |
| 1 | `#efe3cd` | `#cdb898` | `#e9dcc4` | `#a9b49b` | `#f2b968` |
| 2 | `#efdfdb` | `#caa9a0` | `#ead9d1` | `#96aab2` | `#f4a26f` |
| 3 | `#e7e6d5` | `#b9bda4` | `#e5e4cf` | `#b4a9c4` | `#f2c46b` |

### 5.3 Colores de fuego por clase

| Clase | Fondo | Letra |
| --- | --- | --- |
| A (madera, papel, tela) | `#2e7d46` | `#ffffff` |
| B (líquidos) | `#c1272d` | `#ffffff` |
| C (eléctrico) | `#2456a6` | `#ffffff` |
| D (metales) | `#e3a008` | `#2a2119` |
| K (aceite y grasa) | `#232326` | `#ffffff` |

### 5.4 Extintores y su color real

| Tipo | Cuerpo | Banda | Letra |
| --- | --- | --- | --- |
| A | `#b8bfc6` | `#f5f0e6` | `#2a2119` |
| B | `#c1272d` | `#1b1b1d` | `#ffffff` |
| ABC | `#c1272d` | `#2456a6` | `#ffffff` |
| BC | `#c1272d` | `#1b1b1d` | `#ffffff` |
| D | `#e3a008` | `#3b3832` | `#2a2119` |
| K | `#f5f0e6` | `#17171a` | `#2a2119` |
| X | `#f7c948` | `#c98a18` | `#3a2508` |

### 5.5 Forestal

| Uso | Color |
| --- | --- |
| Tierra | `#8f7d55` |
| Tierra oscura | `#7a6a46` |
| Hierba | `#6f8a4a` |
| Hierba oscura | `#5d783d` |
| Sendero | `#b09a70` |
| Seto | `#4e6b3f` |
| Remate de seto | `#6f8a4f` |

---

## 6. Momo, el ratón bombero

Archivo: `src/game/rat.ts`.

- **Escala del grupo raíz**: `1.28`.
- **Alto total**: ~1.2 unidades.
- **Cabeza**: esfera de 0.5 de diámetro, el 53 % del alto.
- **Cuerpo**: esfera de 0.47 × 0.5 × 0.44.
- **Casco**: media esfera amarilla `#f4b63b` con banda `#df9a26`, escudo azul
  `#263c50` y emblema `#f8d871`.
- **Chaquetón**: `#30506a`, oscuro `#243d52`, ribetes `#f5d25a`.
- **Bufanda**: `#da4a2f`.
- **Extintor a la espalda**: cuerpo rojo `#d33f2b`, tapa `#e8c06a`. La banda
  cambia según el tipo elegido.
- **Ojos**: esferas negras `#1c130f` con dos brillos blancos.
- **Cola, orejas y pies** son grupos animados.
- **Pieles**: crema (`#f4e4cd`), gris (`#9da5ab`) y cacao (`#8b6044`).
- **Animación**: caminar con rebote, inclinación, parpadeo, temblor por calor,
  baile al quedarse quieto y masticar al comer queso.

Reglas para un personaje nuevo:
- Cabeza ≈ 50 % del alto.
- Brazos y piernas cortos, sin dedos.
- Pies planos y apoyados en el suelo.
- Un accesorio grande y claro (casco, gorro, gafas).
- Contorno oscuro solo si es el héroe.

---

## 7. Conejos

Archivos: `src/game/npc.ts` (modelo) y `src/game/rabbitCast.ts` (reparto).

Regla principal: **no hay conejos clon**. Todos comparten esqueleto, pero cada
uno es un personaje escrito a mano en el reparto, con nombre, oficio y frase.

- **Alto**: ~1.1, entre 0.86 y 1.1 veces según el personaje.
- **Cara mínima**: cabeza lisa como un guijarro, dos ojos pequeños y separados,
  nariz diminuta y un rubor casi invisible. Sin hocico abultado, sin mofletes y sin
  brillos grandes. La personalidad la ponen las orejas, las manchas y la ropa.
- **Lo que distingue a cada uno** (`RabbitLook`): pelaje y manchas, tipo de
  oreja (recta, larga, corta, caída o media), mirada, cejas, anchura y altura,
  ropa, tocado, objeto en la mano y carácter al moverse (ritmo, salto, balanceo).
- **Oficina**: 16 empleados (`OFFICE_CAST`). `pickCast` los reparte con la
  semilla del piso, así que nadie se repite y al recargar son los mismos.
- **Forestal**: 16 campistas (`CAMPER_CAST`), vestidos según el oficio del que
  hablan en `CAMPER_TRAITS`. El equipo del centro está en `CREW_LOOKS`.
- **Uniformes**: casco rojo (bombero), casco blanco con cruz (rescatista),
  gorro de cocina y casco de fundición. Tapan el tocado, nunca la cara.
- Un personaje nuevo debe reconocerse solo por la silueta o por el color.

- **Estados**: `panic` (nervioso), `walk` (camina), `safe` (a salvo).
- **Animación**: brazos y pies articulados. El pie sube mientras avanza y el
  brazo se balancea contra el pie de su lado; todo entra y sale con suavidad.

---

## 8. Mobiliario

Archivos: `src/game/officeFurniture.ts` (oficina) y `src/game/furniture.ts`
(campamento). Todas las medidas en unidades.

- Cada mueble tiene varios diseños y un detalle de su dueño (patito de goma,
  gato dormido, tarta...). `furnitureDice` elige con la semilla del piso.
- Usa `Builder.soft` (cantos redondos), `taper` (conos) y `hoop` (aros).
- Las pistas de clase de fuego van en **todos** los diseños: enchufe amarillo
  (C), charco irisado (B), aceite (K) y rombo ámbar con metal (D).
- Debe leerse desde cualquier giro: detalla también la espalda.

| Mueble | Ancho | Fondo | Alto |
| --- | --- | --- | --- |
| Escritorio | 2.7 | 0.85 | 0.76 |
| Silla | 0.5 | 0.5 | 0.5 |
| Mesa | 1.15 | 1.15 | 0.72 |
| Sofá | 2.6 | 0.85 | 0.85 |
| Estantería | 0.95 | 0.36 | 1.55 |
| Archivador | 0.85 | 0.75 | 1.15 |
| Planta grande | 0.6 | 0.6 | 1.0 |
| Dispensador de agua | 0.55 | 0.5 | 1.3 |
| Impresora | 1.1 | 0.8 | 0.9 |
| Rack de servidor | 0.95 | 0.75 | 1.55 |
| Encimera | 2.3 | 0.8 | 0.9 |
| Nevera | 0.8 | 0.8 | 1.5 |
| Carrito | 0.8 | 0.55 | 0.8 |
| Tanque de gasolina | 1.15 | 0.9 | 1.05 |
| Lingote | 1.15 | 0.8 | 0.58 |
| Biombo | 2.6 | 0.25 | 1.1 |
| Lámpara | 0.45 | 0.45 | 1.25 |
| Taza | 0.26 | 0.26 | 0.1 |
| Papeles | 0.36 | 0.28 | 0.1 |
| Caja | 0.58 | 0.48 | 0.72 |

### Mobiliario de escenario

| Mueble | Ancho | Fondo | Alto |
| --- | --- | --- | --- |
| Tienda de campaña | 2.6 | 2.2 | 1.5 |
| Tronco | 2.4 | 0.7 | 0.55 |
| Tocón | 0.9 | 0.9 | 0.5 |
| Fogata | 1.3 | 1.3 | 0.3 |
| Roca | 0.9 a 1.6 | igual | 0.35 a 0.6 |
| Árbol (colisión) | 0.75 a 1.2 | igual | 2.4 a 3.6 |

Reglas de muebles:
- Un mueble bajo no debe pasar de 1.0 de alto, salvo estanterías y neveras.
- Deja **0.55** de espacio libre alrededor de un mueble quemable.
- Las plantas y adornos no deben tapar extintores, carteles ni focos.
- Los adornos de mesa se apoyan con `elevation = altura del mueble`.

---

## 9. Entorno

- **Suelo**: losa grande con borde grueso y zócalo. Una alfombra de sala con
  color propio y una franja perimetral clara.
- **Muros**: cajas con remate superior de otro color. En el bosque son setos
  verdes bajos.
- **Cuadros y carteles**: solo sobre tramos de pared reales. Máximo 0.95 de
  ancho. Nunca sobre una puerta, un extintor o un mueble.
- **Escalera**: 8 escalones macizos, barandilla, portal luminoso y cartel
  "SALIDA". Es la pieza central de su sala.
- **Escenario abierto**: un solo suelo, sendero de piedras, manchas de hierba y
  árboles en rejilla. Sin minimapa.
- **Estaciones de extintor**: base, cuerpo, banda, cúpula, válvula y cartel con
  la letra del tipo.

---

## 10. Fuego, humo y partículas

Archivos: `src/game/fx.ts`, `src/game/particles.ts`.

- **Llama**: planos verticales animados con calor y parpadeo. Escala de 0.5 a
  1.0 según vida. Máximo ~1.65 de alto.
- **Anillo de peligro**: círculo en el suelo de radio 1.7, rojo si Momo está
  dentro.
- **Humo**: partículas marrones `#5b4d43` / `#6e6159`, suben y se agrandan.
- **Brasas**: puntos naranjas `#ffb347` / `#ff7a3c` con mezcla aditiva.
- **Agua**: gotas azules `#e9fbff` / `#bfe8f2` con gravedad; charcos en el
  suelo.
- **Polvo ABC**: nube blanca `#f5f5f5`; CO2 gris `#a0a0a0`; polvo D `#3b3832`;
  químico K `#ffe0b2`.
- **Confeti**: trozos de 0.05 a 0.11 al completar un piso.
- **Residuos**: manchas en el suelo según el agente (agua, espuma, polvo).

Regla: el efecto dura menos de 1 segundo y no tapa al personaje.

---

## 11. Interfaz

Archivo: `src/index.css` (tokens y componentes), `src/components/`.

### 11.1 Paleta de interfaz

| Token | Color | Uso |
| --- | --- | --- |
| `ink` | `#241b14` | Texto y bordes |
| `ink-soft` | `#4a3b2d` | Texto secundario |
| `cream` | `#f5ecda` | Texto claro |
| `cream-deep` | `#e9dcc2` | Fondo claro |
| `paper` | `#fbf5e8` | Papel de tarjetas |
| `fire` | `#ed6a36` | Acción y fuego |
| `fire-deep` | `#c94a21` | Fuego oscuro |
| `ember` | `#f3b04a` | Puntos y avisos |
| `sage` | `#96a78e` | Verde suave |
| `moss` | `#4f6554` | Verde oscuro |
| `clay` | `#c9b28d` | Arena |
| `shell` | `#1b1511` | Fondo oscuro |
| `danger` | `#d4462c` | Peligro |

Fondo de escena: degradado cálido de `#2d2319` a `#0e0b09`, con dos manchas
de luz naranja y verde, y una trama de puntos de `18px`.

### 11.2 Tipografías

| Uso | Fuente | Peso |
| --- | --- | --- |
| Títulos y números | Bricolage Grotesque | 700 y 800 |
| Texto y botones | DM Sans | 400 a 700 |
| Editorial | Instrument Serif | 400, cursiva |

### 11.3 Componentes

- **Tarjetas**: papel crema, esquinas de 20 a 34 y una sombra corta hacia abajo.
  Sin contornos negros. Al pulsar, bajan 3 px.
- **Texto**: nunca por debajo de 11 px; lo que se lee en partida, 13 px o más.
  Frases normales, no mayúsculas.
- **Botones**: mínimo 44 px de alto. Uno naranja por ventana: la acción principal.
- **La pantalla es para el juego** (`GameHud.tsx`): una barra de una línea, un solo
  mensaje a la vez que se retira solo, y el mapa con los extintores siempre visibles.
- **Conversación**: franja baja, máximo un quinto de la pantalla, respuestas en fila.
- **Textos flotantes**: puntos y combos suben desde el lugar donde ocurrieron y se
  apilan si coinciden. No se repiten como aviso.

### 11.4 Conversaciones

- Una sola pieza para todo el juego: `DialogueBox.tsx` y `advanceDialogue`.
- Al hablar, el mundo se congela, la interfaz se retira, los dos personajes se
  ponen de lado y la cámara se acerca a quien habla, que mueve la boca y gesticula.
- Páginas de dos o tres líneas. Las respuestas salen al terminar el texto y
  tienen un margen de 0,2 s para no elegir sin querer.
- La última respuesta siempre es la salida («Nada», «¡Hasta luego!»).

### 11.5 Personajes jugables

- `hero.ts`: los tres pelajes son Momo; el Conejo Científico y Nickolai son
  personajes con modelo, andares, golosina, entrada y final propios.
- Si juegas con alguien que debería salir en escena, su puesto lo ocupa Momo
  disfrazado (`COSPLAY_LOOKS`): diadema torcida y cola con imperdible.

---

## 12. Rendimiento y limpieza

- Fusiona la geometría estática por material. Un piso entero debe quedar en
  unos pocos objetos dibujados.
- Colores por vértice en lugar de muchas materiales.
- Sin sombras en móvil.
- Resolución adaptativa entre 1.0 y 1.75 de densidad.
- Límite de fotogramas configurable (por defecto 60).
- Personajes y objetos dinámicos se animan en grupos pequeños.

---

## 13. Cómo reutilizar este estilo

1. Copia los tokens de color de `src/index.css` y las dos fuentes.
2. Usa la cámara ortográfica con dirección `(1.18, 1.62, 1.18)`.
3. Mantén la escala 1 unidad = 1 metro y los muros de 1 unidad.
4. Copia `Builder` (`src/game/builder.ts`) para construir con cajas, esferas y
   cilindros.
5. Copia `createRat` y `createRabbit` como referencia de proporciones y
   materiales.
6. Hornea colores en los vértices y fusiona por material.
7. Usa luz cálida + ambiente crema + toon de 3 pasos para el héroe.
8. Reutiliza la interfaz de papel con sombra dura y esquinas redondeadas.

### Lista rápida antes de añadir un modelo

- [ ] ¿Se entiende solo por la silueta?
- [ ] ¿Usa 2 a 4 colores?
- [ ] ¿Respeta la escala de la tabla?
- [ ] ¿Cabe en una celda de 6.5 sin tapar el paso?
- [ ] ¿Tiene colisión solo donde debe?
- [ ] ¿Se fusiona en el lote estático?
- [ ] ¿Tiene sombra solo en escritorio?

---

## 14. Qué evitar

- Texturas fotorrealistas o ruido excesivo.
- Más de 4 tonos por objeto.
- Detalles finos que se pierden desde la cámara alta.
- Muros altos que tapen el juego.
- Contorno en todos los personajes: solo Momo lo lleva.
- Colores fríos o saturados que rompan la paleta cálida.
- Animaciones largas o efectos que tapen la acción.

---

## 15. Archivos de referencia

| Tema | Archivo |
| --- | --- |
| Cámara, luz, render y HUD 3D | `src/game/engine.ts` |
| Modelo de Momo | `src/game/rat.ts` |
| Conejos y disfraces | `src/game/npc.ts` |
| Muebles y medidas | `src/game/furniture.ts` |
| Salas, muros y paletas | `src/game/level.ts` |
| Escenario Forestal | `src/game/scenarioLevel.ts`, `src/game/scenarios.ts` |
| Extintores y colores | `src/game/extinguishers.ts` |
| Partículas | `src/game/particles.ts`, `src/game/fx.ts` |
| Interfaz y tipografías | `src/index.css`, `src/components/` |
| Iconos | `src/components/Icons.tsx`, `public/icons/` |

## Interfaz en partida (0.17)

- Arriba solo van focos, tiempo y tipo de extintor. El puntaje asoma al cambiar y queda fijo solo en la pausa.
- El objetivo se lee unos segundos y se encoge en un icono; al tocarlo vuelve. Quien acompaña es un icono.
- Las salidas (escalera, carpa EXIT, puertas) se activan **dentro**, donde solo entra el jugador: nunca compiten con una charla.

## Ratos libres del Forestal (0.17)

- Solo existen en calma, sin oleada ni desafío. La lógica vive en `src/game/campActivities.ts`.
- Toda la pantalla es el mando: mantener y soltar (asar), tocar a tiempo (pescar), arrastrar (arco y binoculares).
- Quien acompaña participa y comenta sin parar la escena.
- De noche la luz es azul y fría; el calor lo ponen las fogatas y los faroles de luciérnagas de cada personaje.

## Portada, modelos y fluidez (0.18)

- El fondo de la portada es una escena viva y cercana: oficina o campamento, en calma o con focos. Nunca el laboratorio.
- Cada especie conserva los rasgos que la hacen reconocible (hocico, orejas, cola). Dientes rectos en ratones, redondeados en conejos y boca cerrada en quienes tienen colmillos.
- El halo dorado de la escalera está arriba, donde se pulsa el botón, y solo aparece con el piso despejado.
- El límite de fotogramas mide tiempo real (`src/game/framePacer.ts`): a 24, 30 o 40 fps el juego va a la misma velocidad.

## Oficina en calma y extintores (0.19)

- Con el piso despejado y todos a salvo, los conejos vuelven a sus puestos (`src/game/officeLife.ts`): sala cercana primero, después cualquiera, 15 segundos por puesto.
- Casi todos los muebles tienen un gesto corto para el jugador. Andar lo interrumpe siempre.
- Buu aparece en una esquina junto al muro de fuera y se va atravesándolo. Tres visitas lo desbloquean.
- Cada extintor tiene la forma del real (`src/game/extinguisherModel.ts`): banda por agente, bocina ancha y sin manómetro en el CO₂, lanza larga en metales. El mapa usa la misma silueta y los mismos colores (`ExtinguisherMark`).
- Menús, diálogos y avisos se despegan como un papelito, con un sonido suave (`usePeel`).

## Forestal vivo (0.20)

- El río es un bucle cerrado (`src/game/river.ts`): esa línea manda en el dibujo, en lo que corta el paso y en el viaje en canoa.
- Los puentes de cuerda cuelgan de verdad: tablas sueltas, agua a la vista y más bajos en el centro. El personaje sigue su altura.
- Cada superficie tiene su pisada (`src/game/surfaces.ts`): interior, tierra, madera, piedra, hierba y mojado. La maleza añade su roce. Lo desconocido suena a tierra.
- La fauna (`src/game/wildlife.ts`) decora y reacciona: nunca bloquea, no puntúa y calla durante las oleadas.
- El fuego suena a soplo y leña, sin notas (`src/game/fireSound.ts`). Una fogata sin atender dura un minuto.
- Sentarse, asar, pescar y hablar se hacen andando hasta el sitio; al terminar, el personaje se queda donde está.
