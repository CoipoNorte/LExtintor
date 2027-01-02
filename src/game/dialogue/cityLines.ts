import type { SceneLine } from "./actLines";

/** Lo que se dice en las escenas de los actos 3 y 4. */
const close = (label: string) => [{ id: "close", label }] as const;

export const CAPTAIN_BACK: SceneLine = {
  text: [
    "Así que volviste. Nickolai mandó su informe: tres páginas, dos chistes y una mancha de té. Aprobaste.",
    "El Edificio X sigue dando problemas. Date una vuelta y apaga lo que puedas.",
    "No te pido que lo ganes. Te pido que mires cómo arde cada cosa, y que vuelvas a contarlo.",
    "Después, el Metro tiene dos paradas nuevas: la Gasolinera y el Centro de datos. En el orden que quieras.",
  ].join("\n"),
  options: [{ id: "story:tower", label: "¡Al Edificio X!" }, { id: "close", label: "Primero, un té" }],
};
export const DRUM_HELLO: SceneLine = {
  text: [
    "¡Motor apagado, teléfono guardado! Ah, vienes a pie. Entonces, bienvenida doble.",
    "¿Viste el letrero nuevo? «Evilla Súper 95, sabor durazno. Refréscate por dentro». Lo pusieron para vender más.",
    "La gasolina no se bebe. Nunca. Ni un sorbo, ni de durazno. Llevo dos meses diciéndoselo a gente adulta.",
    "Lo que se derrama aquí baja al arroyo, y en el arroyo vive gente con plumas. Ayúdame con el turno y te enseño la letra B.",
  ].join("\n"),
  options: close("Cuenta conmigo"),
};
export const BEAVER_HELLO: SceneLine = {
  text: [
    "Pasa, pero no toques nada que parpadee. O sea, no toques nada.",
    "A esto lo llaman «la nube». Pesa cuarenta toneladas y se toma el agua de tres pueblos para no acalorarse.",
    "Afuera el embalse baja, y los vecinos miran cómo baja… en la pantalla. Está a dos cuadras. Se puede ir a pie.",
    "Si algo arde aquí, primero la corriente y después el extintor. Ayúdame con los cables. Y abre los ojos: hay papeles que no deberían estar donde están.",
  ].join("\n"),
  options: close("Ojos abiertos"),
};
export const CAPTAIN_HEAT: SceneLine = {
  text: [
    "Cierra la puerta, que entra el calor. Bueno, déjala abierta, que también sale.",
    "Hay una ola de basura en la vereda sur. Cartón seco, vidrio y treinta y siete grados: es una fogata esperando turno.",
    "Somos pocos para tanta vereda. Ve a la 33 y pídele ayuda al capitán Arrayán.",
    "Sí, a la 33. No pongas esa cara. Yo puse la misma cara por ti.",
  ].join("\n"),
  options: close("Voy a la 33"),
};
export const GOAT_HELP: SceneLine = {
  text: [
    "¿Raulí pidió ayuda? ¿Con esas palabras? Espera, que lo anoto con fecha y hora.",
    "No es broma. Pedir ayuda a tiempo salva más casas que cualquier manguera.",
    "Mi gente ya está bajando el carro. Tú ve por delante y marca los montones. Nosotros te cubrimos.",
  ].join("\n"),
  options: close("¡Nos vemos en la vereda!"),
};
export const HEAP_TALK: SceneLine & { who: string } = {
  who: "Capitán Arrayán",
  text: [
    "Te veo desde la esquina. La 33 está en posición.",
    "Seis montones al sol, y el vidrio hace de lupa. Van a prender uno tras otro. Tú a la base del fuego; nosotros, a los que se te escapen.",
  ].join("\n"),
  options: [{ id: "story:heat", label: "¡Juntos!" }, { id: "close", label: "Un segundo" }],
};
export const HEAT = { start: "¡Prendió el primero! Letra A. Apunta a la base.", help: "¡La 33 va por ese! Tú sigue con el otro.", won: "¡VEREDA A SALVO!" } as const;
export const HEAP_OVER: SceneLine = {
  text: [
    "Seis focos y ni una ceja menos. Así da gusto.",
    "Apagamos el fuego, pero la basura sigue ahí. Si no se recoge, mañana volvemos con el mismo carro.",
    "Y otra cosa: cuando necesites ser más fuerte, ven a la 33. Entrenamos raro, pero funciona.",
  ].join("\n"),
  options: close("Gracias, capitán"),
};
export const OWNER_HELLO: SceneLine = {
  text: [
    "¡Bienvenido a LomitosAlpaso! Te daría la carta, pero me la cambiaron. Mira: «Lomito Ejecutivo». Es un pan. Solo el pan.",
    "Nube Oscura cena aquí los jueves, no paga y opina. Ahora quieren que la cocina sea un espectáculo.",
    "Los clientes ya aplauden cuando sube una llama. ¡Aplauden! El martes alguien pidió otra.",
    "Y el agua del río llega turbia, así que la sopa la hago con bidones. Habla con Bruno: él conoce el fuego de verdad.",
  ].join("\n"),
  options: close("Voy a la cocina"),
};
export const CHEF_HELLO: SceneLine = {
  text: [
    "No hables fuerte, que hay un soufflé. Y una sartén que me mira mal.",
    "Aquí el fuego es la letra K: aceite. Le echas agua y explota en vapor. Nunca agua. Ni un vasito.",
    "Se corta el gas, se tapa y se espera. Y si ya es grande, el extintor K: hace una espuma que sella el aceite y lo enfría.",
    "Me quitaron la limpieza de la campana porque «es un gasto». La grasa se acumula y no lee informes. ¿Te pones un delantal?",
  ].join("\n"),
  options: close("Delantal puesto"),
};
export const GOAT_WILL: SceneLine = {
  text: [
    "Siéntate. Hoy no hay manguera. Hoy hay una pregunta, y es la difícil.",
    "Puedes levantar peso, nadar y correr con una bandera. Eso lo entrena cualquiera que madrugue.",
    "Pero un día vas a tener calor, sueño y miedo a la vez. Ese día el cuerpo dice «ya está bien». ¿Quién le contesta?",
    "Primero, el gimnasio, la piscina y la bandera. Después, seis juegos sin rendirte en ninguno. Y después te digo a quién invité.",
  ].join("\n"),
  options: close("Empiezo ahora"),
};
/** Las visitas de la plaza, cada una con su porqué. */
export const GUESTS: Record<string, SceneLine> = {
  Lola: {
    text: [
      "¡Sorpresa! Vine en Metro. Me perdí dos veces y saqué fotos de las dos.",
      "¿Te acuerdas de la que me trajiste del otro lado del aro? La miro cada noche, antes de dormir.",
      "El bosque volvió a brotar donde ardió. Chiquito, así. Lo saqué para ti. Sale movido porque estaba contenta.",
    ].join("\n"),
    options: close("Guárdame una copia"),
  },
  "Bidón": {
    text: [
      "Cerré la gasolinera una hora. Es la primera vez en once años. Dejé a Chispita a cargo y un cartel que dice «respiren».",
      "Quitaron el letrero del durazno. Un niño lo leyó en voz alta y se rio, y ya nadie pudo tomarlo en serio.",
      "Yo de chico quería ser bailarín. Lo dejé por miedo a hacer el ridículo. Después te vi a ti entrar corriendo donde nadie entra. Empiezo clases el lunes.",
    ].join("\n"),
    options: close("Quiero verte bailar"),
  },
  Tronco: {
    text: [
      "Hola. Así que esto es el sol. Lo tenía de fondo de pantalla. Este tiene mejor resolución.",
      "Avisé en enero, en febrero y en un cartel. Tú fuiste la primera respuesta que no decía «gracias por contactarnos».",
      "Mi madre construye presas en el río. La llamé. Hacía dos años. Hablamos tres horas y se cortó por la señal, que también es culpa nuestra.",
    ].join("\n"),
    options: close("Llámala otra vez"),
  },
  "Juan Chonguito": {
    text: [
      "¡Traje lomito! Se me enfrió en el Metro, pero el cariño aguanta hasta cuarenta minutos fuera del refrigerador.",
      "Anoche un cliente vio humo y no aplaudió: se paró y avisó. Toda la mesa se dio vuelta a mirarlo. A él, no al humo.",
      "Treinta años creí que lo mío era dar de comer. Es que la gente vuelva a su casa. La comida es la excusa. Lo tuyo es igual, pero sin papas.",
    ].join("\n"),
    options: close("Con papas, mejor"),
  },
};
