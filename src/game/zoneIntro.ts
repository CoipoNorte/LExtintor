import type { ScenarioId } from "./scenarios";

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
  cocina: { host: "Bruno Osorio", steps: [
    "¡Bienvenido a mi cocina! Soy Bruno. Regla número uno, la única que grito: al aceite ardiendo, NUNCA agua. Tapa puesta, fuego cortado y a respirar.",
    "Primero cierra el gas con la llave de corte. Luego, extintor K para las grasas. Si lo que arde es un enchufe, CO₂. Un trapo o una caja, con agua o polvo.",
    "El Conejo Bombero, en el comedor, lanza las oleadas de focos. Quien lleva una moneda encima tiene un minijuego para ti y paga en gorros de chef. Los demás invitan a charla. ¡Y prueba todo, menos los cuchillos!",
    "¡Y no te quedes entre fogones! Al sur está el mercado; al oeste, las huertas; al norte, el monte; al este, el río. Lo que sale de esta cocina llega a todos. Ayuda a los vecinos, pídeles un paseo y verás qué esconden.",
  ] },
  servidores: { host: "Tronco", steps: [
    "Pasa, pasa, y no pises los cables. Soy Tronco, informático. Esto es el centro de datos de Nube Oscura: mil máquinas, mucho calor y muy pocas ganas de gastar en seguridad.",
    "Si arde una fila, córtale la corriente antes de nada. Mientras tenga corriente, el fuego vuelve. Después, CO₂: apaga y no moja. Agua aquí, jamás.",
    "El Conejo Bombero, en la recepción, lanza las oleadas. Quien lleva una moneda encima tiene faena para ti, y yo pago en chips. Y un favor, en voz baja: esta empresa quiere talar el Forestal. Hay cinco pruebas por aquí. Curiosea, fotografíalas y tráemelas.",
    "Y sal a que te dé el aire, que aquí es de mentira. Al sur, la Colonia Antena; al oeste, el embalse que se beben estas máquinas; al este, el observatorio; al norte, el bosque. Ayuda a los vecinos y pídeles un paseo.",
  ] },
  fundidora: { host: "Felipe", steps: [
    "Felipe, supervisor. Bienvenido a la Fundidora de Evilla. El metal fundido no lee carteles, así que te lo cuento a ti.",
    "Aquí arden metales. Agua, jamás: se hace vapor de golpe y salta todo. Extintor D, polvo en capa suave. Y antes de una oleada, pasa por el vestuario: con el equipo puesto, una salpicadura duele mucho menos.",
    "El canal del suelo lleva metal por turnos. Luz verde, cruzas; ámbar, sales; roja, esperas o rodeas por los extremos. Si aparece un charco al lado, échale arena o pulsa la parada de colada, en los postes rojos.",
    "El Conejo Bombero, en la plaza, lanza las oleadas. Fragua lleva una moneda encima: te enseñará a forjar, si le aguantas el ritmo. Y habla con la gente. Aquí se sabe muy bien adónde van ciertos bidones.",
    "Fuera hay más. Al sur, el Barrio Yunque y su campana: tres toques, todos a la plaza. Al este, un río naranja que era azul. Al norte, cerros de escoria; al oeste, molinos. Ayuda a los vecinos. Es una orden. Amable.",
  ] },
};
