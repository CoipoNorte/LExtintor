import { today } from "../arcade/flat/talks";

/**
 * Lo que sabe quien juega, por temas. Cada día hay tres preguntas: primero lo
 * que nunca se ha visto o se falló, y después repaso. Un tema se mide por las
 * preguntas acertadas la última vez, no por la suerte de un día.
 */
export type TopicId = "fuego" | "emergencia" | "hogar" | "bosque" | "agua" | "residuos" | "equipo";
export const TOPICS: ReadonlyArray<{ id: TopicId; label: string; color: string }> = [
  { id: "fuego", label: "Clases de fuego", color: "#d9573f" }, { id: "emergencia", label: "Emergencias", color: "#e8a13a" }, { id: "hogar", label: "Casa segura", color: "#8a6bb0" },
  { id: "bosque", label: "Bosque sin incendios", color: "#5f9a5a" }, { id: "agua", label: "Agua y mar", color: "#4f8fb0" }, { id: "residuos", label: "Basura y reciclaje", color: "#a5784f" }, { id: "equipo", label: "Equipo de seguridad", color: "#5a6b8a" },
];
export interface Question { id: string; topic: TopicId; q: string; right: string; wrong: readonly [string, string]; note: string }
const about = (topic: TopicId, list: ReadonlyArray<readonly [q: string, right: string, wrongA: string, wrongB: string, note: string]>): Question[] =>
  list.map(([q, right, a, b, note], i) => ({ id: `${topic}-${i}`, topic, q, right, wrong: [a, b], note }));
export const QUESTIONS: readonly Question[] = [
  ...about("fuego", [
    ["¿Qué arde en un fuego clase A?", "Madera, papel y tela", "Gasolina", "Un enchufe", "La A deja brasas: por eso se enfría bien con agua."],
    ["¿Qué extintor sirve para un equipo enchufado?", "CO₂ o polvo ABC", "Agua a presión", "Espuma", "El agua y la espuma conducen la corriente hasta tus patas."],
    ["Arde magnesio en un taller. ¿Con qué se apaga?", "Polvo especial clase D", "Agua", "CO₂", "Los metales calientes reaccionan con el agua. Solo su propio polvo los tapa."],
    ["¿Para qué es el extintor clase K?", "Aceites y grasas de cocina", "Kilos de papel", "Computadores", "Forma una capa jabonosa que tapa el aceite y lo enfría."],
    ["¿Qué necesita el fuego para existir?", "Calor, combustible y oxígeno", "Solo una chispa", "Viento y humo", "Quita uno de los tres y se acaba. Eso hace cada extintor."],
    ["¿Por qué no se echa agua a la bencina en llamas?", "Flota y se esparce ardiendo", "La bencina se congela", "Hace mucho ruido", "La bencina flota: el agua solo la lleva más lejos."],
  ]),
  ...about("emergencia", [
    ["¿A qué número se llama a Bomberos en Chile?", "132", "130", "133", "132 Bomberos, 131 ambulancia, 133 Carabineros."],
    ["¿Y si el incendio es forestal?", "130, CONAF", "131", "137", "El 130 es de CONAF. El 137 es para rescates en el mar."],
    ["Al llamar, ¿qué se dice primero?", "Dónde es y qué pasa", "Tu edad", "Quién tuvo la culpa", "Con la dirección ya pueden salir. Lo demás se cuenta en camino."],
    ["Hay mucho humo en el pasillo. ¿Cómo avanzas?", "Agachado y pegado a la pared", "Corriendo de pie", "Conteniendo la risa", "El humo sube: el aire que sirve queda abajo."],
    ["Se te prende la ropa. ¿Qué haces?", "Detenerme, tirarme y rodar", "Correr a buscar agua", "Agitar los brazos", "Correr le da aire a la llama. Rodar se lo quita."],
    ["Una quemadura pequeña, recién hecha…", "Agua corriente fresca varios minutos", "Pasta de dientes", "Hielo directo", "Ni pasta ni mantequilla ni hielo: agua fresca, y a que la vean si es grande."],
  ]),
  ...about("hogar", [
    ["¿Dónde va el detector de humo?", "En el techo, cerca de los dormitorios", "Dentro de un cajón", "Al lado del horno", "El humo sube, y de noche el olfato también duerme."],
    ["¿Cuántos aparatos en un alargador?", "Los que aguante, y nunca otro alargador", "Todos los que quepan", "Siempre diez", "Un cable tibio ya está pidiendo ayuda."],
    ["¿Qué tan lejos va la estufa de las cortinas?", "Al menos un metro", "Una mano", "Mejor tocándolas", "Un metro libre alrededor: cortinas, ropa y sillones."],
    ["Sales de casa y la olla sigue al fuego…", "Vuelvo y la apago", "La dejo a fuego bajo", "Le pido suerte", "Cocinar sin mirar es de lo que más incendios causa en las casas."],
    ["¿Cada cuánto se revisa el calefón y el gas?", "Cada año, con alguien autorizado", "Cuando explote", "Nunca: no se ve", "El monóxido no huele ni se ve. La revisión lo encuentra antes."],
    ["¿Qué es un plan de evacuación en casa?", "Dos salidas y un punto de encuentro", "Una lista de compras", "Un dibujo del techo", "Se practica dos veces al año, también con los más chicos."],
  ]),
  ...about("bosque", [
    ["¿Qué es la regla del treinta?", "Más de 30 grados, menos de 30 % de humedad y viento de más de 30 km/h", "Treinta árboles por persona", "Treinta minutos de fogata", "Con las tres juntas, ni una chispa: el fuego corre más que tú."],
    ["¿Qué causa casi todos los incendios forestales en Chile?", "Las personas", "Los rayos", "Los pájaros", "Por descuido o a propósito. Lo bueno: se puede evitar."],
    ["El fuego sube por un cerro. ¿Hacia dónde escapas?", "Hacia los lados o abajo, lejos del humo", "Hacia la cima", "Me escondo en un árbol", "Cuesta arriba, el fuego siempre gana la carrera."],
    ["¿Para qué se limpia el pasto seco alrededor de la casa?", "Para que el fuego no tenga por dónde llegar", "Para que se vea caro", "Para que haya más viento", "Un anillo limpio le da tiempo a la brigada y a ti."],
    ["¿Qué tiene de bueno plantar árboles nativos?", "Son de aquí: cuidan el suelo, el agua y a sus animales", "Crecen en una semana", "No necesitan suelo", "El bosque nativo guarda agua y da casa. Un solo tipo de árbol, no."],
    ["¿Por qué las araucarias viejas a veces sobreviven al fuego?", "Por su corteza muy gruesa", "Porque corren", "Porque son de piedra", "Es su armadura. Las jóvenes todavía no la tienen."],
  ]),
  ...about("agua", [
    ["¿De dónde viene mucha del agua del verano en Chile central?", "De la nieve de la cordillera", "Del Metro", "Del mar, directo", "La nieve se derrite de a poco y llena los ríos. Con menos nieve, menos agua."],
    ["Llave que gotea toda la noche…", "Pierde muchos litros: se arregla", "Es música", "Refresca el aire", "Una gota por segundo son decenas de litros al día."],
    ["Bandera roja en la playa", "No se entra al mar", "Se nada rápido", "Solo hasta la cintura", "Roja es no, aunque el agua se vea tranquila."],
    ["Una corriente te lleva mar adentro. ¿Qué haces?", "Nadar en paralelo a la playa y pedir ayuda", "Nadar contra ella con todo", "Bucear", "Es angosta: de lado se sale. De frente, solo te cansas."],
    ["¿Qué le pasa a un ave con petróleo en las plumas?", "Pierde el abrigo y no flota", "Vuela más rápido", "Nada: se limpia sola", "Se avisa a quienes la pueden lavar. Con las manos no se arregla."],
  ]),
  ...about("residuos", [
    ["¿Qué va primero: reducir, reutilizar o reciclar?", "Reducir", "Reciclar", "Da lo mismo", "La basura más fácil de manejar es la que nunca existió."],
    ["Una botella de plástico antes de reciclar…", "Se enjuaga y se aplasta", "Se llena de basura", "Se quema", "Quemar plástico suelta gases tóxicos. Limpia y aplastada sí sirve."],
    ["¿Dónde van las pilas usadas?", "A un punto especial", "A la basura común", "Enterradas en el jardín", "Tienen metales que ensucian la tierra y el agua."],
    ["Una batería de litio hinchada…", "Se deja de usar y se aísla en un lugar ventilado", "Se pincha", "Se carga una última vez", "Si se perfora, arde sola. Lejos de lo que prende, y al punto limpio."],
    ["¿Qué se puede compostar?", "Cáscaras, hojas y borra de café", "Vidrio", "Pilas y plásticos", "En unos meses es tierra buena. Medio basurero era eso."],
  ]),
  ...about("equipo", [
    ["¿Qué se revisa a simple vista en un extintor?", "Aguja en verde, seguro puesto y fecha", "El color de la etiqueta", "Que sea pesado", "Y que se llegue a él sin mover cajas."],
    ["¿Cómo se usa un extintor?", "Tirar, apuntar, apretar y barrer", "Agitar, lanzar y correr", "Oler, soplar y esperar", "Seguro, base del fuego, palanca y de lado a lado."],
    ["¿Dónde te pones para usar un extintor?", "A un par de metros, con la salida a la espalda", "Con el fuego entre tú y la salida", "Lo más cerca posible", "Si no resulta, te vas. Por eso la salida queda detrás."],
    ["¿Qué dura la descarga de un extintor de mano?", "Pocos segundos", "Una hora", "Todo el día", "Entre diez y veinte segundos: es para un fuego que recién empieza."],
    ["¿Cuándo se cambia un casco de seguridad?", "Si recibió un golpe fuerte o venció", "Cuando pasa de moda", "Jamás", "Un casco golpeado ya hizo su trabajo, aunque no se note."],
  ]),
];
export const KNOWLEDGE_KEY = "patitas-saberes:v1";
export const PER_DAY = 3;
interface Seen { /** Aciertos seguidos: a cero al fallar. */ run: number; /** Último día en que salió. */ day: number }
export class Knowledge {
  private seen: Record<string, Seen> = {};
  private at = 0;
  private ids: string[] = [];
  private answers: boolean[] = [];
  constructor(private readonly clock: () => number = today) {
    try {
      const raw = JSON.parse(localStorage.getItem(KNOWLEDGE_KEY) ?? "{}") as { seen?: Record<string, Partial<Seen>>; at?: unknown; ids?: unknown; answers?: unknown };
      for (const { id } of QUESTIONS) { const s = raw.seen?.[id]; if (s && Number.isInteger(s.run) && Number.isInteger(s.day)) this.seen[id] = { run: Math.max(0, s.run!), day: s.day! }; }
      if (Number.isInteger(raw.at) && Array.isArray(raw.ids) && raw.ids.length === PER_DAY && raw.ids.every((id) => QUESTIONS.some((q) => q.id === id)) && Array.isArray(raw.answers)) { this.at = raw.at as number; this.ids = raw.ids as string[]; this.answers = raw.answers.slice(0, PER_DAY).map((a) => a === true); }
    } catch { /* sin guardado o dañado: se empieza a medir de nuevo */ }
  }
  private store() { try { localStorage.setItem(KNOWLEDGE_KEY, JSON.stringify({ seen: this.seen, at: this.at, ids: this.ids, answers: this.answers })); } catch { /* sin almacenamiento */ } }
  /** Las tres de hoy, cada una de un tema: lo no visto, después lo fallado y al final lo más antiguo. */
  private turn() {
    const now = this.clock();
    if (this.at === now && this.ids.length) return;
    const luck = (id: string) => { let h = now | 0; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
    const need = (q: Question) => { const s = this.seen[q.id]; return (s ? s.run ? 200 + s.run * 20 - Math.min(150, now - s.day) : 80 : 100) + luck(q.id) * 60; };
    const picks: Question[] = [];
    for (const q of [...QUESTIONS].sort((a, b) => need(a) - need(b))) if (picks.length < PER_DAY && picks.every((p) => p.topic !== q.topic)) picks.push(q);
    this.at = now; this.ids = picks.map((q) => q.id); this.answers = [];
  }
  get done() { this.turn(); return this.answers.length; }
  get finished() { return this.done >= PER_DAY; }
  get hits() { this.turn(); return this.answers.filter(Boolean).length; }
  /** La que toca, con sus respuestas ya barajadas; null si no queda ninguna hoy. */
  get current(): { question: Question; options: string[] } | null {
    this.turn();
    const question = QUESTIONS.find((q) => q.id === this.ids[this.answers.length]);
    if (!question) return null;
    const options: string[] = [...question.wrong];
    options.splice((this.at + question.id.length + this.answers.length * 2) % 3, 0, question.right);
    return { question, options };
  }
  /** Responde la que toca. Fallar también enseña: la explicación sale igual. */
  answer(option: string): boolean {
    const now = this.current;
    if (!now) return false;
    const { id, right } = now.question, ok = option === right;
    this.seen[id] = { run: ok ? (this.seen[id]?.run ?? 0) + 1 : 0, day: this.at };
    this.answers.push(ok); this.store();
    return ok;
  }
  /** Cuánto se sabe de cada tema: acertadas la última vez, de las que hay. */
  get board() { return TOPICS.map((topic) => { const all = QUESTIONS.filter((q) => q.topic === topic.id); return { ...topic, known: all.filter((q) => (this.seen[q.id]?.run ?? 0) > 0).length, seen: all.filter((q) => this.seen[q.id]).length, total: all.length }; }); }
  /** Pruebas: sabidas las primeras `n`. */
  rig(n: number) { this.seen = Object.fromEntries(QUESTIONS.slice(0, n).map((q) => [q.id, { run: 1, day: 0 }])); this.at = 0; this.ids = []; this.answers = []; this.store(); }
}
export const knowledge = new Knowledge();
