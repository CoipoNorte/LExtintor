# Pendiente

Solo lo que falta. Lo ya hecho está en el historial de git y en `README.md`.

Reglas que siguen valiendo:
- El juego se llama **Patitas al Rescate**. Las claves internas `raton-bombero` no se cambian: guardan las partidas.
- Cada entrega se publica con `bash deploy.sh` tras una comprobación mínima: tipos y la prueba unitaria de lo tocado. Al publicarla, se borra de aquí.

# Para la depuración (después de los mapas)

Pruebas de navegador sin aprobar desde la 0.42. Donde se miró el error, casi siempre fue una espera agotada con el PC lento, pero no está descartado que haya un fallo real:
- [ ] `trail.spec.ts`: estatuillas, última clase del huerto (se queda en «carry») y juegos de bichos con Lola.
- [ ] `wild.spec.ts`: Lola acompaña hasta el bosque antiguo.
- [ ] `lands.spec.ts`: salto del arroyo por las losas.
- [x] `save.spec.ts`: las cinco pasan (26-12-2026). Fallaban porque el menú tardaba más de 40 s en estar listo.
- [ ] `gas.spec.ts`: la prueba de la oleada se corrigió, pero no se ha vuelto a correr.

### Guardado (empezado el 26-12-2026)

- [x] Un turno guardado en cada piso, del 1 al 30, se valida y se recupera igual.
- [x] Los puntos de un modo no se pierden ni se mezclan con los de otro si la lectura tarda o falla.
- [x] «Borrar datos» lo borra todo, y si falla el juego sigue guardando.
- [ ] Comprobar en un iPad de verdad (aquí solo se ha simulado el cierre de la conexión): el guardado sigue funcionando al volver de segundo plano.

### Arranque (encontrado al depurar el guardado)

- [x] La malla esculpida congelaba el arranque casi medio minuto; ahora agrupa los vértices (menú listo en 10 s en vez de 38 en este PC).
- [ ] El resto del arranque aún tiene un parón de unos 6 s en este PC, sobre todo por los sombreadores.

# Pedido del 26-12-2026 (interacciones, cabaña y fauna chilena)

## 0.64: interacciones claras

El botón blanco (cambio de foco) solo cambia **con qué** se interactúa. **Qué hacer** con ello se elige en un menú de opciones, como en los diálogos.
- [ ] Mantener distancia entre los elementos interactuables de todo tipo, para necesitar menos ese botón. Con prueba que lo vigile en todos los mapas.
- [ ] Si algo ofrece varias acciones, un menú; nunca repartirlas en el botón de foco.
- [ ] Opciones más intuitivas: un icono y un color por tipo (acompañar, canjear, comprar, actividad, charla, encargo, entrenar, viajar, despedirse…), para navegar rápido sin leer.
- [ ] Un solo nombre por tipo: hoy hay muchas formas de decir lo mismo.

## 0.65: la cabaña abandonada del Forestal

- [ ] Cabaña pequeña de dos pisos en el Centro, donde está ahora la salida del recinto, que casi no se usa. (La salida necesita otro sitio.)
- [ ] Al principio, abandonada y roñosa.
- [ ] Reputación: con suficientes puntos por apagar focos y hacer actividades, Anya pide que la visitemos en su cabaña y da la misión de repararla.
- [ ] Reparación: comprar a los vecinos los objetos que la casa pide.
- [ ] Animación: pasa de roñosa y deteriorada a una hermosa cabaña de dos pisos.

## 0.66: el interior y la decoración

- [ ] Por dentro es más grande de lo que parece: subterráneo; piso medio con cocina, baño, entrada y living; segundo piso con habitación principal y cuarto.
- [ ] Ventanas en todas las habitaciones menos la entrada y el subterráneo. Las ventanas son configurables.
- [ ] Al principio, vacía. Se compran a los vecinos muebles decorativos e interactivos, y se colocan donde se quiera. Sistema completo de decoración, que se guarda.

## 0.67 en adelante: fauna chilena

- [ ] Modelos nuevos: choique, coipo, chinchilla, llama, lobo marino, gato andino, zorro chilla, cóndor, pingüino, chungungo, degú, culpeo, águila, puma, lechuza, quique, carpintero negro, colocolo, rana, zorrillo (chingue), güiña, nutria (huillín), martín pescador, monito del monte, pudú, zorro de Darwin, cisne de cuello negro, huemul y elefante marino. («Dengu» se entiende como degú.)
- [ ] Los que ya hay y coinciden con fauna de Chile (conejos, zorros, castores…): retocar colores y rasgos. El modelo actual queda como traje y el nuevo pasa a ser su traje principal.

# Historia (base para los mapas nuevos)

- **Nube Oscura** es la dueña del edificio. Normas laborales crueles, desprecio por el medioambiente y una tasa de incendios altísima, porque no cumple ninguna regulación. Ya tiene un centro de datos en la ciudad y quiere otro en el Forestal.
- La financia **Evilla Corporativa**, la multinacional dueña de las gasolineras (jornadas excesivas en el minimarket y en los surtidores) y de la Fundidora. Los camiones de la Fundidora repostan en su propia gasolinera sin declararlo.
- La **Fundidora** echa residuos al río. Antes de cruzar el Forestal, el agua contamina la granja de peces, animales y verduras que surte al restaurante.
- Restaurante **LomitosAlpaso Juan Chonguito**: sigue siendo top, pero vende menos. Nube Oscura lo está adquiriendo, se reúne allí con Evilla sin pagar e impone normas de seguridad pésimas que provocan focos. El dueño está estresado.

Los diálogos ya la cuentan (`src/game/nubeLore.ts`). Falta que se vea en los mapas: la Gasolinera y la Fundidora son de Evilla, y la Cocina es la de Juan Chonguito.

# Plan: cuatro mapas nuevos (pedido del 24-12-2026)

## Pedido el 26-12-2026 (probando en iPad)

- [x] Al mantener pulsado en Safari se selecciona toda la ventana: quitarlo en Safari, Chrome y Firefox.
- [x] Calmar a un vecino: una pulsación y un gesto (el héroe lo sujeta y lo sacude, y espabila). Sin parar el juego ni enfocar; la frase sale sobre su cabeza, como quien se despide rápido.
- [x] Cambiar de extintor: pulsación mínima y animación de soltar uno y tomar el otro, que quedan intercambiados. Al menos un 75 % menos de espera.
- [ ] Comprobar en un iPad de verdad que Safari ya no selecciona (aquí solo hay Chromium).
- [x] **Tenis**: joystick para moverse y botones izquierda, arriba, abajo y derecha para decir adónde va la bola. Se eligen con mucho margen, antes del golpe: no hay que acertar el instante.
- [x] **Halcón**: vista desde arriba, como un arcade futurista de aviones y disparos, adaptado al Forestal.
- [x] **Guerra de agua**: joystick y un botón con icono por acción (saltar, cubrirse, apuntar, globo de agua), sin tener que leer. Por niveles: cuanto más dura, más parece un campo de batalla (sonidos, charcos, agua y barro en la pantalla, y la pistola acaba sonando a disparos).
- [x] **Parpadeo de texturas** en el Forestal: superficies pegadas unas a otras. Separarlas.
- [x] **Minitutorial de cada zona** la primera vez que se entra. En el Forestal lo da Nickolai: cómo reconocer a quien da actividades, para qué estamos allí, cómo funciona todo y que se puede explorar, hablar con quien se quiera y usar lo que se encuentre. Motivo: el héroe es un bombero nuevo que se está formando y no está hecho a una ciudad con tantos focos por culpa de esas empresas malvadas.
- [ ] Jugar a mano, en iPad y con mando: tenis, halcón y guerra de agua nuevos (solo probados con robots y capturas). Ajustar dificultad y volumen de los sonidos de batalla.
- [ ] Parpadeo: quedan caras casi juntas en el piso de la cabaña (Forestal), los surtidores (Gasolinera), el congelador y el horno de leña (Cocina).

### Minijuegos especiales, uno grande por mapa (pedido el 26-12-2026)

Con la mecánica del género, pero personajes, nombres, pistas y dibujos propios del juego.

- [x] **Gasolinera**: carreras de karts con objetos (como Mario Kart).
- [x] **Restaurante**: cocina frenética a contrarreloj, con pedidos, cortar, cocinar, emplatar y servir (como Overcooked).
- [x] **Centro de datos**: laberinto de comer puntos perseguido por virus (como Pac-Man).
- [x] **Fundidora**: juego de forjador: calentar, martillar, templar y entregar.
- [ ] Jugar a mano, en iPad y con mando, los cuatro grandes: karts, comedor, laberinto y forja (solo probados con robots y capturas). La forja aún no da fichas: falta el emblema lingote.

### Rediseño de los mapas de trabajo (pedido el 26-12-2026)

Gasolinera, Restaurante, Centro de datos y Fundidora «se sienten mal». El ejemplo a seguir es el Forestal; ni el Forestal ni el Edificio se tocan.
- [x] Mundo abierto como el Forestal: interconectado, poblado, con detalles únicos y hermosos; que se sienta vivo.
- [x] Los interiores, aparte: se entra por una puerta a otra escena, como la cabaña del Forestal. Fuera solo se ve la fachada.
- [x] Gasolinera.
- [x] Restaurante.
- [x] Centro de datos.
- [x] Fundidora.

Hecho en la 0.62: los cuatro a la vez. Queda por comprobar:
- [ ] Jugar a mano una oleada fuera y otra dentro en cada mapa.
- [ ] Rendimiento en iPad: hay más árboles, flores y adornos que antes.

## Ambientación y modelado (pedido el 26-12-2026)

Mantener el diseño inspirado en Animal Crossing, pero mejorado. Cada concepto, con su opción en Configuración / Ambientación:
- [x] Malla esculpida
- [x] Esqueleto
- [x] Ruido procedural
- [x] Oclusión ambiental
- [x] Sombras suaves
- [x] Contorno de tinta
- [x] Dispersión interna
- [x] Reflejo plano
- [x] Luz de borde
- [x] Niebla volumétrica
- [x] Resplandor
- [x] Mapeo tonal

Hecho en la 0.61: Ajustes / Ambientación, con cuatro recetas (Sin extras, Ligera, Bonita y Completa) y un interruptor por efecto. Queda:
- [ ] Verlo en el iPad: allí no hay sombras proyectadas, así que «Sombras suaves» no cambia nada.
- [ ] Medir fluidez en un equipo real; solo se ha medido por software, donde Ligera cuesta algo más del doble por imagen que Sin extras.
- [ ] La malla esculpida funde piezas solo en quien juega; en vecinos y mapa es relieve de superficie.

## Mapas con ecosistema (pedido el 26-12-2026)

La Gasolinera, la Cocina, el Centro de datos y la Fundidora no son solo un edificio: hay que proteger también el sitio donde están. Idea que debe quedar al final: **solo la prevención nos puede salvar**.

**Estado:** ya lo tienen la Gasolinera (0.57), la Cocina (0.58) el Centro de datos (0.59) y la Fundidora (0.60). La base es común: basta una ficha como `src/game/sites/gasOutskirts.ts` (terreno, vecinos, cuidados, secretos y final) y llamar a `growOutskirts`. Ojo con el techo de esos tres mapas: debe cubrir solo el edificio.

Queda de la Gasolinera:
- [ ] Jugar a mano los cinco cuidados, los cinco juegos secretos, «Arroyo limpio» y la oleada en los alrededores (tiempo extra: 25 s al empezar y 8 s por foco). Solo se ha comprobado con robots.
- [ ] Mirar el rendimiento en el iPad: el mapa es unas cinco veces más grande.
- [x] Una escena animada para el final (pedida el 26-12-2026, hecha en la 0.63), en los cuatro mapas: la cámara visita cada rincón cuidado, con quien lo pidió, y acaba con todo el vecindario en la plaza al anochecer.
- [x] Las aspas de los molinos giran (0.58).

- [ ] Ver la escena final llegando a ella jugando, y en vertical; en la Cocina y el Centro de datos solo la cubren las pruebas automáticas.

Queda de la Cocina:
- [ ] Jugar a mano los seis cuidados, los cinco juegos secretos y «Cada cosa a su cubo», en móvil y con mando.
- [ ] Una oleada en los alrededores.

Queda del Centro de datos:
- [ ] Jugar a mano los cinco cuidados, los cinco juegos secretos y «El cielo de Cometa», en móvil y con mando.
- [ ] Una oleada en los alrededores.

Cada uno de los otros tres mapas necesita:
- [ ] **Terreno**: área principal, viviendas y mucho terreno alrededor para recorrer, sin sentirse encerrado, con el ecosistema que lo rodea.
- [ ] **Medio ambiente**: actividades de cuidado del entorno y del agua, acordes con el lugar.
- [ ] **Focos**: actividades de focos acordes también fuera del edificio.
- [ ] **Mejoras**: subir la eficacia al apagar por tipo de fuego.
- [ ] **Premios**: trajes y personajes que conseguir.
- [ ] **Pasar el rato**: cosas que coger y usar, como el pícnic del Forestal.
- [ ] **Minijuegos**: recreativos, y ocultos que se abren según quién acompañe.
- [ ] **Vida**: personajes con mucha personalidad, rutinas y gestos distintos, diálogos propios y referencias a quien causa los focos (Nube Oscura y Evilla).
- [ ] **Animaciones** para introducir, explicar, enseñar y mostrar.
- [ ] **Ambientación**: decoración hermosa, detalles, profundidad e interacciones variadas.

## Qué enseña cada modo

| Modo | Para qué sirve | Fuegos | Estado |
|---|---|---|---|
| Laboratorio (tutorial) | Qué extintor va con cada fuego | Todos | Hecho |
| Edificio | Modo principal, para jugar relajado | Todos | Hecho |
| Forestal | Cuidado del bosque, riesgos y prevención de focos | A | Hecho |
| **Gasolinera** | Líquidos inflamables, vapores y derrames | **B**, algo de C y A | Hecho |
| **Cocina de restaurante** | Aceite, gas y orden en la cocina | **K**, algo de A y C | Hecho |
| **Centro de datos** | Fuego eléctrico: cortar la corriente antes de actuar | **C**, algo de A | Hecho |
| **Fundidora** | Metales, calor extremo y protección personal | **D**, algo de B y C | Completa (0.60): forjador, cuatro minijuegos, Felipe, Chispín y alrededores |

Meta: el mismo detalle que el Forestal en menos terreno (unos 50×40, contra 104×90). Menos caminar y más cosas por metro. **Lo principal es aprender a atender focos**; los minijuegos acompañan.

## Cómo se juega cada mapa

1. **Prevenir** (en calma): ronda de riesgos. Hay de 6 a 8 descuidos a la vista, distintos cada vez. Cada uno corregido quita un foco de la oleada siguiente.
2. **Avisar**: botón de alarma o de corte propio del mapa. Usarlo primero da ventaja.
3. **Atender**: oleadas con el extintor correcto. El equivocado provoca su efecto real (`misuseOf` ya lo hace).
4. **Comprobar**: revisar que no vuelva a prender. Al final, resumen de lo que se hizo bien y una lección corta.

## Lo que lleva cada mapa para darlo por terminado

- [ ] Centro seguro con instructor, bombero y vecinos con nombre, charlas propias y frases de seguridad.
- [ ] De 5 a 7 zonas reconocibles, con muebles propios y al menos 20 puntos de foco.
- [ ] Un interior o rincón especial que visitar.
- [ ] Ronda de riesgos y un peligro que solo exista en ese mapa.
- [ ] Unos 5 minijuegos con medallas: la mitad enseña seguridad, la otra mitad es por diversión.
- [ ] Interacciones con los muebles, un emblema propio y un personaje o traje de premio.
- [ ] Vuelo de entrada, música y sonido ambiente, mapa con iconos, récord propio y tarjeta en «¿A dónde vamos?».
- [ ] Juego completo en móvil, con teclado y con mando, y en todas las vistas.
- [ ] Pruebas: focos alcanzables, pasillos despejados y entrada al mapa desde el menú.

## Base común (hecha en la 0.43)

Cada mapa de trabajo es una ficha en `src/game/sites/`: generador, suelo, plan de riesgos, vecinos y clientes. Falta para los siguientes:

## Gasolinera (hecha en la 0.44): lo que quedó fuera

- [ ] Un interior o rincón especial que visitar (idea: la oficina de Bidón, con sus apuntes de los camiones de la Fundidora).
- [ ] Probar los cinco minijuegos a mano en móvil y con mando, y ajustar dificultad y medallas. Solo los han jugado robots.

## Cocina (hecha en la 0.46): lo que quedó fuera

- [ ] Un rincón especial que visitar (idea: el reservado donde Nube Oscura se reúne con Evilla).
- [ ] Probar a mano los cinco minijuegos en móvil y con mando, y ajustar dificultad y medallas. Solo los han jugado robots.

## Centro de datos (hecho en la 0.56): lo que quedó fuera

- [ ] Una oleada completa a mano, en móvil y con mando. Ajustar entonces los 7 s de reencendido, los 15 s de contagio y la multa de 10 puntos (`LIVE` en `siteLife.ts`).
- [ ] Jugar a mano los cuatro minijuegos pequeños (cables, fila correcta, aire frío y cámara térmica) y ajustar dificultad y medallas. Solo los han jugado robots.
- [ ] El Forestal aún no cambia al salvar el bosque: solo lo celebra Lola. Idea: un cartel o una fiesta.
- [ ] Ver el techo de la Cocina y de la Fundidora en primera y tercera persona: solo se ha mirado el del Centro de datos.

## Entregas 8 y 9 · Fundidora

Queda de la Fundidora (publicada en la 0.60):
- [ ] Jugar a mano los cuatro minijuegos, los cinco cuidados y los cinco juegos secretos, en móvil y con mando. Las marcas de «Manto de polvo» están puestas a ojo.
- [ ] Una oleada en los alrededores.
- [ ] En el mapa la protección se pone entera; por piezas, solo en «Vístete para el calor».

**Lugar:** nave enorme, oscura y naranja. Horno, canal de colada, moldes, grúa puente, taller de corte, almacén de metales y vestuario de protección.
**Vecinos (ya modelados):** Felipe (supervisor) y Fragua (operario).
**Peligro propio:** el metal fundido. La colada recorre los canales por turnos: hay que mirar la luz antes de cruzar. Un charco de agua cerca puede hacerla saltar.
**Botón propio:** parada de colada, que cierra el horno.
**Equipo:** en el vestuario se elige la protección (casco, careta, guantes, delantal y botas). Lo que falte se nota al acercarse al calor.
**Riesgos:** viruta de magnesio acumulada, molde húmedo, chispas de corte junto a disolvente, careta colgada, botella de gas suelta, salida bloqueada.
**Lección:** agua jamás sobre metal ardiendo. Polvo especial D, en capa suave, sin dispersar la viruta, y esperar a que enfríe.

Minijuegos:
- [ ] Vístete para el calor: ponerse el equipo completo y en orden, a contrarreloj.
- [ ] Colada perfecta: inclinar la cuchara y llenar el molde sin rebosar.
- [ ] Grúa puente: llevar la carga sin balancearla.
- [ ] Manto de polvo: cubrir el metal ardiendo sin levantar la viruta.

Hecho en la 0.55: mapa, vecinos, riesgos, colada por turnos con luces, charcos, parada de colada, equipo de protección, música, tutorial y forja. El techo llegó en la 0.56. Falta lo demás de esta sección y un rincón que visitar.

- [ ] Sin probar: una oleada completa a mano, en móvil y con mando. Ajustar entonces los turnos de la colada y los segundos que quita (`POUR` en `siteLife.ts`).
- [ ] La protección se nota en el juego, pero no se ve puesta en el personaje.
- [ ] El equipo se pone todo de golpe; el plan era elegir cada pieza (irá con «Vístete para el calor»).

**Premio:** Felipe jugable. **Emblema:** lingote.

## Orden y versiones

Cada mapa sale en dos entregas: primero el lugar con sus focos, riesgos y vecinos; después los minijuegos, premios e interior.

| Versión | Contenido |
|---|---|
| 0.62 | Rediseño de los cuatro mapas de trabajo: mundo abierto e interiores aparte (hecho) |
| 0.63 | Escena animada del final en los cuatro mapas (hecho) |

La Gasolinera va primero porque es al aire libre, como el Forestal. La Cocina estrena los mapas bajo techo y aprovecha tres minijuegos ya hechos. La Fundidora va al final por ser la de mecánicas más nuevas.

## Decidido (24-12-2026)

- Los cuatro mapas están abiertos desde el principio.
