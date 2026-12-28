/**
 * El parque eólico, siempre abierto: seis paradas que se leen al pie de cada
 * molino y un examen con Aspa. Los paneles del norte se nombran, no se ven.
 */
export const WIND_KEY = "raton-bombero:viento:v1";
export interface WindStop { id: string; x: number; z: number; title: string; text: string }
export const WIND_STOPS: readonly WindStop[] = [
  { id: "aspas", x: 26, z: 5.4, title: "Las aspas", text: "Tienen forma de ala de avión puesta de lado. El viento no las empuja: las hace volar en círculo, y ese círculo mueve el generador." },
  { id: "gondola", x: 38, z: 3.4, title: "La góndola", text: "La caja de arriba gira para mirar al viento, como quien busca a un amigo en una fiesta. Adentro van los engranajes, el generador y un freno." },
  { id: "viento", x: 46.4, z: 23.2, title: "Ni mucho ni poco", text: "Con brisa floja no giran, y con temporal se frenan para no romperse. Por eso se mide el viento un año entero antes de poner la primera." },
  { id: "aves", x: 30.6, z: 22.4, title: "Vecinos con plumas", text: "Una aspa va pintada de oscuro para que las aves la vean, y si se acerca un cóndor se detienen. La energía limpia también tiene que ser buena vecina." },
  { id: "mezcla", x: 31.4, z: 40.4, title: "Un poco de cada una", text: "De noche no hay sol y a veces no hay viento. En el norte, en pleno desierto, hay paneles hasta donde no alcanza la vista; aquí sopla, y abajo corre el río. Juntos se cubren los turnos." },
  { id: "ahorro", x: 25, z: 28.4, title: "La más barata", text: "La energía más limpia es la que no se gasta. Una ampolleta encendida para nadie también hace girar un molino." },
];
export const WIND_QUIZ: ReadonlyArray<{ ask: string; good: string; bad: readonly [string, string]; why: string }> = [
  { ask: "Pregunta uno. Viene un temporal de los que se llevan sombreros. ¿Qué hace el molino?", good: "Se frena para no romperse", bad: ["Gira el triple y regala luz", "Se tapa con una manta"], why: "Con demasiado viento se frena y pone las aspas de canto." },
  { ask: "Pregunta dos. Es de noche y no sopla nada. ¿De dónde sale la luz?", good: "De otras fuentes: agua, baterías, otra región", bad: ["De soplarle entre todos", "De los paneles, a oscuras"], why: "Ninguna fuente alcanza sola. Por eso se mezclan." },
  { ask: "Pregunta tres. Se acerca un cóndor. ¿Qué hacemos?", good: "Detener el molino hasta que pase", bad: ["Tocarle la bocina", "Pedirle los papeles"], why: "Unos minutos parado no le cuestan nada a nadie. Un cóndor tarda ocho años en crecer." },
  { ask: "Última. Sale humo de la góndola, allá arriba. ¿Quién sube?", good: "Nadie: me alejo y llamo al 132", bad: ["Yo, con un balde", "Quien pierda al cachipún"], why: "Lejos, contra el viento, y a llamar. Bomberos sabrá qué hacer." },
];
export class WindBook {
  readonly seen = new Set<string>();
  constructor() { try { const raw: unknown = JSON.parse(localStorage.getItem(WIND_KEY) ?? "[]"); if (Array.isArray(raw)) for (const id of raw) if (id === "examen" || WIND_STOPS.some((s) => s.id === id)) this.seen.add(id as string); } catch { /* De cero. */ } }
  get left() { return WIND_STOPS.filter((s) => !this.seen.has(s.id)).length; }
  get passed() { return this.seen.has("examen"); }
  add(id: string): boolean { if (this.seen.has(id)) return false; this.seen.add(id); try { localStorage.setItem(WIND_KEY, JSON.stringify([...this.seen])); } catch { /* En memoria. */ } return true; }
}
