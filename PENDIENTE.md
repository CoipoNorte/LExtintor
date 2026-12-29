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

## Música

Hecho en la 0.124.0: dos piezas o más por escena (casi siempre tres), 13 canciones nuevas, 27 puentes y una vuelta de pregunta y respuesta; las propias duran unos dos minutos y medio. La tabla de escena → piezas está en `musicPlan.ts`, y en el panel de debug (Música) se elige qué suena.

- [ ] Oírla de verdad y decir cuáles gustan y cuáles no: aquí solo se han medido volumen, afinación y duración, no se han escuchado con oídos.
- [ ] Las bandas de los minijuegos (`bandSongs.ts`) siguen siendo las de antes.
- Carácter pedido, para lo que venga: Animal Crossing solo en espíritu, nada ajeno; lo sentimental, solo en lo silvestre; Reserva, sin música; nunca deprimente.

## Prueba a mano (pedido 29-12-2026)

- [ ] Jugar de verdad la progresión de principio a fin, con ayuda del debug: inicio, Primeros pasos, cada zona y su misión, casa, minijuegos y final. Mirar la pantalla en teléfono vertical y horizontal, y anotar aquí cada fallo.
- [ ] De lo nuevo: cruce a nado y piscina con los dedos, tarjeta de misión y «Llévame», losas en los ríos, transporte, mochila con objetos de misión y pícnic a solas y acompañado.

## La pena del mundo (pedido del usuario)

Detalles tristes y mudos, sin sermón: se ven, se pueden aliviar un poco y siguen ahí.

- [ ] Más detalles de esta clase. Ya están: basura que baja por el río hasta la Playa, el perro de la parada, el nido con plástico, el tocón de anillos y el columpio vacío.

## La Reserva y los aros
- [ ] La Reserva se ve como el área que hay dentro del aro del Forestal. El aro de la Reserva lleva a la misma área, por el otro extremo.
- [ ] El aro está roto: se repara con cuidados del lugar y superando los desafíos de focos, hasta el gran incendio provocado (quieren erradicar el lugar). Mucho empeño aquí.

## Círculo de juego: hacer → ganar → casa → hacer más
- [ ] Tareas diarias ampliadas, con recompensas y razones para volver.
- [ ] Más cosas que comprar para mejorar y decorar el hogar; y que el hogar abra actividades nuevas de casa.
- [ ] Progresión dentro de cada zona: focos y actividades simples primero, y más difíciles al ir ayudando (el orden de lugares ya está en `rules/journey.ts`).
- [ ] Medir cuánto sabe quien juega (por temas) y mostrarlo.
- [ ] Enseñar más: cuidado del medioambiente, prevención de focos, etc.

## Menús y tutorial
- [ ] Repasar en teléfono vertical y horizontal: mochila, agenda, récords, tiendas y Mapa de la ciudad tumbado.

## Minijuegos
- [ ] «¡Comedor lleno!»: dos jugadores en el mismo equipo y reto del día con tarjeta para compartir.
- [ ] Escondidas: actividad completa en 3D dentro del mapa.
- [ ] La misma auditoría para los minijuegos 3D. Repasar en imágenes cada paso: nada flotante, atravesado o descolocado.

## Mundo
- [ ] Más vecinos con personalidad propia, más vida en las esquinas y más incentivos para explorar.
- [ ] Texturas: faltan por revisar Gasolinera, Fundidora, Laboratorio, Represa y Reserva junto al Forestal.
- [ ] El Edificio X no tiene boca de Metro propia; el Restaurante y el Edificio X aún no tienen calzada.
- [ ] Piano: más folclor de dominio público, con partitura verificada.

## Rendimiento
- [ ] Aligerar carga y dibujo de los mapas más pesados (Forestal, Laboratorio) y el parón de los sombreadores al arrancar.

## Orden del proyecto
- [ ] Partir `App.tsx` por pantallas; partir `rules/campActivities.ts` y `world/level.ts`.
- [ ] Deshacer el ciclo de `sites/` y `world/` (30 archivos) y repartir el estado que aún guarda `engine/index.ts`.
- [ ] `homes.test.ts` espera casas en la Reserva y no debe haberlas; `ambience.test.ts` mide velocidad y falla con el equipo cargado.

# Necesita una persona con el aparato en la mano

- [ ] Oír en celular las canciones, el piano y las voces, y decir qué sube o baja. El estilo está en `src/game/audio/townBand.ts` y `calmBand.ts`.
- [ ] Jugar en celular, iPad y con mando: minijuegos, oleadas dentro y fuera, desafío de la Reserva y expediciones; anotar lo difícil, lo aburrido y lo que se vea raro.
- [ ] Jugar un día y una semana enteros y ajustar premios y precios.
- [ ] Fluidez en un celular y un iPad de verdad; guardado al volver de segundo plano; foto a Fotos en Safari.
- [ ] Botón «Apoyar»: decidir el medio de pago y qué se cuenta.
