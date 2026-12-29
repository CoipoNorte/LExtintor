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

## Progreso: el mundo se descubre (pedido del 29-12-2026, prioridad)
- [ ] Partida nueva: tutorial → Centro → turno en el Edificio X → Forestal → (Fundidora, Restaurante, Centro de datos y Gasolinera a la vez) → Laboratorio → Reserva, cuando se hayan visitado y ayudado todas las demás.
- [ ] Playa y Represa: siempre alcanzables en bus; hay que visitarlas para que salgan en el menú.
- [ ] Un lugar sale en el menú al llegar y hablar. Sin descubrir: ni viaje, ni misiones suyas, ni vivienda.
- [ ] Arcade aparte: Edificio X (partidas rápidas, muchos puntos) y «Reserva en apuros» (sin victoria posible: se salva lo que se pueda; al final entran las compañías y uno mira).

## Cumplir misiones debe sentirse
- [ ] Al terminar: el personaje salta de alegría, suben los puntos y monedas, y mensaje de quien la encargó.
- [ ] Entregar la misión hablando con quien la encargó.

## La Reserva y los aros
- [ ] La Reserva se ve como el área que hay dentro del aro del Forestal. El aro de la Reserva lleva a la misma área, por el otro extremo.
- [ ] El aro está roto: se repara con cuidados del lugar y superando los desafíos de focos, hasta el gran incendio provocado (quieren erradicar el lugar). Mucho empeño aquí.

## Círculo de juego: hacer → ganar → casa → hacer más
- [ ] Tareas diarias ampliadas, con recompensas y razones para volver.
- [ ] Más cosas que comprar para mejorar y decorar el hogar; y que el hogar abra actividades nuevas de casa.
- [ ] Progresión: empezar con actividades y focos simples; lo difícil se abre al completar actividades de distintos tipos y apagar focos.
- [ ] Medir cuánto sabe quien juega (por temas) y mostrarlo.
- [ ] Enseñar más: cuidado del medioambiente, prevención de focos, etc.

## Menú de depuración
- [ ] Al día con todo lo nuevo: día, hora, clima, estación, progreso, misiones, aro, mejoras del personaje, dinero, música… todo lo que se pueda.

## Menús y tutorial
- [ ] Repasar en teléfono vertical y horizontal: mochila, agenda, récords, tiendas y Mapa de la ciudad tumbado.
- [ ] Añadir a «Primeros pasos» las tiendas y decorar la casa.

## Minijuegos
- [ ] «¡Comedor lleno!»: dos jugadores en el mismo equipo y reto del día con tarjeta para compartir.
- [ ] Escondidas: actividad completa en 3D dentro del mapa.
- [ ] Lista `DEBTS` de la auditoría: Piedras del río y Escondidas (pantalla congelada), Cálculo e Inglés (dibujo pobre), La cuadrilla del cerro (oro a ciegas), las dos charlas y la excursión.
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

- [ ] Oír en celular las canciones, el piano y las voces, y decir qué sube o baja. El estilo está en `src/game/audio/calmBand.ts`.
- [ ] Jugar en celular, iPad y con mando: minijuegos, oleadas dentro y fuera, desafío de la Reserva y expediciones; anotar lo difícil, lo aburrido y lo que se vea raro.
- [ ] Jugar un día y una semana enteros y ajustar premios y precios.
- [ ] Fluidez en un celular y un iPad de verdad; guardado al volver de segundo plano; foto a Fotos en Safari.
- [ ] Botón «Apoyar»: decidir el medio de pago y qué se cuenta.
