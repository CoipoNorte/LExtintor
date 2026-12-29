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

## Focos que no molestan (pedido del usuario, prioridad)

- [ ] Mientras se hace una misión o encargo, no nace ningún foco que la interrumpa.
- [ ] Si se llega a un foco explorando sin el extintor adecuado, aparece uno que sirve desde un agujero de conejo, al lado.
- [ ] Si aun así no se apaga, lo apaga un NPC, medio acostumbrado al caos.

## La pena del mundo (pedido del usuario)

Detalles tristes y mudos, sin sermón: se ven, se pueden aliviar un poco y siguen ahí.

- [ ] Los autos arrojan basura por la ventana. Queda en la calle; se recoge con la acción, da puntos y ensucia la zona si nadie la levanta.
- [ ] Botellas y bolsas que bajan por el río y terminan en la Playa.
- [ ] Más detalles de esta clase: un perro esperando en la parada a quien no vuelve, un nido hecho con plástico, un tocón con anillos contados, un columpio vacío junto a lo quemado.

## El bus se ve y el Basural (pedido del 29-12-2026, noche)
- [ ] Animación de autobús: llega, uno se sube, se va; y al otro lado llega y uno se baja.
- [ ] Zona nueva, el Basural: al oeste de la Gasolinera, río abajo, antes de la Playa. Pequeña, con torres de basura altas como edificios, imponentes y abrumadoras. Agua verde y negra.
- [ ] Animales que dan pena: flacos, tristes, sucios. Moscas y baratas (cucarachas).
- [ ] Vecinos: un carroñero y un kiltro, entre otros, que reciclan e intentan descontaminar. Limpian todo el día y nunca termina: se aprecia su esfuerzo y se contempla, con inquietud, lo que deja la contaminación.
- [ ] Ratas que suben por las torres como si nada y sacan quesos asquerosos (broma).
- [ ] Limpiar sin fin da puntos y emblemas propios, para trajes, cosméticos y coleccionables.
- [ ] Música que evoque la planta alta del Edificio X (tercera etapa): trombones desafinados, ambiente lúgubre. Mensaje: las consecuencias del consumismo desmedido.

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
