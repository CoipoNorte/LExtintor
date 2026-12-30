import type { FurnitureKind } from "../world/levelTypes";
import type { ScenarioId } from "../world/scenarios";
import type { Gesture } from "./habits";

/**
 * Quien te acompaña tiene vida propia: se fija en las cosas, se aparta a
 * mirarlas, comenta y vuelve. Nada se repite hasta haberlo dicho todo, y lo
 * dicho se recuerda entre partidas.
 */
export const WALK_KEY = "raton-bombero:paseo:v1";
type Things = Partial<Record<FurnitureKind, readonly string[]>>;
export const THINGS: Things = {
  streetpiano: ["Sé tocar una sola canción. Y solo la mitad derecha.", "Un piano en la calle dice más de un barrio que diez letreros.", "Toca algo. Yo muevo la cabeza como si supiera."],
  fountain: ["Pedí un deseo. No te lo cuento, pero incluye sopaipillas.", "Esa moneda es mía. La reconozco. Déjala, ya se acostumbró.", "El agua da la vuelta y es la misma. Como mi lunes."],
  bin: ["Tacho vacío, barrio contento.", "La tapa también apaga: sin aire no hay fuego. Buen dato para fiestas."],
  dumpster: ["Los contenedores van lejos de las paredes. Si uno arde, que arda solo.", "Vi a un gato salir de ahí con mejor cara que la mía."],
  hive: ["Hola, señoras. No molestamos. Pasábamos.", "Una abeja vive seis semanas y hace una cucharadita de miel. Yo tardo eso en doblar la ropa."],
  market: ["Huele a cilantro. Defiendo el cilantro. Podemos seguir siendo amigos igual.", "Vine por un limón una vez. Salí con una sandía y un primo nuevo."],
  snackcart: ["Un aroma me está llamando por mi nombre completo.", "Vamos a mirar. Solo a mirar. Ya, a oler."],
  mural: ["Me encanta. No sé qué es, pero me encanta.", "Quien pintó esto se subió a una escalera por todos. Gracias, quien sea."],
  windmill: ["Si lo miras mucho rato, te mira de vuelta.", "Da vueltas y nunca se marea. Lo admiro."],
  turbine: ["Fuuum. Lo voy a usar de tono de llamada.", "Una vuelta de esas aspas y tengo luz para leer una semana."],
  solar: ["Trabaja callado, sin humo y con vacaciones de noche. Quiero ese contrato.", "Hay que limpiarle el polvo. Como a los anteojos."],
  home: ["En esa casa cocinan con ajo. Lo digo con respeto.", "Un detector de humo en el pasillo y ya es casa de verdad.", "Mira la cortina. Se movió. Hola, señora."],
  well: ["Dije «hola» y me contestó. Algo más grave, eso sí.", "Un pozo sin tapa es una trampa con agua. Este tiene tapa. Bien."],
  greenhouse: ["Adentro siempre es enero.", "Las plantas escuchan música, dicen. Yo les cuento mis problemas. Crecen torcidas."],
  compost: ["Ahí la cáscara se jubila y vuelve como tomate.", "Está tibia por dentro. Si humea, se revuelve y se moja."],
  fruittree: ["Esa de arriba está perfecta. Las perfectas siempre están arriba.", "Mi abuela le hablaba a su limonero. El limonero la prefería a ella."],
  tree: ["Este árbol estaba antes que nosotros. Buenas tardes, don árbol.", "Dame un abrazo. A ti no, al árbol. Bueno, a los dos.", "La sombra es gratis y nadie la agradece. Gracias, sombra."],
  fishing: ["Pesco y suelto. Más que nada suelto. Bueno, no pesco.", "Silencio. Los peces escuchan. Creo que se ríen."],
  birdhouse: ["¿Habrá alguien? Toco bajito. No contestan. Qué educados.", "Un nido ocupado se mira de lejos, aunque dé ternura. Justo porque da ternura."],
  bench: ["Una pausa y seguimos."], seat: ["Este banco tiene mi forma. Nos conocemos.", "Sentarse también es hacer algo."],
  firetruck: ["Cuando chico… bueno, cuando más chico, lloré porque no me dejaron llevármelo.", "Mira cómo brilla. Dan ganas de portarse bien."],
  playground: ["El tobogán está libre. Lo digo por decir.", "Me subiría, pero la última vez hubo que llamar a dos personas."],
  telescope: ["Vi la Luna. La Luna no me vio. Una relación complicada.", "Allá arriba no hay oxígeno. Ni fuego. Ni trámites."],
  lighthouse: ["Trabaja de noche y no se queja. Bueno, parpadea.", "Un faro es alguien diciendo «por aquí no» con mucho cariño."],
  vending: ["Le debo mil pesos. O ella a mí. Depende de quién cuente.", "La galleta quedó colgando. Eso es una tragedia griega."],
  motorbike: ["Casco siempre. Mi cabeza es donde guardo los chistes.", "Bien parada, sin tapar el paso. Así sí."],
  genset: ["Generador afuera y con aire. Adentro mata sin hacer ruido.", "Suena a mi estómago antes del almuerzo."],
  panel: ["Tablero eléctrico: se mira, no se riega.", "Si zumba, se avisa. Si huele, se avisa corriendo. Bueno, caminando rápido."],
  drums: ["Tambores con etiqueta. La etiqueta existe para gente curiosa como yo.", "No me gusta cómo suena ese tambor. Ni cómo no suena."],
  campfire: ["Una fogata se despide con agua, no con la mano.", "Contaría un cuento de miedo, pero me lo creo."],
  haybale: ["Un fardo es una cama que pica.", "Seco y al sol: cero chispas por aquí."],
  bunting: ["Hay banderines. O es fiesta, o alguien no los sacó. Me sirve igual.", "Banderines lejos de las velas. Aprendí de un cumpleaños."],
  scarecrow: ["Le di la mano. Un tipo de pocas palabras.", "A los pájaros les cae bien. Fracasó con honores."],
  storefront: ["Entro «a mirar» y salgo con tres bolsas. Tú vigílame.", "Vitrina linda. Y la salida despejada: matrícula de honor."],
  lookout: ["Desde aquí se ve todo. Menos dónde dejé las llaves.", "Respira. Esto es lo que venimos a cuidar."],
  flowerbed: ["Olí una flor y ella estornudó. O fui yo.", "Las regaron temprano. Alguien aquí sabe."],
  busstop: ["Si llega el bus, disimula: todavía no me quiero ir.", "Esperé una micro tres horas. Era un mural."],
  reeds: ["Ahí adentro hay patos hablando de nosotros.", "Los juncos limpian el agua. Son unos riñones con flequillo."],
  rowboat: ["Ese bote se llama como alguien. Todos los botes se llaman como alguien.", "Chaleco puesto antes de subir, no después de caer."],
  digsite: ["¿Y si encontramos un dinosaurio? Chico. Para la casa.", "Con brocha, no con pala. La paciencia también es herramienta."],
  metro: ["Abajo siempre hay viento. Nadie me ha explicado de dónde sale.", "Dejar bajar antes de subir. Es la base de la civilización."],
  parasol: ["Sombra portátil. El mejor invento después de la siesta.", "¿Almorzamos? Ya almorcé, pero pregunto por ti."],
  tires: ["Una rueda es una dona que perdió la fe.", "Neumáticos apilados cerca del calor, nunca: ese fuego no se rinde fácil."],
};
export const PLACES: Partial<Record<ScenarioId, readonly string[]>> = {
  gasolinera: ["Aquí el teléfono va guardado mientras cargan. Y las bromas de chispas también.", "Dicen que Octano da energía. A mí me dio hipo.", "Chispita arregla autos con cinta, ingenio y mal humor.", "La multinacional cambió el cartel tres veces. La manguera, ninguna."],
  cocina: ["Se ahoga una sartén con su tapa. Agua, jamás. Lo digo cada vez que paso.", "Este chef haría un manjar con una bota. Ojalá no tenga que hacerlo.", "La gente aplaude cuando sale humo. Después llegamos nosotros.", "Huele a sofrito. Camina más lento."],
  servidores: ["¿Oyes el zumbido? Son mil fotos de gatos pensando.", "Ahí adentro nadie sabe qué hora es. Ni qué año.", "Quieren enfriarlo con más agua. ¿Y si primero arreglan los cables?", "Hay un campus, una residencia y ninguna ventana que se abra."],
  fundidora: ["Hace calor de horno porque hay un horno.", "Don Fragua saluda con martillo. Es cariño. Creo.", "Agua y metal fundido no se juntan: explotan. Con las suegras no se compara, no seas así.", "El helado de aquí dura once segundos. Lo medí."],
  centro: ["Mira hacia arriba. Nadie mira hacia arriba y está lleno de balcones con historia.", "Edificio X: treinta pisos y un fantasma con mejor gusto que yo.", "Cruzamos por la cebra. Me gusta pisar solo las blancas.", "Dos salidas por local. Las cuento sin querer. Es de familia."],
  laboratorio: ["No toques nada verde. Ni lo que parezca que fue verde.", "Los conejos de aquí publican más que yo.", "¿Eso burbujea? Eso burbujea. Sigamos.", "Con anteojos de laboratorio todo el mundo parece tener razón."],
  playa: ["Tengo arena en sitios que no sabía que tenía.", "Si tiembla fuerte, al cerro. Sin esperar que avisen.", "El mar suena igual en todas las conchas. Tienen buena coordinación.", "Por la pasarela, que la duna está trabajando."],
  represa: ["El camino sube. Yo también, pero con quejas.", "Ese lago antes era un valle. A veces me quedo mirando por si aparece un techo.", "Si suena la sirena, dejamos el río. Sin discusión y sin foto.", "Mira la nieve. Cada año le cuesta más quedarse."],
  basural: ["No sabía que se podía ver tan alto lo que uno bota.", "Creo que ese juguete era mío. No. Era igual al mío.", "Respira por la boca. O no respires. O volvamos a ayudar.", "Ñato barre la entrada todos los días. Todos."],
  reserva: ["Aquí se habla bajito. No sé quién puso la regla. Los árboles, seguro.", "Piso donde ya pisaron. Lo otro es la casa de alguien.", "Este árbol nació cuando nadie había inventado el tenedor.", "Ni un fósforo. Lo dejé en casa. Bueno, nunca tuve."],
};
export const THOUGHTS: readonly string[] = [
  "¿Tú también saludas a los perros antes que a la gente? Bien.", "Estuve pensando. Ya se me pasó.", "Mi superpoder es encontrar la fila más lenta.", "Una vez apagué una vela de cumpleaños con extintor. Nadie comió torta. Todos aprendieron.",
  "Cuando camino contigo se me ocurren cosas. La mayoría, malas.", "Tengo un plan de evacuación para la ducha. Uno nunca sabe.", "¿Hambre? Yo pregunto por ti.", "Mi mamá dice que el que cuida no presume. Yo cuido y presumo un poquito.",
  "Hoy saludé a un maniquí. Conversamos.", "Hay días en que lo más valiente es pedir ayuda. Y otros en que es probarse pantalones.", "Me sé el 132 de memoria. El de mi casa, no.", "Si el fuego es más alto que tú, no es tu fuego. Es de Bomberos.",
  "Escribí un poema. Rima «extintor» con «extintor».", "Guardo semillas en los bolsillos. A veces lavo la chaqueta y brota.", "¿Sabías que gatear bajo el humo es de valientes? Y de bebés. Los bebés son valientes.", "Me gusta cuando nadie habla y no es incómodo. …Lo arruiné, ¿cierto?",
  "Cuento pasos. Vamos bien. No sé hasta cuánto.", "Un día voy a tener una silla en la vereda y opiniones sobre todos.", "Yo no corro: me apuro con estilo.", "¿Has notado que los sábados huelen distinto?",
  "Aprendí a silbar. Mis vecinos aprendieron a mudarse.", "Si encuentras una moneda, la compartimos. Si encuentro yo, lo conversamos.", "El orden de los extintores: mirar la etiqueta, romper el sello, apuntar a la base. Y respirar. Nadie dice lo de respirar.", "Quería ser astronauta, pero me mareo en el ascensor.",
  "Lo bonito de prevenir es que nadie se entera. Lo triste, también.", "Soñé que era un puente. Muy descansado.", "Voy a adoptar una piedra. No sueltan pelo.", "No confío en la gente que no se come el borde del pan.",
  "Tú eliges el camino y yo elijo los comentarios. Es justo.", "A veces le doy las gracias al semáforo.", "Mi abuelo reparaba relojes. Llegaba tarde a todas partes.", "Cierro la llave mientras me cepillo. El río no sabe que fui yo, pero yo sí.",
  "¿Y si somos los personajes secundarios de otra persona? Saludemos bien, por si acaso.", "Perdí un guante en junio. Lo sigo saludando en las fotos.", "La gente cree que ser valiente es no tener miedo. Es tenerlo y llevarlo en la mochila.", "Tengo una lista de sitios bonitos. Este iba tercero. Subió.",
];
const RUNNING: readonly string[] = ["¡Espera! ¡Tengo las patas cortas y dignidad larga!", "¿Llegamos tarde? ¿A qué? ¡Da igual, voy!", "Corramos… pero mirando… uf… por dónde.", "Mi reloj dice que esto cuenta como deporte."];
const RESTING: readonly string[] = ["¿Nos quedamos? Bien. Ya vuelvo, voy a mirar una cosa.", "Tómate tu tiempo. Yo tengo el mío por aquí.", "Descansar también es parte del turno.", "Qué bien se está quieto. Voy a moverme un poco."];
const AFTER: readonly string[] = ["Apagado. ¿Viste? Te temblaba una pata y lo hiciste igual.", "Uf. Ahora sí me tiemblan las rodillas. Antes no tenían permiso.", "Se queda alguien mirando un rato: el fuego a veces finge.", "Buen trabajo. Lo voy a contar mejor de lo que fue."];
const SPILLED: readonly string[] = ["El río viene naranjo. No me sale ningún chiste. Bueno: uno, pero es triste.", "Esto no lo arregla una persona. Lo arreglan muchas, de a poco. Vamos.", "Guantes puestos. Hoy ayudamos sin tocar el agua."];
const LOOKS: readonly Gesture[] = ["lookout", "sniff", "photo", "think", "nod", "count", "listen", "scratch"];

export type Mood = "calm" | "run" | "rest" | "after" | "spill";
export class Companion {
  private said: Set<string>;
  private wait = 7;
  constructor(private random: () => number = Math.random) {
    this.said = new Set();
    try { const raw: unknown = JSON.parse(localStorage.getItem(WALK_KEY) ?? "[]"); if (Array.isArray(raw)) for (const t of raw) if (typeof t === "string") this.said.add(t); } catch { /* Conversación nueva. */ }
  }
  /** Algo que todavía no ha dicho. Cuando ya dijo todo lo de ese tema, vuelve a empezar. */
  pick(pool: readonly string[]): string {
    let fresh = pool.filter((line) => !this.said.has(mark(line)));
    if (!fresh.length) { for (const line of pool) this.said.delete(mark(line)); fresh = [...pool]; }
    const line = fresh[Math.floor(this.random() * fresh.length)];
    this.said.add(mark(line));
    try { localStorage.setItem(WALK_KEY, JSON.stringify([...this.said])); } catch { /* Lo recuerda hasta cerrar. */ }
    return line;
  }
  /** Lo que suelta andando, si ya toca. */
  chat(dt: number, mood: Mood, zone: ScenarioId | null, near: FurnitureKind | null): string | null {
    if ((this.wait -= dt) > 0) return null;
    this.wait = 13 + this.random() * 12;
    if (mood === "after") return this.pick(AFTER);
    if (mood === "spill" && this.random() < 0.4) return this.pick(SPILLED);
    if (mood === "run" && this.random() < 0.5) return this.pick(RUNNING);
    const thing = near && THINGS[near], k = this.random();
    if (thing && k < 0.55) return this.pick(thing);
    return this.pick(zone && PLACES[zone] && k < 0.75 ? PLACES[zone]! : THOUGHTS);
  }
  resting() { this.wait = Math.max(this.wait, 5); return this.pick(RESTING); }
  about(kind: FurnitureKind) { this.wait = Math.max(this.wait, 9); return this.pick(THINGS[kind] ?? THOUGHTS); }
  gesture(): Gesture { return LOOKS[Math.floor(this.random() * LOOKS.length)]; }
  /** Tras apagar algo: que lo diga pronto. */
  relief() { this.wait = Math.min(this.wait, 2); }
}
/** Marca corta para recordar una frase sin guardarla entera. */
export function mark(line: string): string { let h = 5381; for (let i = 0; i < line.length; i++) h = Math.imul(h, 33) ^ line.charCodeAt(i); return (h >>> 0).toString(36); }
