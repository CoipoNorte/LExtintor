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
- [ ] `save.spec.ts`: confirmar un turno nuevo; guardar y recuperar falla a ratos.
- [ ] `gas.spec.ts`: la prueba de la oleada se corrigió, pero no se ha vuelto a correr.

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
- [ ] Jugar a mano, en iPad y con mando, los cuatro grandes: karts, comedor, laberinto y forja (solo probados con robots y capturas). El laberinto y la forja aún no dan fichas: faltan los emblemas chip y lingote.

## Qué enseña cada modo

| Modo | Para qué sirve | Fuegos | Estado |
|---|---|---|---|
| Laboratorio (tutorial) | Qué extintor va con cada fuego | Todos | Hecho |
| Edificio | Modo principal, para jugar relajado | Todos | Hecho |
| Forestal | Cuidado del bosque, riesgos y prevención de focos | A | Hecho |
| **Gasolinera** | Líquidos inflamables, vapores y derrames | **B**, algo de C y A | Hecho |
| **Cocina de restaurante** | Aceite, gas y orden en la cocina | **K**, algo de A y C | Hecho |
| **Centro de datos** | Fuego eléctrico: cortar la corriente antes de actuar | **C**, algo de A | Jugable (0.47); faltan minijuegos |
| **Fundidora** | Metales, calor extremo y protección personal | **D**, algo de B y C | Jugable, con el forjador (0.55); faltan minijuegos |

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
- [ ] Mapas bajo techo: paredes, techo translúcido y luz propia (llega con la Cocina).

## Gasolinera (hecha en la 0.44): lo que quedó fuera

- [ ] Un interior o rincón especial que visitar (idea: la oficina de Bidón, con sus apuntes de los camiones de la Fundidora).
- [ ] Probar los cinco minijuegos a mano en móvil y con mando, y ajustar dificultad y medallas. Solo los han jugado robots.

## Cocina (hecha en la 0.46): lo que quedó fuera

- [ ] Techo translúcido y luz de interior (sirve también para el Centro de datos).
- [ ] Un rincón especial que visitar (idea: el reservado donde Nube Oscura se reúne con Evilla).
- [ ] Probar a mano los cinco minijuegos en móvil y con mando, y ajustar dificultad y medallas. Solo los han jugado robots.

## Entregas 6 y 7 · Centro de datos

**Lugar:** edificio frío, de luz azul. Pasillo frío y pasillo caliente, sala de control, sala de baterías, refrigeración, generador y recepción con control de acceso.
**Vecinos:** Tronco (informático, ya modelado) y dos técnicos nuevos.
**Historia:** enlaza con Nube Oscura, la empresa que quiere el bosque de Lola. Entre oleadas se reúnen pistas de su plan.
**Peligro propio:** el equipo con corriente. Si no se corta la energía de esa fila, el foco vuelve a prender. El calor pasa de un rack al vecino.
**Botón propio:** corte de energía por filas. Cortar de más apaga servicios y quita puntos.
**Riesgos:** regletas encadenadas, ventilación tapada, polvo, cajas de cartón en la sala, café sobre un servidor, cable pelado, batería hinchada.
**Lección:** cortar la corriente y usar CO₂, nunca agua. El CO₂ desplaza el oxígeno: en una sala cerrada se avisa, se sale y se ventila. Una batería de litio hinchada no se toca: se evacúa y se llama a bomberos.

Hecho en la 0.47: mapa, vecinos, riesgos, filas con corriente y pistas sueltas en los muebles. Falta: minijuegos, premio, emblema, techo, un rincón que visitar y reunir las pruebas que salvan el bosque.

- [ ] Sin probar: una oleada completa a mano, móvil y mando. Ajustar entonces los 7 s de reencendido, los 15 s de contagio y la multa de 10 puntos (`LIVE` en `siteLife.ts`).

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

Hecho en la 0.55: mapa, vecinos, riesgos, colada por turnos con luces, charcos, parada de colada, equipo de protección, música, tutorial y forja. Falta lo demás de esta sección, el techo y un rincón que visitar.

- [ ] Sin probar: una oleada completa a mano, en móvil y con mando. Ajustar entonces los turnos de la colada y los segundos que quita (`POUR` en `siteLife.ts`).
- [ ] La protección se nota en el juego, pero no se ve puesta en el personaje.
- [ ] El equipo se pone todo de golpe; el plan era elegir cada pieza (irá con «Vístete para el calor»).

**Premio:** Felipe jugable. **Emblema:** lingote.

## Orden y versiones

Cada mapa sale en dos entregas: primero el lugar con sus focos, riesgos y vecinos; después los minijuegos, premios e interior.

| Versión | Contenido |
|---|---|
| 0.56 | Centro de datos completo |
| 0.57 | Fundidora completa |

La Gasolinera va primero porque es al aire libre, como el Forestal. La Cocina estrena los mapas bajo techo y aprovecha tres minijuegos ya hechos. La Fundidora va al final por ser la de mecánicas más nuevas.

## Decidido (24-12-2026)

- Los cuatro mapas están abiertos desde el principio.
- El centro de datos es de Nube Oscura: al completarlo se consiguen las pruebas que salvan el bosque de Lola.
