# Pendiente (pedido del 22-12-2026)

Cada entrega se prueba completa y se publica con `bash deploy.sh`.

Hecho en 0.21: controles, asientos, canoa, troncos, balones, burbujas, cuadros, libros y extintor equivocado.

Nombre nuevo elegido el 23-12-2026: **Patitas al Rescate** (las claves internas `raton-bombero` no se cambian: guardan las partidas).

Hecho en 0.22: vuelos de entrada, sugerencia del tutorial, carpas por dentro, casona, flores, personalidad y gestos.

Hecho en 0.23: Lola y Anya como compañeras, sendero al otro lado del arroyo, aro de piedra y bosque antiguo con sus seis momentos por hora.

Hecho en 0.24: sendero recreativo. Carpa de Flora, fogata y troncos tallados, pícnic, paletas, nubes, pesca y competencia, galería de arco, carrera de canoas, búsqueda de las 19 tallas del Halo (traje de madera), clases de jardinería (Flora), el foco de Encino y, con Lola o Anya, caracoles, pájaros y abejas. Además, orejas y caras de Risco, Brinca, Canelo y Moka, y giroscopio para mirar en primera persona.

Hecho en 0.25: Forestal ampliado a 104×90 con seis arroyos conectados. Viñedo y bodega, cocina con ollas gigantes y mesas largas, peques, huerta con minijuego de zanahorias, frutales que se riegan y canastas que se quedan en los manteles hasta el pícnic.

Hecho en 0.26: actividades del Forestal. Hormigas en primera persona, álbum de quince aves con Lola o Anya (Disfraz de Ave) y rescate de bichitos protegidos con Caléndula.

Hecho en 0.27: laboratorio secreto. Clases con aspecto de laboratorio, puerta oculta frente a la salida, pasillo con espejos de doble cara, seis salas con doce científicos y aparatos absurdos, planos del Extintor X, poder del queso y jaula con el Momo malvado (traje «Blanco y negro»).

## G. Correcciones (pedido del 23-12-2026)

### G1. Jardinería con Flora (empieza en el huerto)
- [ ] Empieza como siempre: se habla con Flora y nos manda al huerto. Allí nos da una pala y una maceta para flores.
- [ ] El extintor se cambia por la pala (mano izquierda) y la maceta (en la espalda).
- [ ] Flora explica que su amiga abeja ayudará a buscar las flores. Hay que seguirla mientras vuela en varias direcciones; si la perdemos, vuelve, nos reclama por lentos y continúa.
- [ ] Al llegar aparecen flores muy llamativas. Con el botón de acción A (el del extintor) se usa la pala y la flor pasa a la maceta.
- [ ] Se lleva la flor al huerto y se replanta. Se repite las veces necesarias hasta la recompensa de Flora (comprobar en el código cuál es la actual).
- [ ] Para dejarlo antes: hablar con Flora en la huerta y recuperar el extintor.

### G2. Arqueología con Flora
- [ ] Misma mecánica: seguimos a Flora y nos da la pala y, en vez de maceta, una caja de arqueólogo de madera reforzada, acolchada y equipada para preservación.
- [ ] Guía un hada al estilo de Zelda que se presenta como «Luciérnaga Extraña», nos llama con «¡Hey, look!» y hay que seguirla.
- [ ] Se desentierra Chatarra Milenaria o Estatuilla Antigua. Al llevar la estatuilla a Flora, una animación muestra cómo la limpia para ver qué es.
- [ ] Si resulta ser Chatarra Milenaria: la usa de abono de calidad y da pocos puntos. Si es Estatuilla Milenaria: da muchos puntos y pasa a su colección.
- [ ] Para terminar: hablar con Flora y recuperar el extintor.

### G3. Minijuegos
- [ ] Transiciones al entrar en un minijuego y entre minijuegos (por ejemplo, el arco): hay saltos bruscos de elementos en pantalla y de escenas.
- [ ] Tiro con arco (los dos): mejorarlos y hacerlos más divertidos.
- [ ] Carrera de caracoles: muchos toques repetidos para dar velocidad al caracol.
- [ ] Salto de la abeja: control por toque izquierda/derecha, arrastre o giroscopio, según lo elegido en Configuración.
- [ ] Pesca: más cosas que pescar (peces, tiburones, calamares, zapatos y otras divertidas y hermosas).
- [ ] Carrera de canoas: más emocionante.
- [ ] Paletas: estilo Wii Sports, solo con el joystick para colocarse.
- [ ] Zanahorias: ajustar la vista.
- [ ] Uvas: recolector con una canasta grande. El dueño del viñedo, muy descuidado, las lanza en distintas direcciones y hay que atajarlas mientras caen del cielo; por eso siempre necesita ayuda.

### G4. Escenario
- [ ] Puentes demasiado arqueados: hacerlos más normales, porque se ve raro al cruzarlos.

## Rendimiento
- [ ] La portada tarda mucho en arrancar en equipos lentos (16 s hasta estar lista en una medición de la 0.21; falta comparar con la 0.20 por separado): en 0.22 ya se une el nivel sin copias y los retratos no bloquean; falta medir la mejora.
