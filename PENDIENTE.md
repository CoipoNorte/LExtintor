# Pendiente

Solo lo que falta. Lo ya hecho está en el historial de git y en `README.md`.

Reglas que siguen valiendo:
- El juego se llama **Patitas al Rescate**. Las claves internas `raton-bombero` no se cambian: guardan las partidas.
- Cada entrega se publica con `bash deploy.sh` tras una comprobación mínima: tipos y la prueba unitaria de lo tocado. Al publicarla, se borra de aquí.
- Todo es original. Nada de nombres, música, dibujos ni personajes de obras ajenas: el juego recaudará dinero. El origen de cada recurso va en `CREDITOS.md`.
- Dirección creativa: colores planos y lisos; el detalle va en objetos concretos. Fondo de todo: cuidar el medio ambiente, prevenir incendios, reforestar y usar bien el equipo de seguridad. **Solo la prevención nos puede salvar.**
- Humor propio: gags mudos, tropezones y chistes ocasionales.
- La Reserva no lleva construcciones ni música.
- Se juega sobre todo en celular, vertical y horizontal; mando y teclado, de forma ocasional (30-12-2026). Se diseña, mide y mira primero en esas dos posturas.
- El Edificio X usa la boca de Metro y la calzada del Centro; no lleva propias (30-12-2026).

Meta (29-12-2026): que sea rejugable y conocido, publicarlo y reunir dinero para la operación de un familiar.

# Por hacer

## Retomar aquí

- [ ] MiPudu (0.136.0): caja en el Basural tras recoger seis cosas, Clavija le cambia la batería en el Centro de datos y se abre desde la mochila o la pausa. Falta criarlo unos días y ajustar cada cuánto llama (`PACE.pocket`, `QUIET`), los precios de la tienda (`GOODS`) y la dificultad de «Salta troncos» y «Lluvia de bayas».

- [ ] Piedras saltarinas (0.133.2): tras el último tiro se baja por el arroyo hasta una cascada, con cordillera al fondo. Falta verlo en movimiento en un teléfono.

- [ ] Mirar en teléfono lo del 30-12-2026: finales de los minijuegos (0.135.0) y las plazuelas nuevas, «El Ascensor de Antes» (Centro) y «Hospital de Juguetes» (Basural).

Orden pedido al volver: esto, música, panel de debug y prueba a mano; luego el resto de la lista.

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

- [ ] Más detalles de esta clase. Ya están: basura que baja por el río hasta la Playa, el perro de la parada, el nido con plástico, el tocón de anillos, el columpio vacío y, desde la 0.130.0, una pieza callada por zona con su vecino al lado (`sites/quietVibes.ts`, `sites/quietKeepers.ts`). En la 0.138.0 se sumaron «Fotos tendidas» (Basural) y «La última huella» (Reserva) y en la 0.139.0, «Poste de las estaturas» (Forestal): ya están todas las zonas.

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
- Auditoría en imágenes (0.132.1), los 97 en teléfono vertical: indicaciones y barras por encima de palanca, flechas y botones; medallas bajo todas las filas de datos; aviso de girar en los apaisados. Finales (0.135.0): 31 acaban con quien jugó y un objeto suyo (`arcade/epilogue.ts`) y los 41 planos, en una foto colgada (`arcade/flat/finale.ts`). Pasos intermedios (0.137.1): los 97 vistos a mitad de partida en vertical; con palanca, el aviso y la barra ya no tapan a quien juega. En horizontal (0.138.0), también los 97: la barra de medallas ya no pisa el marco de los planos.
- [ ] Ver los finales en movimiento en un teléfono, con el cartel del resultado encima.

## Mundo
- [ ] Más vecinos con personalidad propia, más vida en las esquinas y más incentivos para explorar. Desde la 0.134.0, tres plazuelas con historia más: dos en el Laboratorio y una en la Represa (`sites/cornersStory.ts`). Con la 0.135.0, también el Centro y el Basural. En la 0.137.0, «El Paso de los Peces» (Represa) y «La Lombricera» (Basural). En la 0.140.0, «El Punto de Encuentro» (Centro) y «El Mesón del Pez Libre» (Represa).
- [ ] Calle de los Proveedores del Restaurante (0.133.0): tránsito, rotonda y tres pasos de cebra, vistos en imagen (0.134.1). Falta cruzarla en teléfono.
- [ ] Piano: en la 0.139.0 entraron «Los pollitos dicen» y «Señora Doña María», cotejadas con partitura. Seguir sumando folclor chileno solo cuando haya partitura verificada.

## Rendimiento
- [ ] Aligerar el montaje de los mapas más pesados (Forestal, Laboratorio) y el parón de los sombreadores al arrancar. Hecho: generar los mapas tarda la mitad (0.134.0); recorte de muestras de audio, de 0,86 a 0,33 s (0.136.0); en el teléfono, matas y piezas chicas con menos caras y matas escasas fundidas con su parcela: un quinto menos de vértices en los dos mapas (0.136.1). Montar sigue bloqueando unos 4 s en Forestal en el equipo de pruebas: lo que más pesa es `mergeStaticLevel`, `buildFurniture` y `createRabbit`; al arrancar, `buildMenu` y `renderHeroPortraits`. En la 0.136.2 el retrato de portada se guarda entre visitas (casi 1 s menos desde la segunda) y modelar vecinos cuesta un tercio menos. En la 0.139.1 los pinos, la maleza y las flores comunes salen de un molde (`furniture/thicket.ts`): montar el Forestal baja cerca de un 9 % (de 3,9 a 3,6 s, medida con ruido). En la 0.140.0 también los árboles nativos, con su veta y su copa por partes: el Forestal pasa de 31.000 a 18.900 piezas y monta en 3,5 s donde antes de los moldes eran 4,25. Falta medir en un teléfono real.

## Orden del proyecto
Hecho en la 0.133.1: `world/level.ts` partido en tres y ningún ciclo de importación.

- [ ] Seguir partiendo `App.tsx`: en la 0.135.1 salieron sonido, sensores y atajos (`src/hooks/`); lo que queda son conexiones a pantallas que ya tienen su archivo.
- [ ] Seguir repartiendo el estado que guarda `engine/index.ts` (1992 líneas): en la 0.140.0 salió calmar y despedir vecinos (`calming.ts`); en la 0.139.0 salieron el escenario fijo (`scenery.ts`), los mandos de minijuegos (`activityInput.ts`) y la bienvenida de zona (`welcome.ts`); en la 0.135.2 salieron los extintores a mano (`holster.ts`) y las golosinas (`treats.ts`).

# Necesita una persona con el aparato en la mano

- [ ] Oír en celular las canciones, el piano y las voces, y decir qué sube o baja. El estilo está en `src/game/audio/townBand.ts` y `calmBand.ts`.
- [ ] Jugar en celular, iPad y con mando: minijuegos, oleadas dentro y fuera, desafío de la Reserva y expediciones; anotar lo difícil, lo aburrido y lo que se vea raro.
- [ ] Jugar un día y una semana enteros y ajustar premios y precios.
- [ ] Fluidez en un celular y un iPad de verdad; guardado al volver de segundo plano; foto a Fotos en Safari.
- [ ] Botón «Apoyar»: decidir el medio de pago y qué se cuenta.
