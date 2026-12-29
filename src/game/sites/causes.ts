import * as THREE from "three";
import type { Origin, Weather } from "../world/climate";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { BASE_LOOK } from "../actors/rabbitCast";
import type { Incident } from "./incidents";

/**
 * Focos que nacen solos en cualquier zona. Siempre hay un motivo y se puede
 * ver: quien se descuida pasa silbando, quien lo hace a propósito sale
 * corriendo, la basura vieja humea y el cielo avisa antes.
 */
export interface Cause extends Incident { origin: Origin; /** Con qué cielo puede pasar; sin nada, con cualquiera. */ when?: (sky: Weather) => boolean }
export const CAUSES: readonly Cause[] = [
  { id: "x-colilla", origin: "descuido", prop: "butt", fire: "A", label: "Apagar la colilla", notice: "Pasó alguien silbando y soltó una colilla encendida.", worse: "¡La colilla ya prendió unas hojas!", cause: "Alguien tiró una colilla sin mirar dónde caía.", lesson: "Una colilla se apaga con agua y se guarda; nunca se tira." },
  { id: "x-parrilla", origin: "descuido", prop: "grill", fire: "K", label: "Tapar la parrilla olvidada", notice: "¿De quién es esa parrilla encendida? Aquí no hay nadie.", worse: "¡La grasa está saltando fuera de la parrilla!", cause: "Se fueron a buscar pan y dejaron la parrilla sola.", lesson: "El fuego para cocinar nunca se deja sin alguien al lado." },
  { id: "x-cargador", origin: "descuido", prop: "strip", fire: "C", label: "Desenchufar la regleta", notice: "Dejaron una regleta con todo enchufado a la intemperie.", worse: "La regleta huele a plástico quemado.", cause: "Cargaban seis aparatos en una sola regleta y se fueron.", lesson: "Una regleta, pocos aparatos, y se desenchufa al salir." },
  { id: "x-bidon", origin: "maldad", prop: "can", fire: "B", label: "Alejar el bidón y ventilar", notice: "¡Eh! Alguien con capucha dejó un bidón y salió corriendo.", worse: "¡Hay un reguero desde el bidón, y huele a bencina!", cause: "Lo dejaron a propósito: quieren los terrenos vacíos y baratos.", lesson: "Si ves a alguien iniciando un fuego, no lo persigas: avisa y descríbelo." },
  { id: "x-trapos", origin: "maldad", prop: "rags", fire: "A", label: "Separar los trapos con bencina", notice: "Esos trapos mojados no estaban ahí. Y alguien corre.", worse: "¡Los trapos ya humean!", cause: "Un encargo mal pagado de alguien que gana cuando se quema.", lesson: "Lo intencional también se previene: vecinos atentos y sitios limpios." },
  { id: "x-basura", origin: "basura", prop: "boxes", fire: "A", label: "Retirar la basura acumulada", notice: "Esa basura lleva días ahí. Está tibia.", worse: "¡La basura humea sola, desde adentro!", cause: "Nadie retiró la basura en muchísimo tiempo y se calentó hasta arder.", lesson: "La basura fermenta y se calienta: se retira a tiempo y se separa." },
  { id: "x-pilas", origin: "basura", prop: "battery", fire: "C", label: "Apartar las pilas de la basura", notice: "Hay pilas hinchadas entre la basura vieja.", worse: "¡Una pila está silbando dentro de la bolsa!", cause: "Tiraron pilas a la basura común y nadie la retiró.", lesson: "Las pilas van a su punto limpio: aplastadas, se encienden." },
  { id: "x-vidrio", origin: "natural", prop: "bottle", fire: "A", when: (sky) => sky.id === "seco" || sky.id === "calor", label: "Sacar la botella del sol", notice: "El sol pega en ese vidrio y hace un puntito blanco en el pasto.", worse: "¡El puntito de sol ya echa humo!", cause: "Una botella hizo de lupa con el sol del mediodía.", lesson: "Un vidrio en el pasto seco enciende igual que un fósforo." },
  { id: "x-pasto", origin: "natural", prop: "dust", fire: "A", when: (sky) => sky.fire > 1.3, label: "Mojar el pasto recalentado", notice: "El pasto está tan seco que cruje solo.", worse: "¡Se levanta humo del pasto!", cause: "Días de aire seco dejaron el pasto como papel.", lesson: "En días secos y con viento, un cortafuegos limpio salva el barrio." },
  { id: "x-rama", origin: "natural", prop: "cable", fire: "C", when: (sky) => sky.wind > 0.6, label: "Cortar la corriente del cable caído", notice: "El viento botó un cable. Zumba.", worse: "¡El cable chisporrotea en el suelo!", cause: "El viento lanzó una rama contra el tendido.", lesson: "Un cable caído no se toca: se corta la corriente y se avisa." },
  { id: "x-rayo", origin: "natural", prop: "exhaust", fire: "A", when: (sky) => sky.id === "tormenta", label: "Enfriar el tronco del rayo", notice: "¡Cayó un rayo! Quedó humeando por dentro.", worse: "¡El tronco arde por dentro!", cause: "Un rayo lo encendió: las tormentas prenden focos aunque llueva.", lesson: "Tras una tormenta se recorre el campo: el rayo quema por dentro y tarda en verse." },
];
/** De toda la lista, lo que puede pasar ahora por ese motivo. */
export const causesOf = (origin: Origin, sky: Weather) => CAUSES.filter((c) => c.origin === origin && (!c.when || c.when(sky)));

/** El culpable, visto de lejos: el descuidado pasea tan tranquilo; el malintencionado huye agachado y mira atrás. */
export class Culprit {
  private rig: RabbitRig;
  private time = 0;
  constructor(parent: THREE.Object3D, mobile: boolean, private kind: "descuido" | "maldad", private from: { x: number; z: number }, private angle: number, private onStep: (x: number, z: number) => void) {
    this.rig = createRabbit(mobile, { look: { ...BASE_LOOK, ...(kind === "maldad" ? { fur: "#4a4650", light: "#6a6470", tempo: 1.5, bounce: 1.2 } : { tempo: 0.8, sway: 1.4 }) } });
    this.rig.root.scale.setScalar(0.95); parent.add(this.rig.root);
    if (kind === "maldad") {
      // Capucha abierta por delante y capa corta: se le ve la cara un instante, y nada más.
      const cloth = new THREE.MeshLambertMaterial({ color: "#5b5478", side: THREE.DoubleSide }), hem = new THREE.MeshLambertMaterial({ color: "#474061", side: THREE.DoubleSide });
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 9, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, Math.PI * 0.66), cloth), cape = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.33, 0.34, 12, 1, true, 0.7, Math.PI * 2 - 1.4), hem);
      hood.position.set(0, 0.86, -0.02); cape.position.set(0, 0.52, -0.02); this.rig.body.add(hood, cape); this.extra = [hood, cape];
    }
    this.update(0, 0);
  }
  private extra: THREE.Mesh[] = [];
  private stride = 0;
  /** Falso cuando ya se perdió de vista. */
  update(dt: number, t: number): boolean {
    this.time += dt; const { time, kind, rig, from } = this, bad = kind === "maldad", hold = bad ? 0.9 : 0.4;
    const go = Math.max(0, time - hold) * (bad ? 4.4 : 1.25), x = from.x + Math.sin(this.angle) * go, z = from.z + Math.cos(this.angle) * go;
    // El malintencionado mira a un lado y a otro antes de huir, y se vuelve a mitad de camino.
    const look = bad ? (time < hold ? Math.sin(time * 9) * 0.8 : time > 1.9 && time < 2.4 ? 2.4 : 0) : Math.sin(time * 1.3) * 0.18;
    rig.root.position.set(x, 0, z); rig.root.rotation.y = this.angle + look; rig.root.rotation.x = bad && time > hold ? 0.2 : 0;
    animateRabbit(rig, "walk", false, time < hold ? 0 : bad ? 1.4 : 0.7, t, dt);
    if (bad && time > hold && (this.stride -= dt) < 0) { this.stride = 0.16; this.onStep(x, z); }
    const end = bad ? 3.6 : 7, fade = Math.min(1, (end - time) / 0.35); rig.root.scale.setScalar(0.95 * Math.max(0.01, fade));
    return time < end;
  }
  dispose() { for (const m of this.extra) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.removeFromParent(); } this.rig.root.removeFromParent(); }
}
