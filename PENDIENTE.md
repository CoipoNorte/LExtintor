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

## Cosas que se encuentran, se reparan y se usan (pedido 29-12-2026)

- [ ] Escúter eléctrico roto: aparece tras hacer muchas misiones del Basural. Lo repara el mecánico de la Gasolinera.
- [ ] Reparado: moverse rápido, 1 minuto de uso y 30 s de recarga. Al descargarse, quien juega se baja solo y vuelve a la mochila.
- [ ] Mejora en el parque eólico de la Represa: los trabajadores instalan un panel solar y un recolector de aire que lo enfría. Sin límite de uso; se guarda solo tras 5 s quieto.
- [ ] Mochila: Cámara y Álbum arriba, de fácil acceso; el escúter y lo equipable, ahí mismo.
- [ ] Inflable de patito pinchado, en el Restaurante. En el lago de la Represa, un campista con inflables vende parches; se repara y hace nadar más rápido. Se pone solo al entrar al agua si está equipado desde la mochila.
- [ ] Kit de buceo: aparece al azar en la arena de la Playa, girando para que se note especial. Permite bucear libre, sin misión ni recompensa, para ver de cerca la fauna y flora del mar y del lago.
- [ ] Durante los derrames de la Playa el agua se tiñe más, también la del mar.

## Mejoras de extintores, resistencia y líneas de bus (pedido 29-12-2026, lo primero tras publicar el Basural)

- [ ] Tiempo estándar para apagar un foco: el triple que en 0.119.0 (segundo pedido del 29-12-2026: «somos novatos»). Ajustar los relojes de las oleadas para que se pueda ganar.
- [ ] 10 niveles de mejora por tipo de extintor. Dónde se mejora: A en el Forestal, B en la Gasolinera, BC en el Centro de datos, D en la Fundidora, K en el Restaurante, ABC en el Laboratorio.
- [ ] El ABC se mejora haciendo misiones en todo el mundo y pasando la Sala de pruebas (abajo).
- [ ] Habilidad general: 20 niveles que reducen mucho lo que cuesta controlar un foco.
- [ ] Resistencia al calor: 20 niveles. Sin mejorar se pierde con 5 focos a la vez; con los 20, se aguantan hasta 12.
- [ ] Alcance del chorro: hasta +30 % en el nivel 20. Todo progresivo, con una escala que tenga sentido.
- [ ] La charla de mejoras, en el centro de la Estación 19, explica todos los niveles y dónde se sube cada uno.
- [ ] Sala de pruebas del Laboratorio, una por cada nivel del ABC: científicos de Nube Oscura miran desde un vidrio de doble fondo; habitaciones divididas (cocina, living con sillón, computadora). Suena «pi, pi, pi», se encienden focos y hay que apagarlos sin parar. A más nivel, más focos, más difícil y sala más grande.
- [ ] Buses, línea Roja (urbana): Centro, Fundidora, Gasolinera, Centro de datos. Línea Azul: Playa, Represa, Reserva, Basural y Forestal. Ojalá en dos paradas distintas.
- [ ] Al Forestal también se llega en bus, no solo en Metro: es un parque.

## La pena del mundo (pedido del usuario)

Detalles tristes y mudos, sin sermón: se ven, se pueden aliviar un poco y siguen ahí.

- [ ] Botellas y bolsas que bajan por el río y terminan en la Playa.
- [ ] Más detalles de esta clase: un perro esperando en la parada a quien no vuelve, un nido hecho con plástico, un tocón con anillos contados, un columpio vacío junto a lo quemado.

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
