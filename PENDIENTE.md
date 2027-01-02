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

## Tanda 7 (pedida 02-01-2027)

- [ ] Acto 7 de la Aventura: Playa y Basural. El 6 (Reserva, Represa, aprendices y walkie-talkie) sale en la 0.153.0. Al llegar el 7, las llaves de Playa y Basural siguen saliendo de «costa», última misión del 6.
- [ ] Más humor, a lo largo del juego. En la 0.152.0: tres gags mudos («pase», «cielo», «bumeran»), ocurrencias bajo el nombre del lugar (`dialogue/quips.ts`) y la reunión inicial. Sigue en los textos de la tanda 7.

## Progreso, monedas y emblemas (pedido 30-12-2026)

El juego se basa en progreso. Decidido por el usuario:

- **Una sola moneda, la general**: con ella se compra todo (objetos, decoración, trajes y los personajes de pago). Los emblemas dejan de ser moneda.
- **Los emblemas son reputación**: se reciben de un vecino al ganarse su confianza, con actividades o por historia. No se gastan.
- **Cada emblema da acceso** a lo que ese vecino ofrece: uno puede abrir su tienda, otro sus habilidades, según corresponda.
- **Comercio limitado al principio**, todo segmentado y mostrado solo cuando hace falta. La Aventura no puede estar abierta entera desde el inicio: se enseña de a poco.
- El orden de lo que se abre lo marca el documento `Historia`. No leerlo hasta que el usuario lo diga; avisarle cuando los demás pendientes estén hechos.

- [x] 0.144.0: todo cuesta monedas; los emblemas son confianza, no se gastan y las partidas guardadas la conservan. Con 3 de confianza el vecino da el emblema que abre su tienda; con 12, el que enseña su oficio.
- [ ] Emblemas ganados por historia, y vendedores sin emblema (Dedal, Pitón, Tuerca…): hoy venden desde el principio. Espera a `Historia`.
- [ ] Apertura gradual de la Aventura (espera a `Historia`). Plan de 8 tandas: la 1, transiciones, salió en la 0.146.0 (cinco formas de telón, tarjetas de los actos 1 y 2, y lo que se retira se desvanece). La 2, llaves y misiones, salió en la 0.147.0: 16 misiones de los actos 1 y 2 con el contenido que ya había; lo de los actos 3 a 8 se abre junto al terminar el 2, hasta que lleguen sus tandas. La 3, mejoras y acompañantes, salió en la 0.148.0; los juegos que solo se abren con alguien al lado se reparten en sus actos. La 4, actos 1 y 2 completos, salió en la 0.149.0: 31 misiones, con escenas propias (humo en la esquina, flores y macetas de la 19, premios bajo el cemento, el Halo y el ataque al bosque); los guardados de antes siguen donde iban. La 5, actos 3 y 4, sale en la 0.150.0: 38 misiones más (69 en total). La Gasolinera y el Centro de datos se hacen en el orden que se quiera; el Restaurante se abre en el acto 4, y el resto de la ciudad, al terminarlo. Los juegos «con acompañante» se juegan con el vecino que los ofrece; no se exige llevarlo del brazo. La 6, acto 5, sale en la 0.151.0: 31 misiones más (100 en total), con animales que huyen, la sala de Juan Pudoo, hongos, carpas veterinarias y la ronda con Lola. Sigue, ya pedida, la 7 (actos 6 y 7); falta pedir la 8.

## Música

Hecho en la 0.124.0: dos piezas o más por escena (casi siempre tres), 13 canciones nuevas, 27 puentes y una vuelta de pregunta y respuesta; las propias duran unos dos minutos y medio. La tabla de escena → piezas está en `musicPlan.ts`, y en el panel de debug (Música) se elige qué suena.

- Carácter pedido, para lo que venga: Animal Crossing solo en espíritu, nada ajeno; lo sentimental, solo en lo silvestre; Reserva, sin música; nunca deprimente.

## Prueba a mano (pedido 29-12-2026)

Recorrido y arreglado (0.124.1), en teléfono vertical y tumbado: partida nueva, tutorial, reunión, Edificio X, vuelta a la plaza, llegada a las once zonas, misión con «Llévame», mochila, nado y pícnic a solas.

Recorrido en la 0.140.2, en teléfono vertical: pícnic acompañado hasta recoger, piscina, bus y Metro de una zona a otra; los siete vados del Forestal tienen paso (comprobado por ruta, sin cruzarlos a pie). Arreglado: la mesa del pícnic ya no se aclara mientras se come y, al llegar en Metro, el botón principal es «Salir a la calle».

Edificio X (0.140.2): focos, escalera y paso al piso 2; y el piso 30 con azotea y final. Los pisos 3 a 29 no se jugaron uno a uno. Arreglado: el cartel del último piso dice «AZOTEA» y en el teléfono ya no sale la pista «Enter».

## La pena del mundo (pedido del usuario)

Detalles tristes y mudos, sin sermón: se ven, se pueden aliviar un poco y siguen ahí.

- [ ] Más detalles de esta clase. Ya están: basura que baja por el río hasta la Playa, el perro de la parada, el nido con plástico, el tocón de anillos, el columpio vacío y, desde la 0.130.0, una pieza callada por zona con su vecino al lado (`sites/quietVibes.ts`, `sites/quietKeepers.ts`). En la 0.138.0 se sumaron «Fotos tendidas» (Basural) y «La última huella» (Reserva) y en la 0.139.0, «Poste de las estaturas» (Forestal): ya están todas las zonas.

## La Reserva y los aros

Hecho en la 0.125.0: el aro de la Reserva está roto en siete piedras (cuatro por los cuidados del lugar, tres por los desafíos Chispas, Viento puelche y El gran incendio). Entero, cruza al bosque antiguo por su otro extremo, y de vuelta.

## Círculo de juego: hacer → ganar → casa → hacer más

Hecho en la 0.126.0: seis encargos al día y racha, hoja «Saber» (39 preguntas, 7 temas), 14 labores de casa que abren los muebles, tres muebles nuevos y cinco niveles de confianza por zona (`rules/zoneLevel.ts`).

## Minijuegos
- Auditoría en imágenes (0.132.1), los 97 en teléfono vertical: indicaciones y barras por encima de palanca, flechas y botones; medallas bajo todas las filas de datos; aviso de girar en los apaisados. Finales (0.135.0): 31 acaban con quien jugó y un objeto suyo (`arcade/epilogue.ts`) y los 41 planos, en una foto colgada (`arcade/flat/finale.ts`). Pasos intermedios (0.137.1): los 97 vistos a mitad de partida en vertical; con palanca, el aviso y la barra ya no tapan a quien juega. En horizontal (0.138.0), también los 97: la barra de medallas ya no pisa el marco de los planos.

## Mundo
- [ ] Más vecinos con personalidad propia, más vida en las esquinas y más incentivos para explorar. Desde la 0.134.0, tres plazuelas con historia más: dos en el Laboratorio y una en la Represa (`sites/cornersStory.ts`). Con la 0.135.0, también el Centro y el Basural. En la 0.137.0, «El Paso de los Peces» (Represa) y «La Lombricera» (Basural). En la 0.140.0, «El Punto de Encuentro» (Centro) y «El Mesón del Pez Libre» (Represa). En la 0.141.0, «Correo de las Botellas» y «Cine La Tapa» (Basural). En la 0.142.0, «La Puerta de Atrás» (Centro) y «Objetos Devueltos por el Mar» (Playa). En la 0.143.0, «La Olla de Todos» (Restaurante) y «La Banca de los Guantes» (Fundidora). En la 0.145.0, «El Turno del Agua» (Represa) y «La Semilloteca» (Laboratorio). Al colocar otra, mirarla en el juego: las pruebas no ven si la tapa una calle o le crecen juncos. Ojo: `pot` es una olla, no una maceta.
- [ ] Piano: en la 0.139.0 entraron «Los pollitos dicen» y «Señora Doña María», cotejadas con partitura. Seguir sumando folclor chileno solo cuando haya partitura verificada: buscada otra vez el 30-12-2026 («Arroz con leche», «Vamos pastorcitos», «En el portal de Belén»), sin encontrar ninguna; la pista es el libro de Juan Pérez Ortega, «Música folklórica infantil chilena» (1976).

## Rendimiento
- [ ] Aligerar el montaje de los mapas más pesados (Forestal, Laboratorio) y el parón de los sombreadores al arrancar. Hecho: generar los mapas tarda la mitad (0.134.0); recorte de muestras de audio, de 0,86 a 0,33 s (0.136.0); al abrir el juego el fondo es siempre un interior o la oficina: el parón más largo baja de hasta 7,9 a 1,9 s (0.140.1); en el teléfono, matas y piezas chicas con menos caras y matas escasas fundidas con su parcela: un quinto menos de vértices en los dos mapas (0.136.1). Montar sigue bloqueando unos 4 s en Forestal en el equipo de pruebas: lo que más pesa es `mergeStaticLevel`, `buildFurniture` y `createRabbit`; al arrancar, `buildMenu` y `renderHeroPortraits`. En la 0.136.2 el retrato de portada se guarda entre visitas (casi 1 s menos desde la segunda) y modelar vecinos cuesta un tercio menos. En la 0.139.1 los pinos, la maleza y las flores comunes salen de un molde (`furniture/thicket.ts`): montar el Forestal baja cerca de un 9 % (de 3,9 a 3,6 s, medida con ruido). En la 0.140.0 también los árboles nativos, con su veta y su copa por partes: el Forestal pasa de 31.000 a 18.900 piezas y monta en 3,5 s donde antes de los moldes eran 4,25. En la 0.141.0, también los árboles corrientes (`furniture/commonTree.ts`): un 13 % menos de montaje en el Forestal, comparado con la 0.140.3 en la misma sesión. En la 0.141.1 las grabaciones de audio se preparan de una en una al llegar a una zona: en el Laboratorio, de 11-13 a 8 fotogramas de más de 100 ms en los primeros seis segundos. En la 0.142.1, ventanas, vitrinas y jardineras del Centro salen de molde: de 7.248 a 4.558 piezas y montaje de 4,28 a 3,94 s de media. En la 0.145.0, los 197 gigantes de la Reserva comparten 37 moldes: armarlos baja de unos 600 a unos 230 ms (medido en Node) y sus vértices en memoria, de 645.000 a 98.000. Falta medir en un teléfono real.

## Orden del proyecto
Hecho en la 0.133.1: `world/level.ts` partido en tres y ningún ciclo de importación.

- [ ] Seguir partiendo `App.tsx` (763 líneas; en la 0.146.0 los cambios de pantalla pasaron por `useScene`): en la 0.145.0 salió el vestuario (`useWardrobe`); en la 0.143.1 salieron los récords (`useRecords`); en la 0.142.1 salieron los paneles que se abren sobre la partida (`useSheets`); en la 0.140.1 salieron avisos, preferencias y mandos (`useToasts`, `usePrefs`, `useHands`) y se juntó la recogida de pantallas (`tidy`).
- [ ] Seguir repartiendo el estado que guarda `engine/index.ts` (1402 líneas): en la 0.145.0 salieron los gestos del lienzo (`canvasGestures.ts`), los sombreadores (`shaderWarmth.ts`), el paseo de naturaleza (`natureStroll.ts`) y el fondo del menú (`menuBackdrop.ts`); en la 0.143.1 salieron álbum, herbario y Flora (`natureBooks.ts`), las pistas (`hints.ts`) y dos carteles dibujados (`render/tokenSprites.ts`); en la 0.141.1 salieron el campamento (`campKeeper.ts`) y los descuidos (`mishaps.ts`); en la 0.140.3 salieron escombros (`rubble.ts`), camino marcado (`waymark.ts`) y lo del bosque antiguo (`wildAir.ts`); en la 0.140.0 salió calmar y despedir vecinos (`calming.ts`); en la 0.139.0 salieron el escenario fijo (`scenery.ts`), los mandos de minijuegos (`activityInput.ts`) y la bienvenida de zona (`welcome.ts`); en la 0.135.2 salieron los extintores a mano (`holster.ts`) y las golosinas (`treats.ts`).

# Aceptado sin probar en aparato (30-12-2026)

El usuario dio por hecho lo que pedía oídos, manos o decisión suya: música, teléfono y mando de verdad, crianza de MiPudu, precios, dificultad y botón «Apoyar». No se le vuelve a pedir; si quiere cambiar algo, avisa.

