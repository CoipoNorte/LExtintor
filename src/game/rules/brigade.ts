import type { FireType } from "./extinguishers";
import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { LevelDef } from "../world/levelTypes";
import type { NavGrid } from "../world/navgrid";
import type { ScenarioId } from "../world/scenarios";

/**
 * La brigada: en cada zona hay alguien dedicado al control de focos. Propone tres
 * misiones, entrega dos trajes y un recuerdo para la casa, y mejora el equipo.
 */
export const BRIGADE_KEY = "raton-bombero:brigada:v1";
export type Duty = "fire" | "ideal" | "mend" | "play" | "talk" | "venue";
export interface Mission { duty: Duty; want?: FireType; goal: number; title: string; ask: string; done: string; coins: number; suit?: string; prize?: string }
export interface Brigadier { name: string; job: string; look: RabbitLook; hello: string; lines: readonly string[]; missions: readonly [Mission, Mission, Mission] }
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, outfit: "turnout", head: "cap", gear: ["badge"], ...part });
const m = (duty: Duty, goal: number, title: string, ask: string, done: string, coins: number, extra: Partial<Mission> = {}): Mission => ({ duty, goal, title, ask, done, coins, ...extra });
export const BRIGADE: Record<ScenarioId, Brigadier> = {
  forest: { name: "Sargento Coihue", job: "Brigada forestal", look: look({ species: "bear", fur: "#7a5a3f", light: "#ecd6b4", mark: "#4f3a2a", eyes: "stern", brows: 1, girth: 1.12, cloth: "#d9a52f", trim: "#fff1b8", headColor: "#4f7a3a" }), hello: "Un bosque tarda cien años en crecer y una tarde en irse. Por eso estamos.", lines: ["Cortafuegos limpio, viento a la espalda y una salida que ya caminaste. En ese orden.", "Las raíces arden bajo tierra. Se moja, se remueve y se vuelve a mojar.", "La mejor herramienta de la brigada es quien avisó a tiempo."], missions: [
    m("fire", 6, "Brasas a cero", "Seis focos de hojas y ramas. Agua a la base y no me dejes ni una brasa haciéndose la dormida.", "Metí la mano en la ceniza: fría. Eso es apagar.", 12, { want: "A" }),
    m("talk", 5, "Ronda de avisos", "Habla con cinco vecinos del bosque. Que sepan por dónde se sale antes de tener que salir.", "Cinco avisados son cinco que ya miraron el sendero. Este traje es tuyo.", 18, { suit: "coihue" }),
    m("ideal", 12, "Doce sin fallar", "Doce focos con el extintor ideal. La letra primero, la palanca después.", "Doce de doce. Hay brigadistas con pensión que no lo lograron.", 35, { suit: "guardabosque", prize: "premio-forest" })] },
  gasolinera: { name: "Cabo Bencina", job: "Control de derrames", look: look({ species: "dog", fur: "#e0b070", light: "#fff3df", mark: "#8a5a34", marking: "mask", eyes: "wide", cloth: "#d0432f", trim: "#f5d25a", headColor: "#2f3148" }), hello: "Aquí no arde el líquido: arde el vapor. Y el vapor no se ve. Bienvenido a mi insomnio.", lines: ["Primero se corta el paso, después se apaga. Al revés, vuelve a prender.", "El polvo cubre; el agua empuja la bencina hasta la casa del vecino.", "Huelo un tapón mal puesto desde la cama."], missions: [
    m("fire", 6, "Ni un vapor", "Seis fuegos de líquidos. Barre de lado a lado y de cerca hacia lejos.", "Ni un vapor. Hasta respiro distinto.", 12, { want: "B" }),
    m("mend", 4, "Cuatro riesgos menos", "Corrige cuatro riesgos de la zona antes de que se vuelvan noticia.", "Lo que no pasó hoy no sale en el diario. Pero yo lo anoté.", 18, { suit: "surtidor" }),
    m("ideal", 12, "Mano de surtidor", "Doce focos con el extintor ideal. Ni uno a ojo.", "Tienes pulso de cirujano y olor a polvo químico. Te felicito.", 35, { suit: "derrames", prize: "premio-gasolinera" })] },
  cocina: { name: "Teniente Hollín", job: "Fuegos de cocina", look: look({ species: "cat", ...COATS.andino, eyes: "sly", cloth: "#f7f0e0", trim: "#d9483b", headColor: "#d9483b" }), hello: "¿Aceite encendido? Tapa, corta el gas y las patas lejos del agua. Ya sabes más que la mitad del barrio.", lines: ["El agua sobre aceite hace una bola de fuego. No la probé. Me la contó un techo.", "Una campana limpia es media brigada.", "Los mangos hacia dentro. Las colas, también."], missions: [
    m("fire", 5, "Aceite tranquilo", "Cinco fuegos de grasa. Clase K, corto y sin apuro.", "Cinco sartenes que volverán a freír. El barrio cena.", 12, { want: "K" }),
    m("play", 2, "Práctica de cocina", "Gana medalla en dos partidas, las que quieras. Las manos se entrenan jugando.", "Rapidez sin pánico: eso es una cocina. Ten, te lo ganaste.", 18, { suit: "chefbombero" }),
    m("ideal", 12, "Doce platos servidos", "Doce focos con el extintor ideal. Como en la carta: cada cosa con lo suyo.", "Carta completa y ni un plato devuelto.", 35, { suit: "brasero", prize: "premio-cocina" })] },
  servidores: { name: "Alférez Fusible", job: "Riesgo eléctrico", look: look({ species: "owl", ...COATS.lechuza, eyes: "round", cloth: "#2f5f8a", trim: "#8fe0f0", headColor: "#3fae8c", gear: ["glasses", "badge"] }), hello: "Corta la corriente. Ahora sí, hola.", lines: ["CO₂ no moja, no ensucia y no conduce. Es casi mi tipo ideal.", "Un cable caliente avisa con olor. Hazle caso a la nariz.", "Regleta sobre regleta es un incendio con cuotas."], missions: [
    m("fire", 6, "Sin corriente", "Seis fuegos eléctricos. Nada de agua, ni por cariño.", "Seis equipos a salvo y cero chispas. Hermoso silencio.", 12, { want: "C" }),
    m("mend", 4, "Cables en paz", "Corrige cuatro riesgos. Empieza por lo que está enchufado y nadie mira.", "Ya no zumba. ¿Lo oyes? Yo tampoco. Perfecto.", 18, { suit: "circuito" }),
    m("ideal", 12, "Doce ceros y unos", "Doce focos con el extintor ideal. Cero errores.", "Cero errores. En mi idioma, eso es un poema.", 35, { suit: "neon", prize: "premio-servidores" })] },
  fundidora: { name: "Capitana Yunque", job: "Metales y calor", look: look({ species: "goat", fur: "#b9a58c", light: "#f6ecd8", mark: "#5f5044", eyes: "stern", brows: 1, cloth: "#8f979c", trim: "#f2a03f", headColor: "#e8a53a" }), hello: "Al metal encendido no se le tira agua. Se le tira polvo D y se le tiene respeto.", lines: ["Traje completo o te quedas mirando. Mirar también enseña.", "La viruta fina arde como una bengala. Se barre todos los días.", "El sudor no apaga nada, pero demuestra interés."], missions: [
    m("fire", 5, "Polvo sobre metal", "Cinco fuegos de metal. El polvo se posa, no se dispara.", "Lo cubriste como quien tapa a un cachorro. Así se hace.", 12, { want: "D" }),
    m("play", 2, "Turno de práctica", "Gana medalla en dos partidas. Aquí los reflejos se templan igual que el acero.", "Templado. Prueba este traje: aguanta más que tú y que yo.", 18, { suit: "aluminio" }),
    m("ideal", 12, "Doce golpes justos", "Doce focos con el extintor ideal. Un golpe, un clavo.", "Doce golpes y ningún dedo. Esto se cuelga en la pared.", 35, { suit: "forjador", prize: "premio-fundidora" })] },
  centro: { name: "Inspectora Vereda", job: "Seguridad de edificios", look: look({ species: "fox", ...COATS.culpeo, eyes: "lashes", outfit: "coat", cloth: "#3a5f8f", trim: "#f5d25a", headColor: "#c9302c", gear: ["clipboard", "badge"] }), hello: "Cuento puertas, escaleras y extintores. A veces, ovejas.", lines: ["Entra a un edificio y busca la segunda salida. La primera la conoce todo el mundo.", "Escalera sí, ascensor no. Lo digo hasta en los cumpleaños.", "Una caja en el pasillo es una pregunta: ¿quién la va a saltar a oscuras?"], missions: [
    m("venue", 5, "Cinco puertas", "Entra en cinco locales o pisos altos y mira por dónde se sale.", "Cinco sitios donde ya no te pierdes ni con humo.", 12),
    m("mend", 5, "Pasillos libres", "Corrige cinco riesgos por el Centro. Los pasillos primero.", "Pasé con una camilla imaginaria. Entró perfecta. Toma.", 18, { suit: "inspector" }),
    m("ideal", 14, "La ciudad entera", "Catorce focos con el extintor ideal. La ciudad tiene todas las letras.", "Me quedé sin casillas que marcar. Es una sensación rarísima.", 40, { suit: "metropoli", prize: "premio-centro" })] },
  laboratorio: { name: "Doctora Ignífuga", job: "Química del fuego", look: look({ species: "chinchilla", ...COATS.chinchilla, eyes: "wide", outfit: "coat", cloth: "#f2f6f4", trim: "#2fa58a", headColor: "#8a5fc0", gear: ["glasses", "badge"] }), hello: "Combustible, calor y aire. Quita uno y no hay fuego. Quita dos y no hay tesis.", lines: ["Todo frasco sin etiqueta es sospechoso. El tuyo también.", "Hice arder un malvavisco con rigor científico. Estaba rico.", "El extintor no es magia: es química con palanca."], missions: [
    m("fire", 6, "Reacción detenida", "Seis fuegos de líquidos del laboratorio. Observa, elige, aplica.", "Resultado reproducible. No hay elogio más alto.", 12, { want: "B" }),
    m("play", 3, "Tres ensayos", "Gana medalla en tres partidas. La repetición es la madre de casi todo.", "Tres ensayos, tres medallas. La muestra es pequeña pero preciosa.", 18, { suit: "quimico" }),
    m("ideal", 12, "Hipótesis confirmada", "Doce focos con el extintor ideal. Quiero el dato limpio.", "Publicado en la puerta de mi nevera. Con imán.", 35, { suit: "burbujas", prize: "premio-laboratorio" })] },
  playa: { name: "Guardia Salitre", job: "Brigada costera", look: look({ species: "otaria", ...COATS.otaria, eyes: "happy", outfit: "stripes", cloth: "#e8543f", trim: "#fff6e4", headColor: "#2f8fb0" }), hello: "Tanta agua al frente y ninguna sirve para el aceite de los churros. Ironías del mar.", lines: ["La fogata en la arena se apaga con agua, no con arena: abajo queda la brasa y alguien pisa.", "Viento de mar por la tarde. El fuego lo sabe antes que tú.", "Vidrio al sol, chispa al pasto. El vidrio se va contigo."], missions: [
    m("fire", 6, "Arena fría", "Seis focos de madera, toallas y ramas. Que nadie se queme un pie mañana.", "Caminé descalzo por todos. Sigo teniendo aletas.", 12, { want: "A" }),
    m("mend", 4, "Marea ordenada", "Corrige cuatro riesgos de la costa. Antes de que suba el viento.", "Quedó como la deja la marea buena. Tu traje, y con bolsillos.", 18, { suit: "salvavidas" }),
    m("ideal", 12, "Doce olas", "Doce focos con el extintor ideal. Una ola, un foco.", "Doce. Las conté con las gaviotas. Una se equivocó.", 35, { suit: "corsario", prize: "premio-playa" })] },
  represa: { name: "Vigía Quebrada", job: "Brigada de montaña", look: look({ species: "mara", ...COATS.mara, eyes: "stern", cloth: "#4f86b5", trim: "#ffffff", headColor: "#e8a53a", gear: ["scarf", "badge"] }), hello: "En la quebrada el fuego sube más rápido que tú. Por eso se ataca desde abajo y de lado.", lines: ["Nunca te pares cuesta arriba de un foco. Nunca.", "La represa da agua, luz y vértigo.", "Un tablero mojado y uno encendido se tratan igual: primero se corta."], missions: [
    m("fire", 5, "Línea de alta tensión", "Cinco fuegos eléctricos. El agua, para la turbina.", "La luz del valle sigue prendida. Es por ti, aunque no lo sepan.", 12, { want: "C" }),
    m("talk", 5, "Voz de quebrada", "Habla con cinco vecinos del cajón. Que el aviso baje antes que el humo.", "El eco ya lo repite. Abrígate, que arriba sopla.", 18, { suit: "andinista" }),
    m("ideal", 12, "Doce cumbres", "Doce focos con el extintor ideal. Sin atajos.", "Doce cumbres. Desde aquí se ve lejos lo que hiciste.", 35, { suit: "condor", prize: "premio-represa" })] },
  basural: { name: "Cabo Hollín", job: "Brigada del Basural", look: look({ species: "chinchilla", ...COATS.chinchilla, eyes: "sleepy", cloth: "#5f6a3a", trim: "#f2d58a", headColor: "#c9573f", gear: ["scarf", "badge"] }), hello: "Aquí no se apaga la torre: se apaga lo de hoy. El humo negro es veneno, así que el viento siempre en la espalda.", lines: ["Un basural arde por dentro. Lo apagado se mira dos veces.", "Me ofrecieron traslado a la Playa. Dije que lo pensaba. Hace nueve años.", "Pila, aerosol y sol: tres cosas que no se juntan."], missions: [
    m("fire", 5, "Lo de hoy", "Cinco focos de cartón y papeles. Mañana habrá otros. Hoy, estos.", "Cinco. Duermo. Gracias.", 12, { want: "A" }),
    m("talk", 5, "Nombres", "Habla con cinco de aquí. Casi nadie les pregunta cómo se llaman.", "Ahora los saludas por su nombre. Toma. Es de turno, pero es tuyo.", 18, { suit: "recuperador" }),
    m("ideal", 12, "Doce veces más", "Doce focos con el extintor ideal. El veneno no perdona apuros.", "Doce. La torre no lo sabe. La gente de abajo, sí.", 35, { prize: "premio-basural" })] },
  reserva: { name: "Guardaparque Ñirre", job: "Brigada de la Reserva", look: look({ species: "austral", ...COATS.austral, eyes: "sleepy", cloth: "#5f7a3a", trim: "#f2e4b0", headColor: "#8a5a34", gear: ["scarf", "badge"] }), hello: "Aquí hay árboles que vieron pasar a los abuelos de tus abuelos. Baja la voz y sube la guardia.", lines: ["La corteza de la araucaria aguanta el fuego. Sus hijos chicos, no.", "Fogatas, solo donde hay piedras puestas. Las puse yo. Una por una.", "Un piñón enterrado es una promesa larga."], missions: [
    m("fire", 6, "Raíces a salvo", "Seis focos de hojas secas. Con cuidado: hay brotes de tres centímetros mirándote.", "Los brotes siguen ahí. Uno te saludó. O fue el viento.", 12, { want: "A" }),
    m("talk", 4, "Escuchar al bosque", "Habla con cuatro personas de la Reserva. Saben cosas que no están en los letreros.", "Ahora caminas distinto. Llévate esto, que de noche hiela.", 18, { suit: "pehuen" }),
    m("ideal", 12, "Mil años más", "Doce focos con el extintor ideal. Por los que vienen.", "Mil años más. No estaremos, pero ellas se van a acordar.", 35, { suit: "ancestral", prize: "premio-reserva" })] },
};

/** Mejoras del equipo: valen en todos los mapas y se pagan con monedas. */
export type GearId = "clock";
export const GEAR: Record<GearId, { label: string; note: string; step: number }> = {
  clock: { label: "Radio de brigada", note: "Con aviso temprano, cada foco apagado regala más segundos.", step: 2 },
};
export const GEAR_PRICES = [40, 90, 160] as const;

interface Saved { done: Partial<Record<ScenarioId, number>>; count: Partial<Record<ScenarioId, number>>; on: ScenarioId[]; gear: Partial<Record<GearId, number>>; passport: number }
const whole = (v: unknown, max: number) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
export class BrigadeBook {
  private done: Partial<Record<ScenarioId, number>> = {};
  private count: Partial<Record<ScenarioId, number>> = {};
  private readonly on = new Set<ScenarioId>();
  private gear: Partial<Record<GearId, number>> = {};
  /** Premios de la Casa de Juegos ya entregados. */
  passport = 0;
  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(BRIGADE_KEY) ?? "{}") as Partial<Saved>;
      for (const zone of Object.keys(BRIGADE) as ScenarioId[]) { this.done[zone] = whole(raw.done?.[zone], 3); this.count[zone] = whole(raw.count?.[zone], 99); if (Array.isArray(raw.on) && raw.on.includes(zone)) this.on.add(zone); }
      for (const id of Object.keys(GEAR) as GearId[]) this.gear[id] = whole(raw.gear?.[id], GEAR_PRICES.length);
      this.passport = whole(raw.passport, 9);
    } catch { /* sin almacenamiento o dañado: brigada nueva */ }
  }
  store() { try { localStorage.setItem(BRIGADE_KEY, JSON.stringify({ done: this.done, count: this.count, on: [...this.on], gear: this.gear, passport: this.passport } satisfies Saved)); } catch { /* En memoria. */ } }
  finished(zone: ScenarioId) { return this.done[zone] ?? 0; }
  mission(zone: ScenarioId): Mission | null { return BRIGADE[zone].missions[this.finished(zone)] ?? null; }
  active(zone: ScenarioId) { return this.on.has(zone); }
  got(zone: ScenarioId) { return this.count[zone] ?? 0; }
  ready(zone: ScenarioId) { const now = this.mission(zone); return !!now && this.active(zone) && this.got(zone) >= now.goal; }
  accept(zone: ScenarioId) { this.on.add(zone); this.count[zone] = 0; this.seen.clear(); this.store(); }
  private readonly seen = new Set<string>();
  /** Esa persona o puerta ya contó para la misión en curso. */
  counted(zone: ScenarioId, id: string) { return this.seen.has(`${zone}/${id}`); }
  /** Apunta algo hecho en una zona. Devuelve la misión si acaba de completarse. */
  note(zone: ScenarioId | null, duty: Duty, id?: string): Mission | null {
    const now = zone && this.on.has(zone) ? this.mission(zone) : null;
    if (!zone || !now || now.duty !== duty || now.want && now.want !== id || this.got(zone) >= now.goal) return null;
    // Con gente y puertas cuentan las distintas, no las repetidas.
    if ((duty === "talk" || duty === "venue") && id) { if (this.seen.has(`${zone}/${id}`)) return null; this.seen.add(`${zone}/${id}`); }
    this.count[zone] = this.got(zone) + 1; this.store();
    return this.count[zone]! >= now.goal ? now : null;
  }
  /** Entrega: pasa a la siguiente y devuelve la premiada. */
  claim(zone: ScenarioId): Mission | null {
    if (!this.ready(zone)) return null;
    const now = this.mission(zone)!;
    this.done[zone] = this.finished(zone) + 1; this.count[zone] = 0; this.on.delete(zone); this.store();
    return now;
  }
  level(id: GearId) { return this.gear[id] ?? 0; }
  price(id: GearId): number | null { return GEAR_PRICES[this.level(id)] ?? null; }
  upgrade(id: GearId) { if (this.price(id) !== null) { this.gear[id] = this.level(id) + 1; this.store(); } }
  /** Pruebas: misiones entregadas en una zona, o nivel de un equipo. */
  rig(what: { zone: ScenarioId; done: number } | { gear: GearId; level: number }) {
    if ("zone" in what) { this.done[what.zone] = what.done; this.count[what.zone] = 0; this.on.delete(what.zone); } else this.gear[what.gear] = what.level;
    this.store();
  }
  bonus(id: GearId) { return this.level(id) * GEAR[id].step; }
  tracker(zone: ScenarioId | null): string | null {
    const now = zone && this.active(zone) ? this.mission(zone) : null;
    return !now ? null : this.ready(zone!) ? `${now.title}: listo. Vuelve con ${BRIGADE[zone!].name}.` : `${now.title}: ${this.got(zone!)} de ${now.goal}.`;
  }
}

/** Un sitio a la vista del punto de partida, sin estorbar a nadie ni pisar la calle. */
export function brigadeSpot(level: LevelDef, nav: NavGrid, busy: ReadonlyArray<{ x: number; z: number }>, roads: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = []): { x: number; z: number } | null {
  const s = level.playerStart, taken = [...busy, ...level.npcSpots, ...level.extinguisherStations, ...(level.doors ?? [])];
  const near = (x: number, z: number) => roads.some((r) => r.some(([bx, bz], i) => { if (!i) return false; const [ax, az] = r[i - 1], dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * k - x, az + dz * k - z) < 2.6; }));
  for (let r = 3.4; r < 16; r += 0.6) for (let i = 0; i < 20; i++) {
    const a = i * 0.314 * (i % 2 ? 1 : -1), x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, at = nav.nearestFree(x, z);
    if (!at || Math.hypot(at.x - x, at.z - z) > 0.4 || near(at.x, at.z) || taken.some((p) => Math.hypot(p.x - at.x, p.z - at.z) < 1.9)) continue;
    if (level.furniture.some((f) => f.h > 0.3 && Math.abs(f.x - at.x) < f.w / 2 + 0.7 && Math.abs(f.z - at.z) < f.d / 2 + 0.7)) continue;
    if (nav.path(s, at)) return at;
  }
  return null;
}
