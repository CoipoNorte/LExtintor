# Pendiente

Solo lo que falta. Lo ya hecho está en el historial de git y en `README.md`.

Reglas que siguen valiendo:
- El juego se llama **Patitas al Rescate**. Las claves internas `raton-bombero` no se cambian: guardan las partidas.
- Cada entrega se prueba y se publica con `bash deploy.sh`. Al publicarla, se borra de aquí.

> En pausa: los cuatro mapas nuevos esperan a que el usuario lo diga.

# Pedido del 26-12-2026: un solo Forestal e interacción por objetos

- [ ] Unir Forestal y Pradera en un único mapa grande, ampliando la Pradera hasta la medida del Forestal.
- [ ] Cada árbol da su propia fruta: la que se ve es la que cae al regarlo (un naranjo da naranjas, no manzanas).
- [ ] Interacción en dos pasos, igual para todo:
  - El botón B (blanco) solo elige **con qué objeto** se interactúa cuando hay varios a mano.
  - Al interactuar, si ese objeto ofrece varias cosas, un diálogo pregunta **qué hacer**. Canoa o vehículo: viajar, actividad. Computadora: correo, videojuegos. Vecino: hablar, pedir, canjear.
- [ ] Hacerlo con objetos (cada interactuable declara sus acciones) para que sea sólido, modificable, auditable, permanente, optimizable, transportable y traducible.

## Diseño

**Interacción (0.39).** Hoy cada parte del juego devuelve acciones sueltas en una lista y B las recorre una a una, aunque sean del mismo objeto. Pasa a ser:

- `Interactable`: un objeto o vecino, con `id`, `name`, posición y una lista de `Action`.
- `Action`: `id`, `label`, si está disponible y qué hace.
- B recorre objetos. Al interactuar: con una acción se hace; con varias, se pregunta en el diálogo de siempre, con «Nada, gracias» al final.
- Los vecinos siguen con su propio diálogo, que ya funciona así.
- Quedan fuera las urgencias: con fuego cerca, calmar, apartar escombros y cambiar de extintor siguen siendo directos.
- Los textos van en un solo archivo por idioma, sin frases dentro de la lógica.
- Una prueba recorre todos los mapas y comprueba que ningún objeto repite acciones ni se queda sin nombre.

Objetos con varias acciones: canoa (navegar, carrera), computadora (correo, videojuegos), fogata (asar, apagar), cocina y cafetera (café rápido, café perfecto), manta (pícnic, dejar cada cosa), terrario (mirar, jugar), mesa larga (tomar, compartir).

**Frutas (0.39).** `FRUITS` y `variant` mandan en todo: el dibujo del árbol, lo que cae, la canasta y su nombre. Los frutales decorativos (`tree`) usan hoy otra lista de colores: pasan a la misma.

**Mapa único (0.40).** El Forestal mide 104 × 90 y la Pradera (`trail`) 60 × 38, con montaje aparte. La Pradera se amplía a 104 × 90 y se pega al sur, por el puente que hoy cambia de mapa. Hay que cuidar:

- Los encargos de Flora, la abeja y la música miran hoy si `place === "trail"`: pasan a mirar en qué zona se está.
- El guardado no cambia de claves.
- Rendimiento: lo lejano no se dibuja ni se simula. Medir antes y después.
- Los focos siguen naciendo solo en el campamento.

# Historia (base para los mapas nuevos)

- **Nube Oscura** es la dueña del edificio. Normas laborales crueles, desprecio por el medioambiente y una tasa de incendios altísima, porque no cumple ninguna regulación. Ya tiene un centro de datos en la ciudad y quiere otro en el Forestal.
- La financia **Evilla Corporativa**, la multinacional dueña de las gasolineras (jornadas excesivas en el minimarket y en los surtidores) y de la Fundidora. Los camiones de la Fundidora repostan en su propia gasolinera sin declararlo.
- La **Fundidora** echa residuos al río. Antes de cruzar el Forestal, el agua contamina la granja de peces, animales y verduras que surte al restaurante.
- Restaurante **LomitosAlpaso Juan Chonguito**: sigue siendo top, pero vende menos. Nube Oscura lo está adquiriendo, se reúne allí con Evilla sin pagar e impone normas de seguridad pésimas que provocan focos. El dueño está estresado.

Los diálogos ya la cuentan (`src/game/nubeLore.ts`). Falta que se vea en los mapas: la Gasolinera y la Fundidora son de Evilla, y la Cocina es la de Juan Chonguito.

# Plan: cuatro mapas nuevos (pedido del 24-12-2026)

## Qué enseña cada modo

| Modo | Para qué sirve | Fuegos | Estado |
|---|---|---|---|
| Laboratorio (tutorial) | Qué extintor va con cada fuego | Todos | Hecho |
| Edificio | Modo principal, para jugar relajado | Todos | Hecho |
| Forestal | Cuidado del bosque, riesgos y prevención de focos | A | Hecho |
| **Gasolinera** | Líquidos inflamables, vapores y derrames | **B**, algo de C y A | Por hacer |
| **Cocina de restaurante** | Aceite, gas y orden en la cocina | **K**, algo de A y C | Por hacer |
| **Centro de datos** | Fuego eléctrico: cortar la corriente antes de actuar | **C**, algo de A | Por hacer |
| **Fundidora** | Metales, calor extremo y protección personal | **D**, algo de B y C | Por hacer |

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

## Entrega 1 · Base común (sale junto con la Gasolinera)

Hoy el código da por hecho que todo escenario es el Forestal. Hay que separarlo antes:
- [ ] `scenarioLevel.ts`: un generador por mapa. Ahora siempre construye el campamento.
- [ ] `scenarios.ts`: varios tipos de fuego por mapa, con su proporción. Ahora solo admite uno.
- [ ] `engine.ts`: río, fauna, pelotas, canastas y guía natural, solo en el Forestal. Lo nuevo va en archivos aparte, sin engordar el motor.
- [ ] Menú del bombero: ofrecer los extintores de cada mapa (ahora solo A, ABC y X) y estaciones repartidas para cambiarlo.
- [ ] Mejora «Control Contra Focos» y textos según el fuego del mapa, no siempre «tipo A».
- [ ] Mapas bajo techo: paredes, techo translúcido y luz propia.
- [ ] Ronda de riesgos y resumen final reutilizables en los cuatro mapas.
- [ ] Menú, récords, música, vuelo de entrada y panel de pruebas por mapa. El Forestal debe quedar igual que ahora.

## Entregas 2 y 3 · Gasolinera

**Lugar:** estación de carretera al atardecer. Surtidores bajo la marquesina, minimarket, taller, lavado de autos, descarga del camión cisterna y descanso de camioneros.
**Vecinos (ya modelados):** Bidón (encargado), Chispita (mecánica) y Eucalipto (minimarket).
**Peligro propio:** el derrame. El charco crece y lleva el fuego de un sitio a otro; se frena con arena.
**Botón propio:** parada de emergencia, que corta todos los surtidores.
**Riesgos:** motor encendido al cargar, cigarrillo, teléfono en la mano, bidón sin tapa, trapos con aceite, manguera gastada, cisterna sin conexión a tierra.
**Lección:** el agua esparce el combustible. Espuma o polvo, a la base de la llama y con el viento a la espalda.

Minijuegos:
- [ ] Carga justa: soltar la manguera en la cifra exacta, sin derramar.
- [ ] Contén el derrame: rodear el charco con arena antes de que llegue al desagüe.
- [ ] Descarga segura: cuñas, conexión a tierra y manguera, en orden y contra el reloj.
- [ ] Lavado de autos: espuma y agua a presión.
- [ ] Cambio de rueda en boxes, con Chispita.

**Premio:** Chispita jugable. **Emblema:** tapa de gasolina.

## Entregas 4 y 5 · Cocina de restaurante

**Lugar:** restaurante lleno en hora punta. Cocina caliente, freidoras, horno de leña, cámara fría, despensa, comedor y callejón con las bombonas de gas.
**Vecinos (ya modelados):** Bruno Osorio (chef), Canela (cocinera) y Tizón (pinche).
**Peligro propio:** la sartén que se calienta. Primero humea y después prende: si se tapa a tiempo, no hay foco.
**Botón propio:** corte del gas, que apaga todos los fogones.
**Riesgos:** sartén sola, trapo junto al fogón, campana con grasa, mango hacia fuera, freidora demasiado llena, manguera de gas suelta, enchufe mojado.
**Lección:** nunca agua sobre aceite. Apagar el fogón, tapar y, si sigue, extintor K. No mover la sartén.

Minijuegos:
- [ ] ¡Tapa la sartén!: elegir la tapa correcta y deslizarla antes de la llamarada.
- [ ] Hora punta: preparar pedidos en cadena sin dejar fogones solos.
- [ ] Campana reluciente: quitar la grasa antes de que gotee.
- [ ] Pizza al vuelo: girar la masa y hornearla en su punto.
- [ ] Bandeja en equilibrio por el comedor.
- [ ] Reutilizar cortar verduras, sándwich gigante y café perfecto con decorado de restaurante.

**Premio:** Canela jugable. **Emblema:** gorro de chef.

## Entregas 6 y 7 · Centro de datos

**Lugar:** edificio frío, de luz azul. Pasillo frío y pasillo caliente, sala de control, sala de baterías, refrigeración, generador y recepción con control de acceso.
**Vecinos:** Tronco (informático, ya modelado) y dos técnicos nuevos.
**Historia:** enlaza con Nube Oscura, la empresa que quiere el bosque de Lola. Entre oleadas se reúnen pistas de su plan.
**Peligro propio:** el equipo con corriente. Si no se corta la energía de esa fila, el foco vuelve a prender. El calor pasa de un rack al vecino.
**Botón propio:** corte de energía por filas. Cortar de más apaga servicios y quita puntos.
**Riesgos:** regletas encadenadas, ventilación tapada, polvo, cajas de cartón en la sala, café sobre un servidor, cable pelado, batería hinchada.
**Lección:** cortar la corriente y usar CO₂, nunca agua. El CO₂ desplaza el oxígeno: en una sala cerrada se avisa, se sale y se ventila. Una batería de litio hinchada no se toca: se evacúa y se llama a bomberos.

Minijuegos:
- [ ] Cables en orden: unir cada color sin cruzarlos.
- [ ] Corta la fila correcta: leer el plano y bajar el interruptor que toca.
- [ ] Aire frío: girar rejillas para enfriar los racks calientes.
- [ ] Cámara térmica: encontrar el equipo a punto de arder, en primera persona.
- [ ] Atrapa el virus: arcade retro en la sala de control.

**Premio:** Tronco jugable. **Emblema:** chip.

## Entregas 8 y 9 · Fundidora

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
- [ ] Forja con ritmo: martillar al compás, con Fragua.

**Premio:** Felipe jugable. **Emblema:** lingote.

## Orden y versiones

Cada mapa sale en dos entregas: primero el lugar con sus focos, riesgos y vecinos; después los minijuegos, premios e interior.

| Versión | Contenido |
|---|---|
| 0.41 | Base común y Gasolinera jugable |
| 0.42 | Gasolinera completa |
| 0.43 | Cocina jugable |
| 0.44 | Cocina completa |
| 0.45 | Centro de datos jugable |
| 0.46 | Centro de datos completo |
| 0.47 | Fundidora jugable |
| 0.48 | Fundidora completa |

La Gasolinera va primero porque es al aire libre, como el Forestal. La Cocina estrena los mapas bajo techo y aprovecha tres minijuegos ya hechos. La Fundidora va al final por ser la de mecánicas más nuevas.

## Decidido (24-12-2026)

- Los cuatro mapas están abiertos desde el principio.
- El centro de datos es de Nube Oscura: al completarlo se consiguen las pruebas que salvan el bosque de Lola.
- Se empieza el fin de semana del 26 y 27-12-2026, por la 0.41 (base común y Gasolinera jugable).

## Para retomar

- Hay un borrador de la Gasolinera, sin conectar al juego ni probar: mapa, vecinos, muebles, riesgos, derrame y parada de emergencia. Está guardado en git como `borrador-gasolinera-0.37`; se busca con `git stash list` y se recupera con `git stash pop`.
- Idea técnica: los mapas nuevos usan un lugar propio (`"site"`) en `engine.ts`, para que no se active lo del campamento.
- Falta: registrar los muebles nuevos en `level.ts`, conectar el motor, el menú, el mapa y el vuelo de entrada, y probarlo.
