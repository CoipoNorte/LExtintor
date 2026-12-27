import * as THREE from "three";
import { EXTINGUISHER_VISUALS, type ExtinguisherType } from "./extinguishers";
import { FELIPE, FUTURE_CAST } from "./futureCast";
import { animateRabbit, createRabbit, type CritterAction, type RabbitCostume } from "./npc";
import { BUU_FLORAL, BUU_LOOK, CLASSIC, FLORA_GARDEN, FLORA_LOOK, CREW_LOOKS, FOX_LOOKS, type RabbitLook } from "./rabbitCast";
import { PEPINO_LOOK } from "./sites/kitchenOutskirts";
import { COMETA_LOOK } from "./sites/serverOutskirts";
import { CHISPIN_LOOK } from "./sites/foundryOutskirts";
import { TOTORA_LOOK } from "./sites/gasOutskirts";
import { animateRat, createOutline, createRat, type MouseColorId, type RatPose } from "./rat";

/**
 * Personajes jugables. Los tres primeros son pelajes de Momo; los demás son
 * personajes distintos, con su modelo, sus andares y su propio final.
 */
export type HeroId = MouseColorId | "scientist" | "scientist-fire" | "fox" | "fox-casual" | "buu" | "buu-floral" | "wood" | "flora" | "flora-garden" | "chispita" | "canela" | "tronco" | "chispita-campo" | "totora" | "canela-huerto" | "pepino" | "tronco-campo" | "cometa" | "felipe" | "felipe-taller" | "chispin"
  | "fox-clasico" | "scientist-clasico" | "flora-clasico" | "canela-clasico" | "totora-clasico" | "pepino-clasico" | "tronco-clasico";
/** Personaje, sin contar la ropa. Los trajes se ganan con su dueño. */
export type WhoId = "momo" | "scientist" | "fox" | "buu" | "flora" | "chispita" | "canela" | "tronco" | "totora" | "pepino" | "cometa" | "felipe" | "chispin";
/** El protagonista mide como sus vecinos: un metro escaso, orejas incluidas. */
export const HERO_SCALE = 1;
/** En retratos, cinemáticas y escenas de cerca, con su propio encuadre. */
export const HERO_CLOSE_UP = 1.26;
export type HeroKind = "mouse" | "rabbit" | "fox";

export interface HeroInfo {
  id: HeroId;
  who: WhoId;
  kind: HeroKind;
  /** Nombre del traje o pelaje. */
  outfit: string;
  name: string;
  title: string;
  about: string;
  /** Cómo se consigue. Sin texto, está disponible desde el principio. */
  unlock?: string;
  /** Mapa donde se consigue y por qué medio. Sin él, viene de serie. */
  from?: { map: string; how: string };
  /** Trajes que se ganan aparte de su dueño: qué hay que tener. */
  key?: string;
  /** Su golosina: la que encuentra por los pisos y la gigante de la azotea. */
  treat: { one: string; eaten: string; finale: string; finaleSub: string };
  color: string;
}

const CHEESE = { one: "¡Queso!", eaten: "¡Queso comido!", finale: "¡Queso gigante!", finaleSub: "Momo llegó a la cima y encontró su premio." };
export const HEROES: HeroInfo[] = [
  { id: "cream", who: "momo", outfit: "Crema", kind: "mouse", name: "Momo", title: "Pelaje crema", about: "Pequeño, valiente y con buen olfato para el queso.", treat: CHEESE, color: "#f4b63b" },
  { id: "gray", who: "momo", outfit: "Gris", kind: "mouse", name: "Momo", title: "Pelaje gris", about: "El mismo Momo, con ceniza de más de un rescate.", treat: CHEESE, color: "#9da5ab" },
  { id: "cocoa", who: "momo", outfit: "Cacao", kind: "mouse", name: "Momo", title: "Pelaje cacao", about: "El mismo Momo, versión chocolate caliente.", treat: CHEESE, color: "#8b6044" },
  {
    id: "scientist", who: "scientist", outfit: "Bata de laboratorio", kind: "rabbit", name: "Conejo Científico", title: "Profesor de extintores",
    about: "Avanza a saltitos y nunca se separa de sus gafas.", unlock: "Completa el tutorial «Tipos de extintores».", from: { map: "Tipos de Extintores", how: "Al completar el tutorial." },
    treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "La cosecha del siglo: suficiente para todo el laboratorio." }, color: "#7f97a8",
  },
  {
    id: "fox", who: "fox", outfit: "Uniforme de bombero", kind: "fox", name: "Nickolai", title: "Zorro bombero",
    about: "Zorro culpeo: joven, astuto y con más rescates de los que admite.", unlock: "Gana el desafío de Anya en la casona del Forestal.", from: { map: "Forestal", how: "Al ganar el desafío de Anya en la casona." },
    treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Fría, roja y toda suya. Bueno, igual comparte." }, color: "#e2743a",
  },
  {
    id: "buu", who: "buu", outfit: "Sábana blanca", kind: "rabbit", name: "Buu", title: "Fantasma (dice)",
    about: "Nadie sabe quién hay debajo. Asusta poco y ayuda mucho.", unlock: "Quédate un rato en un piso ya despejado, sin subir. Alguien aparece.", from: { map: "Edificio X", how: "Al conocer al fantasma de los pisos despejados." },
    treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "¿Un fantasma que come zanahorias? Buu. Digo… sí." }, color: "#a99bd0",
  },
];
const suit = (from: HeroId, extra: Pick<HeroInfo, "id" | "outfit" | "title" | "about">): HeroInfo => ({ ...HEROES.find((hero) => hero.id === from)!, ...extra });
HEROES.splice(4, 0, suit("scientist", { id: "scientist-fire", outfit: "Uniforme de bombero", title: "Profesor de guardia", about: "De la pizarra al pasillo: hoy la clase es práctica." }));
HEROES.splice(HEROES.length - 1, 0, suit("fox", { id: "fox-casual", outfit: "Tarde libre", title: "Zorro fuera de turno", about: "Camisa de hojas y corbata floja. El extintor, siempre a mano." }));

HEROES.push(suit("buu", { id: "buu-floral", outfit: "Sábana de flores", title: "Fantasma de primavera", about: "La sábana buena, la de las visitas." }));

HEROES.splice(3, 0, suit("cream", { id: "wood", outfit: "Madera del Halo", title: "Tallado en madera de rayo", about: "Cruje un poco al andar y huele a bosque. La veta le brilla cuando está contento." }));
Object.assign(HEROES[3], { unlock: "Reúne las diecinueve tallas del Halo con Flora, en el sendero del Forestal.", from: { map: "Forestal", how: "Al reunir las diecinueve tallas del Halo con Flora." }, key: "wood", color: "#b5824f" });
HEROES.splice(4, 0, suit("cream", { id: "chick", outfit: "Disfraz de Ave", title: "Pollo de guardia", about: "Cosido a mano, muy suave y nada discreto. Las aves se fían. Los demás se ríen, pero con cariño." }));
Object.assign(HEROES[4], { unlock: "Fotografía las quince aves del Forestal con Lola o Anya.", from: { map: "Forestal", how: "Al fotografiar las quince aves con Lola o Anya." }, key: "chick", color: "#f7cf45" });
HEROES.splice(5, 0, suit("cream", { id: "mono", outfit: "Blanco y negro", title: "Momo malvado (un poco)", about: "Salió de un espejo sin señal. Jura que apaga incendios por llevar la contraria." }));
Object.assign(HEROES[5], { unlock: "En el tutorial hay algo escondido, justo enfrente de la salida. Encuentra a quien está en la jaula.", from: { map: "Tipos de Extintores", how: "Al liberar a quien estaba en la jaula del laboratorio secreto." }, key: "mono", color: "#4a4a4a" });
HEROES.push({
  id: "flora", who: "flora", outfit: "Vestido claro", kind: "rabbit", name: "Flora", title: "Florista del sendero",
  about: "Adorna todo lo que se está quieto. Al fuego le habla bajito, y luego lo apaga.", unlock: "Completa las tres clases de jardinería de Flora, en el sendero del Forestal.", from: { map: "Forestal", how: "Al completar las tres clases de jardinería de Flora." },
  treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias en flor!", finaleSub: "Nadie sabía que florecían así. Ella sí." }, color: "#f2a3b5",
});
HEROES.push(suit("flora", { id: "flora-garden", outfit: "Día de huerto", title: "Jardinera con sombrero", about: "Peto, sombrero de paja y tierra hasta los codos." }));

HEROES.push({
  id: "chispita", who: "chispita", outfit: "Mono de taller", kind: "fox", name: "Chispita", title: "Mecánica de guardia",
  about: "Huele una fuga a tres manzanas. Y un bocadillo, a cuatro.", unlock: "Gana medalla en los cinco minijuegos de la Gasolinera.", from: { map: "Gasolinera", how: "Al ganar medalla en sus cinco minijuegos." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Ni el motor más grande hace tanta ilusión." }, color: "#d5653a",
});
HEROES.push({
  id: "canela", who: "canela", outfit: "Uniforme de cocina", kind: "fox", name: "Canela", title: "Cocinera de guardia",
  about: "Güiña de bosque y fogón. Tapa sartenes con los ojos cerrados. Los abre para probar la salsa.", unlock: "Gana medalla en los cinco minijuegos de la Cocina.", from: { map: "Cocina", how: "Al ganar medalla en sus cinco minijuegos." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Le falta una pizca de canela. A ella no." }, color: "#e8a45c",
});

HEROES.push({
  id: "tronco", who: "tronco", outfit: "Jersey de guardia", kind: "rabbit", name: "Tronco", title: "Informático de guardia",
  about: "Hace copia de seguridad hasta del almuerzo. Si algo arde, primero corta la corriente.", unlock: "Gana medalla en los cuatro minijuegos pequeños del Centro de datos.", from: { map: "Centro de datos", how: "Al ganar medalla en sus cuatro minijuegos pequeños." },
  treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "Crujen casi como la madera. Casi." }, color: "#8a5a3b",
});
HEROES.push({ ...suit("chispita", { id: "chispita-campo", outfit: "Ropa de humedal", title: "Mecánica con botas", about: "Cosida con lonas recicladas. Impermeable. Casi." }),
  key: "chispita-campo", unlock: "Recoge la basura del humedal con Lata, junto a la Gasolinera.", from: { map: "Gasolinera", how: "Al dejar el humedal sin basura, con Lata." }, color: "#3f8f86" });
HEROES.push({
  id: "totora", who: "totora", outfit: "Botas de humedal", kind: "fox", name: "Totora", title: "Bióloga de patrulla",
  about: "Una gata colocolo que adora el agua. Conoce a cada rana por su nombre.", unlock: "Completa los cinco cuidados alrededor de la Gasolinera y habla con Doña Brasa.", from: { map: "Gasolinera", how: "Al completar los cinco cuidados de Villa Retén." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Se derrite despacio. Ni una gota al arroyo." }, color: "#7f8f7a",
});
HEROES.push({ ...suit("canela", { id: "canela-huerto", outfit: "Ropa de huerto", title: "Cocinera de la tierra", about: "Del bancal a la olla en cuarenta pasos. Los ha contado." }),
  key: "canela-huerto", unlock: "Recoge las sobras del valle con Cáscara, junto a la Cocina.", from: { map: "Cocina", how: "Al recoger las sobras del valle, con Cáscara." }, color: "#5f9a5c" });
HEROES.push({
  id: "pepino", who: "pepino", outfit: "Delantal de aprendiz", kind: "fox", name: "Pepino", title: "Chef bombero (en prácticas)",
  about: "Zorrito de Darwin. Sabe hacer pan con pan y apagar un fuego sin correr. Bueno, corriendo un poco.", unlock: "Completa los seis cuidados alrededor de la Cocina y habla con Cucharón.", from: { map: "Cocina", how: "Al completar los seis cuidados de Vega del Perejil." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "De pepino. Alguien tenía que inventarla." }, color: "#e58a45",
});
HEROES.push({ ...suit("tronco", { id: "tronco-campo", outfit: "Ropa de embalse", title: "Informático al aire libre", about: "Bolsillos dentro de los bolsillos. En uno hay un pez. Está bien, tiene agua." }),
  key: "tronco-campo", unlock: "Recoge los aparatos viejos con Reciclón, junto al Centro de datos.", from: { map: "Centro de datos", how: "Al recoger los ocho aparatos viejos, con Reciclón." }, color: "#3fae8c" });
HEROES.push({
  id: "cometa", who: "cometa", outfit: "Abrigo de noche", kind: "rabbit", name: "Cometa", title: "Astrónoma de guardia",
  about: "Una koala que ve un punto naranja en el monte antes que nadie. Si está despierta.", unlock: "Completa los cinco cuidados alrededor del Centro de datos y habla con Abuela Dial.", from: { map: "Centro de datos", how: "Al completar los cinco cuidados de la Colonia Antena." },
  treat: { one: "¡Zanahoria!", eaten: "¡Zanahoria comida!", finale: "¡Zanahorias gigantes!", finaleSub: "Una pasó volando. Pidió un deseo: siesta." }, color: "#6a5fb0",
});
HEROES.push({
  id: "felipe", who: "felipe", outfit: "Camisa y corbata", kind: "fox", name: "Felipe", title: "Supervisor de guardia",
  about: "Serio por fuera. Por dentro también, pero con chistes.", unlock: "Gana medalla en los cuatro minijuegos pequeños de la Fundidora.", from: { map: "Fundidora", how: "Al ganar medalla en sus cuatro minijuegos pequeños." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "Correcta. Es su mayor elogio." }, color: "#8d939b",
});
HEROES.push({ ...suit("felipe", { id: "felipe-taller", outfit: "Ropa de taller", title: "Supervisor sin corbata", about: "Se quitó la corbata un martes. En la Fundidora aún se habla de ello." }),
  key: "felipe-taller", unlock: "Recoge la chatarra con Chispín, junto a la Fundidora.", from: { map: "Fundidora", how: "Al recoger los ocho trozos de chatarra, con Chispín." }, color: "#c9573f" });
HEROES.push({
  id: "chispin", who: "chispin", outfit: "Peto de campanero", kind: "fox", name: "Chispín", title: "Aprendiz de todo lo bueno",
  about: "Casco, careta, guantes, delantal, botas y merienda. Nunca se deja la merienda.", unlock: "Completa los cinco cuidados alrededor de la Fundidora y habla con Tenaza.", from: { map: "Fundidora", how: "Al completar los cinco cuidados del Barrio Yunque." },
  treat: { one: "¡Paleta helada!", eaten: "¡Paleta comida!", finale: "¡Paleta gigante!", finaleSub: "¡La sexta cosa de la lista!" }, color: "#e8a04a",
});

HEROES.push({ ...suit("cream", { id: "degu", outfit: "Pelaje de degú", title: "Vigía de la colonia", about: "Café, de ojos grandes y siempre atento. Ha conocido a toda la fauna de Chile, y se le nota." }),
  key: "degu", unlock: "Observa los veintinueve animales de la fauna chilena, repartidos por todos los mapas.", from: { map: "Todos los mapas", how: "Al completar el álbum de la fauna chilena." }, color: "#a5814f" });
// La ropa y los colores de antes, para quien los eche de menos. Vienen con su dueño.
for (const [from, id, outfit, title, about] of [
  ["fox", "fox-clasico", "Nickolai clásico", "Zorro de cuento", "Naranja entero, como en los cuentos. Dice que era una fase."],
  ["scientist", "scientist-clasico", "Profesor clásico", "Conejo de pizarra", "Blanco tiza. Según él, no era tiza."],
  ["flora", "flora-clasico", "Flora clásica", "Florista rosada", "Rosada de orejas a cola. Las abejas la confundían con una flor."],
  ["canela", "canela-clasico", "Canela clásica", "Gata de fogón", "Del color de su nombre. Con una pizca más de especia."],
  ["totora", "totora-clasico", "Totora clásica", "Bióloga verdosa", "Verde junco: tanto tiempo en el humedal, algo se pega."],
  ["pepino", "pepino-clasico", "Pepino clásico", "Zorrito naranja", "Naranja zanahoria. Con ese nombre, nadie lo entendía."],
  ["tronco", "tronco-clasico", "Tronco clásico", "Castor de peluche", "Más claro y con los dientes blancos. Se los cepillaba mucho."],
] as const) HEROES.push({ ...suit(from, { id, outfit, title, about }) });

export const isUnlocked = (hero: HeroInfo, owned: ReadonlySet<string>) => !hero.unlock || owned.has(hero.key ?? hero.who);
export const heroInfo = (id: HeroId): HeroInfo => HEROES.find((hero) => hero.id === id) ?? HEROES[0];
export const isHeroId = (value: unknown): value is HeroId => HEROES.some((hero) => hero.id === value);

export interface HeroRig {
  id: HeroId;
  root: THREE.Group;
  body: THREE.Object3D;
  arm: THREE.Object3D;
  nozzleTip: THREE.Object3D;
  armL: THREE.Object3D;
  /** Pata izquierda y espalda, para llevar otras cosas. */
  hand: THREE.Object3D;
  back: THREE.Object3D;
  /** Enseña o guarda el extintor entero. */
  gear: (on: boolean) => void;
  marker: THREE.Mesh;
  /** Cola, de la base a la punta. `loose`: nadie más la mueve hueso a hueso. */
  bones: THREE.Object3D[];
  loose: boolean;
  setExtinguisher: (type: ExtinguisherType) => void;
  /** `pace` es la velocidad real en m/s; `pose.speed`, la misma de 0 a 1. */
  animate: (pose: RatPose, t: number, dt: number) => void;
  dispose: () => void;
}

/** Botella a la espalda y boquilla en la pata derecha, sobre cualquier rig de conejo o zorro. */
export function equipFirefighter(rig: ReturnType<typeof createRabbit>, mobile: boolean) {
  const disposables: Array<{ dispose: () => void }> = [];
  const toon = (color: string) => {
    const material = new THREE.MeshToonMaterial({ color });
    disposables.push(material);
    return material;
  };
  const piece = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    disposables.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    mesh.castShadow = !mobile;
    parent.add(mesh);
    return mesh;
  };
  const tank = toon("#c1272d");
  const band = toon("#2456a6");
  const dark = toon("#2c2b29");
  const brass = toon("#d8b25a");
  const back = -0.285;
  const onBody = new THREE.Group();
  const onArm = new THREE.Group();
  rig.body.add(onBody);
  rig.armR.add(onArm);
  piece(onBody, new THREE.CylinderGeometry(0.078, 0.078, 0.24, 14), tank, 0, 0.375, back, 0.1);
  piece(onBody, new THREE.SphereGeometry(0.078, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), tank, 0, 0.493, back - 0.012, 0.1);
  piece(onBody, new THREE.CylinderGeometry(0.082, 0.082, 0.08, 14), band, 0, 0.385, back, 0.1);
  piece(onBody, new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10), brass, 0, 0.58, back - 0.02, 0.1);
  for (const sx of [-1, 1]) piece(onBody, new THREE.BoxGeometry(0.028, 0.2, 0.17), dark, sx * 0.11, 0.4, -0.17, 0.25);
  const hose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.6, back - 0.02), new THREE.Vector3(0.15, 0.62, -0.2), new THREE.Vector3(0.25, 0.5, -0.06), new THREE.Vector3(0.2, 0.43, 0.02),
  ]), 12, 0.019, 6);
  piece(onBody, hose, dark, 0, 0, 0);
  // El brazo cuelga hacia -y: la boquilla lo prolonga y apunta al frente al levantarlo.
  piece(onArm, new THREE.CylinderGeometry(0.024, 0.024, 0.16, 10), dark, 0, -0.26, 0);
  piece(onArm, new THREE.CylinderGeometry(0.026, 0.036, 0.045, 10), brass, 0, -0.35, 0);
  const nozzleTip = new THREE.Object3D();
  nozzleTip.position.set(0, -0.385, 0);
  rig.armR.add(nozzleTip);
  return {
    nozzleTip,
    show: (on: boolean) => { onBody.visible = onArm.visible = on; },
    setExtinguisher: (type: ExtinguisherType) => {
      tank.color.set(EXTINGUISHER_VISUALS[type].body);
      band.color.set(EXTINGUISHER_VISUALS[type].band);
    },
    dispose: () => disposables.forEach((item) => item.dispose()),
  };
}

function createCritterHero(mobile: boolean, id: HeroId, look: RabbitLook, costume?: RabbitCostume): HeroRig {
  const rig = createRabbit(mobile, { look, costume });
  const kit = equipFirefighter(rig, mobile);
  // Solo el protagonista lleva contorno, igual que Momo.
  const outline = createOutline();
  const solid: THREE.Mesh[] = [];
  rig.body.traverse((object) => { if (object instanceof THREE.Mesh && object !== rig.mouth && object !== rig.fine && object.parent !== rig.eyes) solid.push(object); });
  solid.push(rig.footL as THREE.Mesh, rig.footR as THREE.Mesh);
  for (const mesh of solid) mesh.add(new THREE.Mesh(mesh.geometry, outline));

  const hand = new THREE.Object3D();
  hand.position.set(0, -0.26, 0);
  rig.armL.add(hand);
  const back = new THREE.Object3D();
  back.position.set(0, 0.38, -0.32);
  rig.body.add(back);

  const markerGeo = new THREE.RingGeometry(0.4, 0.47, 36);
  const markerMat = new THREE.MeshBasicMaterial({ color: "#fff1cf", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const marker = new THREE.Mesh(markerGeo, markerMat);
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.03;
  marker.renderOrder = 3;
  rig.root.add(marker);
  rig.root.scale.setScalar(HERO_SCALE);
  return {
    id,
    root: rig.root,
    body: rig.body,
    arm: rig.armR,
    nozzleTip: kit.nozzleTip,
    armL: rig.armL,
    hand,
    back,
    gear: kit.show,
    bones: rig.tail,
    loose: false,
    marker,
    setExtinguisher: kit.setExtinguisher,
    animate: (pose, t, dt) => {
      const action: CritterAction | undefined = pose.eating ? "eat" : pose.spraying ? "spray" : pose.cheer ? "cheer"
        : pose.heat || pose.blocked ? "heat" : pose.sit ? "sit" : pose.dancing ? "dance" : undefined;
      animateRabbit(rig, "walk", false, pose.speed * 3.9, t, dt, action);
      if (pose.asleep) rig.eyes.scale.y = 0.08;
      markerMat.opacity = 0.35 + Math.sin(t * 3) * 0.12;
      marker.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
    },
    dispose: () => {
      rig.dispose();
      kit.dispose();
      outline.dispose();
      markerGeo.dispose();
      markerMat.dispose();
    },
  };
}

export function createHero(mobile: boolean, id: HeroId): HeroRig {
  if (id === "fox-clasico") return createCritterHero(mobile, id, { ...FOX_LOOKS.nickolai, ...CLASSIC.fox }, "overol");
  if (id === "scientist-clasico") return createCritterHero(mobile, id, { ...CREW_LOOKS.cientifico, ...CLASSIC.scientist });
  if (id === "flora-clasico") return createCritterHero(mobile, id, { ...FLORA_LOOK, ...CLASSIC.flora });
  if (id === "canela-clasico") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "gata-chef")!.look, ...CLASSIC.canela }, "cocinero");
  if (id === "totora-clasico") return createCritterHero(mobile, id, { ...TOTORA_LOOK, ...CLASSIC.totora });
  if (id === "pepino-clasico") return createCritterHero(mobile, id, { ...PEPINO_LOOK, ...CLASSIC.pepino });
  if (id === "tronco-clasico") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "castor-sistemas")!.look, ...CLASSIC.tronco });
  if (id === "scientist") return createCritterHero(mobile, id, CREW_LOOKS.cientifico);
  if (id === "scientist-fire") return createCritterHero(mobile, id, { ...CREW_LOOKS.cientifico, outfit: "turnout", cloth: "#c9483a", trim: "#f5d25a", gear: ["glasses"] }, "overol");
  if (id === "fox") return createCritterHero(mobile, id, FOX_LOOKS.nickolai, "overol");
  if (id === "fox-casual") return createCritterHero(mobile, id, FOX_LOOKS.nickolaiPaseo);
  if (id === "buu") return createCritterHero(mobile, id, BUU_LOOK);
  if (id === "chispita") return createCritterHero(mobile, id, FUTURE_CAST.find((c) => c.id === "perra-gasolinera")!.look);
  if (id === "chispita-campo") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "perra-gasolinera")!.look, outfit: "overalls", cloth: "#3f8f86", trim: "#f2d25a", head: "straw", headColor: "#e2b75e", gear: ["satchel"] });
  if (id === "totora") return createCritterHero(mobile, id, TOTORA_LOOK);
  if (id === "canela") return createCritterHero(mobile, id, FUTURE_CAST.find((c) => c.id === "gata-chef")!.look, "cocinero");
  if (id === "canela-huerto") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "gata-chef")!.look, outfit: "overalls", cloth: "#5f9a5c", trim: "#f7e3a0", head: "straw", headColor: "#e2b75e", gear: ["satchel"] });
  if (id === "pepino") return createCritterHero(mobile, id, PEPINO_LOOK);
  if (id === "tronco-campo") return createCritterHero(mobile, id, { ...FUTURE_CAST.find((c) => c.id === "castor-sistemas")!.look, outfit: "vest", cloth: "#3fae8c", trim: "#fff3dc", head: "explorer", headColor: "#d9c08a", gear: ["satchel", "glasses"] });
  if (id === "cometa") return createCritterHero(mobile, id, COMETA_LOOK);
  if (id === "felipe") return createCritterHero(mobile, id, FELIPE.look);
  if (id === "felipe-taller") return createCritterHero(mobile, id, { ...FELIPE.look, outfit: "jumpsuit", cloth: "#c9573f", trim: "#f0c419", gear: ["badge"], head: "cap", headColor: "#3f4a5a" });
  if (id === "chispin") return createCritterHero(mobile, id, CHISPIN_LOOK);
  if (id === "tronco") return createCritterHero(mobile, id, FUTURE_CAST.find((c) => c.id === "castor-sistemas")!.look);
  if (id === "flora") return createCritterHero(mobile, id, FLORA_LOOK);
  if (id === "flora-garden") return createCritterHero(mobile, id, FLORA_GARDEN);
  if (id === "buu-floral") return createCritterHero(mobile, id, BUU_FLORAL);
  const rig = createRat(mobile, id);
  rig.root.scale.setScalar(HERO_SCALE);
  return { ...rig, id, loose: true, animate: (pose, t, dt) => animateRat(rig, pose, t, dt) };
}
