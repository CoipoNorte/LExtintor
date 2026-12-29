import type { HeroId } from "../actors/hero";

/**
 * Amistades: conversar con un vecino especial en días distintos del juego. A la
 * tercera charla regala su recuerdo, un objeto que solo tiene esa persona y que
 * se pone en casa. Juntar recuerdos trae ropa y personajes.
 */
export interface Friend { name: string; /** Dónde vive, para saber a quién buscar. */ where: string; keepsake: string; words: string }
export const FRIENDS: readonly Friend[] = [
  { name: "Nickolai", where: "Forestal", keepsake: "Casco de Nickolai", words: "Mi primer casco. Tiene una abolladura: fue una piña. No preguntes." },
  { name: "Anya", where: "Forestal, en la casona", keepsake: "Farolito de Anya", words: "Alumbra poco y acompaña mucho. Como yo de noche." },
  { name: "Lola", where: "Forestal", keepsake: "Sombrero de Lola", words: "Le caben tres mapas y un sándwich. Ahora es tuyo, sin sándwich." },
  { name: "Flora", where: "Forestal, en su carpa", keepsake: "Rosal de Flora", words: "Háblale bajito. Si florece, es que le caíste bien." },
  { name: "Cazuela", where: "Forestal, en la cocina", keepsake: "Olla de la suerte", words: "Nunca se le ha quemado nada. Bueno, una vez. Fue culpa mía." },
  { name: "Bidón", where: "Gasolinera", keepsake: "Surtidor en miniatura", words: "Apagado, cerrado y con sello. Así se guarda un surtidor." },
  { name: "Chispita", where: "Gasolinera", keepsake: "Llave de oro de Chispita", words: "No abre nada. Aprieta todo." },
  { name: "Juan Chonguito", where: "Restaurante", keepsake: "Lomito de yeso", words: "Es de adorno. Lo aclaro porque ya mordieron dos." },
  { name: "Tronco", where: "Centro de datos", keepsake: "Primer computador de Tronco", words: "Tarda diez minutos en encender. Hice una copia, por si acaso." },
  { name: "Felipe", where: "Fundidora", keepsake: "Taza del supervisor", words: "Dice «Correcto». Es lo más cariñoso que tengo." },
  { name: "Copihue", where: "Centro", keepsake: "Copihue de vidrio", words: "La flor no se corta, así que la mandé a soplar en vidrio." },
  { name: "Capitana Raulí", where: "Centro, en la Compañía 19", keepsake: "Campana de la 19", words: "Suena igual que la grande, pero en pijama. Úsala con criterio." },
  { name: "Bigotes", where: "Laboratorio", keepsake: "Frasco que brilla", words: "Brilla solo y nadie sabe por qué. Lo revisé: es inofensivo. Creo." },
  { name: "Marejada", where: "Playa", keepsake: "Salvavidas firmado", words: "Lo firmaron todos los que saqué del agua. Alguno, dos veces." },
  { name: "Nevada", where: "Represa", keepsake: "Bola de nieve", words: "Agítala en verano. Se lo merece el verano." },
  { name: "Pehuén", where: "Reserva", keepsake: "Araucaria recién nacida", words: "Dale agua y mil años. Lo demás lo pone ella." },
];
/** Charlas en días distintos hasta el recuerdo. */
export const TALKS = 3;
export const FRIENDS_KEY = "patitas-amistades:v1";
export const keepsakeId = (name: string) => `recuerdo-${FRIENDS.findIndex((f) => f.name === name)}`;
/** Lo que se gana al juntar tantos recuerdos. */
export const FRIEND_GIFTS: ReadonlyArray<{ at: number; suit?: string; hero?: HeroId }> = [
  { at: 1, suit: "vecino" }, { at: 3, hero: "copihue" }, { at: 5, suit: "abrazo" }, { at: 8, hero: "bidon" }, { at: 12, hero: "anya" }, { at: 16, hero: "rauli" },
];
export type Greeting = { kind: "new"; talks: number } | { kind: "gift"; friend: Friend; count: number } | null;

export class FriendBook {
  private talks: Record<string, { n: number; day: number }> = {};
  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(FRIENDS_KEY) ?? "{}") as Record<string, { n?: unknown; day?: unknown } | null>;
      for (const { name } of FRIENDS) { const one = raw?.[name]; if (one && Number.isInteger(one.n) && Number.isFinite(one.day)) this.talks[name] = { n: Math.max(0, Math.min(TALKS, one.n as number)), day: one.day as number }; }
    } catch { /* sin guardado o dañado: amistades por hacer */ }
  }
  of(name: string) { return this.talks[name]?.n ?? 0; }
  /** Pruebas: charlas que se llevan con alguien. La siguiente cuenta hoy mismo. */
  rig(name: string, n: number) { if (n) this.talks[name] = { n, day: -1 }; else delete this.talks[name]; try { localStorage.setItem(FRIENDS_KEY, JSON.stringify(this.talks)); } catch { /* sin almacenamiento */ } }
  get keepsakes(): Friend[] { return FRIENDS.filter((f) => this.of(f.name) >= TALKS); }
  /** Una charla. Solo cuenta la primera de cada día. */
  greet(name: string, day: number): Greeting {
    const friend = FRIENDS.find((f) => f.name === name), was = this.talks[name];
    if (!friend || was && (was.n >= TALKS || was.day === day)) return null;
    const n = (was?.n ?? 0) + 1;
    this.talks[name] = { n, day };
    try { localStorage.setItem(FRIENDS_KEY, JSON.stringify(this.talks)); } catch { /* sin almacenamiento */ }
    return n >= TALKS ? { kind: "gift", friend, count: this.keepsakes.length } : { kind: "new", talks: n };
  }
}
