import { ActionPlayer, MOVES, type ActorRig, type Verb } from "./actions";
import type { Builder } from "../render/builder";
import type { RabbitRig } from "./npc";
import * as THREE from "three";

/**
 * Faenas: cada vecino, cuando nadie le habla, trabaja en lo suyo con su
 * herramienta. Un barista remueve, una mecánica aprieta, una florista riega.
 */
const TRADES: ReadonlyArray<readonly [RegExp, readonly Verb[]]> = [
  [/mecánic|repuestos|cerrajer|aparatos|baterías|refrigeración|eólico|motorista|ciclista|fontanero|arregla|molinos|tuercas|chatarr|inventora|burbujas en serio|chofer|barquero|embalse/, ["wrench", "check", "wipe"]],
  [/barista|chef|pinche|pizza|plancha|cociner|cocinería|sopaipillas|empanadas|brasa|completos|churros|mermeladas|nubes de azúcar|café para|sirve té|jugos/, ["stir", "wipe", "stir"]],
  [/florista|jardiner|huerta|planta |regante|dunas|bosques|granjero|volunta|viverista|compost|hortelana|hierbas|cría árboles/, ["water", "plant", "dig"]],
  [/arqueólog/, ["dig", "sweep", "read"]],
  [/forja|campaner|herrera|fundidora de|talla /, ["wrench", "lift", "wipe"]],
  [/informátic|programador|cibercafé|digital|seguridad|jugadora|radio/, ["type", "read", "type"]],
  [/entrenador|capitana|salvavidas|bombera|gimnasio|entrena/, ["lift", "look", "check"]],
  [/lavander|vestuario|joyero|letreros|teje|adornos/, ["wipe", "sort", "check"]],
  [/vendedor|almacenera|archiver|transportista|repartidor|mensajer|carter|muebles|mercado|camionero/, ["sort", "check", "sort"]],
  [/mide |inspector|administradora|supervisor|recepcionista|portería|encargad|contable|crítica|nube oscura|multinacional|revisa|dueño|residencia/, ["check", "look", "read"]],
  [/turista|viajera|excursionista|fotógraf|geóloga/, ["photo", "gaze", "read"]],
  [/aves|pájaros|vigía|guarda|bióloga|astrónoma|estrellas|apicultor|encumbra/, ["gaze", "listen", "check"]],
  [/estudiante|alumno|prácticas|estudia|aprendiz|colegio|clases/, ["read", "sweep", "read"]],
  [/pozas|piñones|pescador/, ["pick", "look", "sort"]],
];
export const tradeOf = (job: string | undefined): readonly Verb[] | null => job ? TRADES.find(([words]) => words.test(job.toLowerCase()))?.[1] ?? null : null;

/** La faena de un vecino: ratos de trabajo con descansos, siempre interrumpibles. */
export class Trade {
  private player: ActionPlayer | null = null;
  private body: ActorRig | null = null;
  private turn = 0; private time = 0; private wait = 1.5 + Math.random() * 6;
  verb: Verb | null = null;
  /** Cuánto dura el rato actual. */
  span = 0;
  constructor(readonly verbs: readonly Verb[], private builder: Builder | null) { this.turn = Math.floor(Math.random() * verbs.length); }
  /** Avanza; `free` es falso si le hablan, camina o hay alarma. */
  step(dt: number, free: boolean) {
    if (this.verb) {
      this.time += dt;
      // Interrumpido, suelta la herramienta con el gesto de salida, no de golpe.
      if (!free) this.time = Math.max(this.time, this.span - 0.24);
      if (this.time >= this.span) { this.verb = null; this.wait = 3 + Math.random() * 6; }
      return;
    }
    if (!free || (this.wait -= dt) > 0) return;
    this.verb = this.verbs[this.turn++ % this.verbs.length];
    // Lo que se hace de una vez dura lo suyo; lo que se repite, un buen rato.
    this.span = MOVES[this.verb].span * (ONCE.has(this.verb) ? 1.5 : 3.2);
    this.time = 0;
  }
  pose(rig: RabbitRig, t: number, dt: number) {
    if (!this.verb || !this.builder) { this.rest(); return null; }
    if (!this.body) {
      const hand = new THREE.Object3D();
      hand.position.set(0, -0.2, 0.01); hand.userData.held = true;
      rig.armL.add(hand);
      this.body = { root: rig.root, body: rig.body, arm: rig.armR, armL: rig.armL, hand, paws: PAWS };
    }
    this.player ??= new ActionPlayer(this.builder);
    return this.player.pose(this.body, this.verb, this.time, this.span, t, dt);
  }
  rest() { this.player?.rest(); }
}
const ONCE: ReadonlySet<Verb> = new Set(["photo", "pick", "plant", "look", "gaze", "listen"]);
const PAWS = [new THREE.Vector3(0, -0.185, 0.01), new THREE.Vector3(0, -0.185, 0.01)] as const;
