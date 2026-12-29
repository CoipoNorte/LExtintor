import type { ScenarioId } from "../world/scenarios";

/**
 * Lo primero que se oye en cada zona: alguien de allí explica, en pocos pasos,
 * a qué se viene, cómo funciona y con quién se puede hablar. Sale una vez y se
 * puede repetir preguntándole.
 */
export interface ZoneIntro { host: string; steps: readonly string[] }

export const ZONE_INTROS: Partial<Record<ScenarioId, ZoneIntro>> = {
  forest: { host: "Nickolai", steps: [
    "¡Ah, tú eres la nueva incorporación! Soy Nickolai, zorro bombero. En la ciudad hay demasiados focos por culpa de esas empresas, y nadie se acostumbra a eso en un día. Por eso estás aquí: para formarte con calma.",
    "Tu objetivo: que el bosque siga verde. Cuando quieras practicar, habla con el Conejo Bombero en el centro. Él lanza las oleadas de focos, y entre una y otra nadie te mete prisa.",
    "En una oleada, acércate al foco y mantén apretado el botón de apagar, apuntando a la base. Mira qué arde y elige el extintor: el equivocado no sirve. Y si alguien se asusta, un toque a su lado y se espabila.",
    "¿Ves esa moneda que flota sobre algunas cabezas? Quien la lleva te propone actividades: arco, tenis, guerra de agua, huerta… Cada cual paga con sus propias fichas y te las cambia por cosas suyas.",
    "Quien no lleva moneda también tiene mucho que contar. Habla con quien te apetezca. Y si al acercarte a algo sale un botón, pruébalo: bancos, canoas, tiendas, el mirador…",
    "Al otro lado del río hay viñedo, huerta, prado y un bosque muy, muy viejo. Explora sin miedo. Yo ando por aquí: pregúntame lo que sea o pídeme que te acompañe. ¡A entrenar!",
  ] },
  gasolinera: { host: "Bidón", steps: [
    "¡Alto ahí! Motor apagado y teléfono guardado. Ya. Soy Bidón, el encargado. Aquí no arde la gasolina: arden sus vapores, y no avisan.",
    "Antes de apagar, corta: los postes rojos son la parada de emergencia y cierran los surtidores. Para un derrame, arena del cajón. Para líquidos, espuma o polvo; para tableros, CO₂.",
    "El Conejo Bombero, en la entrada, lanza las oleadas de focos. Chispita y yo llevamos una moneda encima: con eso sabes que tenemos faena de la divertida. Y mira bien todo lo que tenga botón. ¡Con cuidado!",
    "¡Y sal de aquí! Al sur, mi pueblo, Villa Retén; al oeste, el humedal; al norte, un bosque que ardió. Lo que gotea en mis surtidores acaba en ese arroyo. Ayuda a los vecinos y pídeles un paseo: esconden secretos.",
  ] },
  cocina: { host: "Juan Chonguito", steps: [
    "¡Bienvenida sea tu hambre! Soy Juan Chonguito, y esto es LomitosAlpaso. Entra por la puerta roja cuando quieras: dentro manda Bruno. Su regla, la única que grita: al aceite ardiendo, NUNCA agua.",
    "Allí dentro, si algo prende: tapa puesta y gas cerrado con la llave de corte. Luego, extintor K para las grasas. Si lo que arde es un enchufe, CO₂. Un trapo o una caja, con agua o polvo.",
    "El Conejo Bombero lanza las oleadas de focos: aquí en la terraza y también dentro. Quien lleva una moneda encima tiene un minijuego para ti y paga en gorros de chef. Los demás invitan a charla. ¡Y prueba todo, menos los cuchillos!",
    "¡Y pasea! Todos los caminos salen de esta fuente. Al sur está el mercado; al oeste, las huertas; al norte, el monte; al este, el río. Lo que sale de esta cocina llega a todos. Ayuda a los vecinos, pídeles un paseo y verás qué esconden.",
  ] },
  servidores: { host: "Acceso", steps: [
    "Nombre, motivo de la visita y número de pata. Soy Acceso, recepcionista. Detrás de mí, el centro de datos de Nube Oscura: mil máquinas, mucho calor y muy pocas ganas de gastar en seguridad. Se entra por esa puerta.",
    "Dentro, si arde una fila, córtale la corriente antes de nada. Mientras tenga corriente, el fuego vuelve. Después, CO₂: apaga y no moja. Agua aquí, jamás.",
    "El Conejo Bombero lanza las oleadas, aquí en la plaza o dentro. Quien lleva una moneda encima tiene faena para ti, y Tronco, el informático, paga en chips. Y yo no he dicho nada: quieren talar el Forestal. Dentro hay cinco pruebas. Fotografíalas y llévaselas.",
    "Y pasea por los alrededores, que aquí se respira. Al sur, la Colonia Antena; al oeste, el embalse que se beben estas máquinas; al este, el observatorio; al norte, el bosque. Ayuda a los vecinos y pídeles un paseo.",
  ] },
  centro: { host: "Copihue", steps: [
    "¡Bienvenida sea tu cola! Soy Copihue y administro el centro. Lo de atrás es el Edificio X: por esa puerta entras a tu turno de siempre. Lo demás son dos docenas de locales. Cada uno con su puerta, su gente y sus cosas: entra sin miedo.",
    "Al poniente, hospital, supermercado y la plaza de los juegos; al oriente, colegio, biblioteca, cine y la galería de ropa. En cada local hay algo que hacer, y quien lo atiende paga con su propia insignia. Quien lleva una moneda encima tiene faena para ti.",
    "El Conejo Bombero lanza las oleadas. En la plancha, extintor K; en los enchufes, CO₂; en el cartón, agua o polvo. Hay de todos repartidos. Y para cruzar la avenida, por la cebra: los autos paran.",
    "El Metro sale de esta plaza y da la vuelta a toda la ciudad. Al sur, el parque del canal, la Compañía 33 y la Compañía 19, tu base: allí se entrena con fuego de verdad. Ayuda a los vecinos y pídeles un paseo.",
  ] },
  laboratorio: { host: "Bigotes", steps: [
    "¡Alto! Credencial… Ah, eres de los de casco. Pasa, pasa. Soy Bigotes, portería. Este es el Laboratorio Nube Oscura: aquí se prueba todo. Desde que mandan los conejos, se prueba bien.",
    "Dentro hay líquidos que arden, aparatos enchufados y hasta metales. Mira la etiqueta antes de elegir extintor: CO₂ o polvo para casi todo, y el D, para el magnesio. Agua, solo en la huerta.",
    "Al poniente, la Sala de Química; al oriente, la Tienda de la Ciencia. Bajando, el Museo de los Errores, con excursión semanal a lo que NO hay que hacer, y la Casa de los Conejos. Todos pagan con probetas.",
    "Y fuera, la Gran Madriguera, el cerro que estamos replantando y el estero que bajaba morado. Zarza, Brinco y la doctora Eco esconden secretos: pídeles un paseo. ¡Y no des de comer a nadie después de las seis!",
  ] },
  playa: { host: "Timonel", steps: [
    "¡Fin del recorrido! Soy Timonel, chofer del bus. Esto es Caleta Pilpilén. Puedes mojarte las patas en la orilla; más adentro cubre. Mira la bandera antes, que Marejada no repite.",
    "En la arena hay vóley contra un cangrejo muy serio y una excavación de verdad: pincel, paciencia y nada de golpes. En el Museo de la Marea te cuentan lo que encuentres. Y en Rescate Marino siempre falta una pata más.",
    "El Conejo Bombero lanza las oleadas: carritos con aceite, botes con bencina y pasto seco en la duna. Extintor K, B y A. Todos pagan con perlas, y las perlas se cambian por cosas de playa.",
    "Al poniente, botes y dunas; al sur, la caleta; al oriente, por el puente, el faro y sus pozas. Hay cuatro encargos para dejar esto mejor de como estaba. Cuando quieras volver, el bus espera junto a la plaza.",
  ] },
  represa: { host: "Cuesta", steps: [
    "¡Llegamos! Soy Cuesta, chofer. Este es el cajón del Puelche. Aquí se mira hacia la cordillera: subir es ir al oriente, y el río baja a tu espalda, hacia el mar.",
    "Media ladera, el Prado Nuevo: Retoño lo está plantando árbol por árbol. Al otro lado del puente, los molinos de Aspa. Dan luz sin pedirle nada al río.",
    "Más arriba está la presa de Nube Oscura. Rodea la roca por la Cuesta del Arriero, a la izquierda, y saldrás al lago. Hay botes, aves y una señora que mide la nieve. Si suena la sirena, sal del cauce y sube.",
    "El Conejo Bombero lanza las oleadas: tableros sin mantención, aceite y pasto seco. Extintor BC para lo eléctrico, A para el pasto y K para la sartén. Hay cuatro encargos, y se pagan con gotas. De las que valen.",
  ] },
  basural: { host: "Ñato", steps: [
    "Llegaste. Soy Ñato, kiltro de aquí. Perdona el olor. Uno se acostumbra, y eso es lo malo.",
    "Todo esto lo compró alguien. Se usó un rato y se vino para acá, río abajo de todos. Lo que sigue río abajo es la Playa.",
    "Puedes recoger lo que quieras: cada cosa paga un poco y cada seis te hacen una flor de lata. No se termina. Te lo digo al tiro para que no te enojes con la torre.",
    "Mechas separa, Clorinda filtra el agua, Tía Compasión da de comer y Lingote busca pilas. Hablen. Y si ves una rata arriba de una torre… no preguntes por el queso.",
  ] },
  reserva: { host: "Don Azulino", steps: [
    "¡Reserva de Araucarias, última parada! Soy Don Azulino. Este bus es el único que llega. Si algo se pone feo, vuelves aquí y nos vamos.",
    "Los senderos son delgados a propósito: lo que no es sendero es alguien. Al poniente, los árboles de mil años. Al oriente, la laguna y la peña del vigía.",
    "Hay cuatro encargos: recoger basura, plantar piñones, colgar nidos y ajustar las tomas de agua. Se hacen sin apuro. El bosque tampoco lo tiene.",
    "Y Pehuén tiene un desafío. Los focos nacen de uno en uno, cada vez más seguidos. Con nueve a la vez, el bosque se pierde. Lleva agua, saca animales, calma gente y moja todo bidón que veas.",
  ] },
  fundidora: { host: "Felipe", steps: [
    "Felipe, supervisor. Esto es la Fundidora de Evilla. La nave, por esa puerta. El metal fundido no lee carteles, así que te lo cuento a ti.",
    "Dentro arden metales. Agua, jamás: se hace vapor de golpe y salta todo. Extintor D, polvo en capa suave. Y antes de una oleada, pasa por el vestuario: con el equipo puesto, una salpicadura duele mucho menos.",
    "El canal del suelo lleva metal por turnos. Luz verde, cruzas; ámbar, sales; roja, esperas o rodeas por los extremos. Si aparece un charco al lado, échale arena o pulsa la parada de colada, en los postes rojos.",
    "El Conejo Bombero lanza las oleadas, en la plaza o en la nave. Dentro, Fragua lleva una moneda encima: te enseñará a forjar, si le aguantas el ritmo. Y habla con la gente. Aquí se sabe muy bien adónde van ciertos bidones.",
    "Y aquí fuera hay mucho más. Al sur, el Barrio Yunque y su campana: tres toques, todos a la plaza. Al este, un río naranja que era azul. Al norte, cerros de escoria; al oeste, molinos. Ayuda a los vecinos. Es una orden. Amable.",
  ] },
};
