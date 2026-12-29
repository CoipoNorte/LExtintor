# Pendiente

Solo lo que falta. Lo ya hecho está en el historial de git y en `README.md`.

Reglas que siguen valiendo:
- El juego se llama **Patitas al Rescate**. Las claves internas `raton-bombero` no se cambian: guardan las partidas.
- Cada entrega se publica con `bash deploy.sh` tras una comprobación mínima: tipos y la prueba unitaria de lo tocado. Al publicarla, se borra de aquí.
- Todo es original. Nada de nombres, música, dibujos ni personajes de obras ajenas: el juego recaudará dinero. El origen de cada recurso va en `CREDITOS.md`.
- Dirección creativa: colores planos y lisos; el detalle va en objetos concretos. Fondo de todo: cuidar el medio ambiente, prevenir incendios, reforestar y usar bien el equipo de seguridad. **Solo la prevención nos puede salvar.**
- Humor propio: gags mudos, tropezones y chistes ocasionales.
- La Reserva no lleva construcciones ni música.

Meta (29-12-2026): que sea rejugable y conocido, publicarlo y reunir dinero para la operación de un familiar.

# Por hacer

## Retomar aquí

- [ ] Preguntar qué era «Revisión de escena»: no existe un minijuego con ese nombre y se entendió como la escena de Piedras saltarinas.

Orden pedido al volver: esto, música, panel de debug y prueba a mano; luego el resto de la lista.

## Inspector, debug, teléfonos y tarjeta de viaje (pedido 29-12-2026, va primero)

- [ ] Menú principal: con el modo debug activado, «Salir» pasa a ser «Debug». Dentro van los inspectores.
- [ ] Inspector de modelos (rehacer el actual), por clases: personajes jugables, NPC, animales, muebles, edificios, escenas, etc.
- [ ] Inspector de pistas: reproducirlas, con descripción de dónde salen, ordenadas por sector y situación.
- [ ] Debug dentro de la partida, al día: elegir qué música suena en el momento, abrir cualquier minijuego desde cualquier lugar, cambiar de personaje o modelo, inspeccionarlo todo.
- [ ] Teléfono público de monedas, estilo 2005: al usarlo se cambia de personaje sin salir de la partida. Solo en ciudad: Centro, Restaurante, Gasolinera y Centro de datos.
- [ ] Menú Aventura: al elegir la tarjeta de un mapa, tarjeta ampliada con imágenes reales del lugar que van cambiando (como la presentación del menú), su música clásica sonando y confirmación de si se quiere ir.

## Música

Hecho en la 0.124.0: dos piezas o más por escena (casi siempre tres), 13 canciones nuevas, 27 puentes y una vuelta de pregunta y respuesta; las propias duran unos dos minutos y medio. La tabla de escena → piezas está en `musicPlan.ts`, y en el panel de debug (Música) se elige qué suena.

- [ ] Oírla de verdad y decir cuáles gustan y cuáles no: aquí solo se han medido volumen, afinación y duración, no se han escuchado con oídos.
- [ ] Minijuegos (0.129.0): cada clase (fiesta, carrera, cocina, calma) tiene su lista en `musicPlan.ts` y hay cuatro arreglos nuevos (nave, molino, colina, torre). Falta que los oiga una persona.
- Carácter pedido, para lo que venga: Animal Crossing solo en espíritu, nada ajeno; lo sentimental, solo en lo silvestre; Reserva, sin música; nunca deprimente.

## Prueba a mano (pedido 29-12-2026)

Recorrido y arreglado (0.124.1), en teléfono vertical y tumbado: partida nueva, tutorial, reunión, Edificio X, vuelta a la plaza, llegada a las once zonas, misión con «Llévame», mochila, nado y pícnic a solas.

- [ ] Falta: pícnic acompañado hasta el final, piscina, cruce de ríos, bus y Metro con los dedos, y un turno completo del Edificio X.

## La pena del mundo (pedido del usuario)

Detalles tristes y mudos, sin sermón: se ven, se pueden aliviar un poco y siguen ahí.

- [ ] Más detalles de esta clase. Ya están: basura que baja por el río hasta la Playa, el perro de la parada, el nido con plástico, el tocón de anillos, el columpio vacío y, desde la 0.130.0, una pieza callada por zona con su vecino al lado (`sites/quietVibes.ts`, `sites/quietKeepers.ts`).

## La Reserva y los aros

Hecho en la 0.125.0: el aro de la Reserva está roto en siete piedras (cuatro por los cuidados del lugar, tres por los desafíos Chispas, Viento puelche y El gran incendio). Entero, cruza al bosque antiguo por su otro extremo, y de vuelta.

- [ ] Jugar los tres desafíos con las patas, en teléfono, y ajustar cuánto cuestan (`TRIALS` en `sites/reserveBlaze.ts`).

## Círculo de juego: hacer → ganar → casa → hacer más

Hecho en la 0.126.0: seis encargos al día y racha, hoja «Saber» (39 preguntas, 7 temas), 14 labores de casa que abren los muebles, tres muebles nuevos y cinco niveles de confianza por zona (`rules/zoneLevel.ts`).

- [ ] Los niveles de zona cambian focos, incidentes y oleadas; también las salidas con reloj de la brigada (recolectar y brasas). Los minijuegos de reflejos corren un poco más lentos o más vivos según el nivel (`gamePace`). Falta notarlo jugando.
- [ ] Ajustar jugando los umbrales de confianza (8, 25, 60 y 120) y lo que paga la racha.

## Minijuegos
- [ ] «¡Comedor lleno!» de a dos (0.128.0): probarlo con dos mandos de verdad y ajustar el ritmo (`DUO` en `arcade/frenzy.ts`).
- [ ] Escondidas con la pandilla (0.129.0): ya se juega en el mapa, la propone la brigada de cada zona. Falta jugarla entera con los dedos y ajustar tiempo y escondites (`hide` en `rules/expeditions.ts`).
- [ ] La misma auditoría para los minijuegos 3D. Repasar en imágenes cada paso: nada flotante, atravesado o descolocado.

## Mundo
- [ ] Más vecinos con personalidad propia, más vida en las esquinas y más incentivos para explorar.
- [ ] Texturas: las plazas ya se ven pisadas en todas las zonas (`world/plazaWear.ts`); falta mirar de cerca Represa y Reserva con el suelo nuevo.
- [ ] El Edificio X no tiene boca de Metro propia; el Restaurante y el Edificio X aún no tienen calzada.
- [ ] Piano: más folclor de dominio público, con partitura verificada.

## Rendimiento
- [ ] Aligerar carga y dibujo de los mapas más pesados (Forestal, Laboratorio) y el parón de los sombreadores al arrancar.

## Orden del proyecto
- [ ] Partir `App.tsx` por pantallas; partir `rules/campActivities.ts` y `world/level.ts`.
- [ ] Deshacer el ciclo de `sites/` y `world/` (30 archivos) y repartir el estado que aún guarda `engine/index.ts`.

# Necesita una persona con el aparato en la mano

- [ ] Oír en celular las canciones, el piano y las voces, y decir qué sube o baja. El estilo está en `src/game/audio/townBand.ts` y `calmBand.ts`.
- [ ] Jugar en celular, iPad y con mando: minijuegos, oleadas dentro y fuera, desafío de la Reserva y expediciones; anotar lo difícil, lo aburrido y lo que se vea raro.
- [ ] Jugar un día y una semana enteros y ajustar premios y precios.
- [ ] Fluidez en un celular y un iPad de verdad; guardado al volver de segundo plano; foto a Fotos en Safari.
- [ ] Botón «Apoyar»: decidir el medio de pago y qué se cuenta.
