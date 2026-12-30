import * as THREE from "three";
import type { LevelDef } from "../world/levelTypes";
import { northEdge, southEdge } from "../world/levelShape";
import type { ParticlePool } from "../render/particles";
import { RIVER_LENGTH, riverAt } from "../world/river";
import { CAMP_RIVER, type Waterway } from "../world/waterways";

/**
 * Vida suelta del Forestal: bichitos en las rocas, ranas en la orilla, peces
 * bajo el agua, pájaros en los árboles y rachas de viento. No bloquea nada ni
 * da puntos: solo reacciona a quien pasa.
 */
export type NatureSfx = "buzz" | "chirp" | "croak" | "flutter" | "plop" | "gust" | "cricket" | "fairy";
export interface WildHost {
  level: LevelDef;
  world: THREE.Group;
  player: { x: number; z: number };
  puffs: ParticlePool;
  water: ParticlePool;
  blocked: (x: number, z: number, r: number) => boolean;
  ripple: (x: number, z: number, size: number) => void;
  sound: (name: NatureSfx, volume: number) => void;
  isNight: () => boolean;
  /** Durante una oleada los animales se esconden y callan. */
  busy: () => boolean;
  /** Aguas propias (sendero y bosque antiguo). Sin ellas, el río del campamento. */
  ways?: Waterway[];
}

interface Flyer {
  root: THREE.Group; wings: THREE.Object3D[]; home: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3;
  state: "rest" | "fly" | "away"; t: number; wait: number; bird: boolean; seed: number; perch: number;
}
interface Frog { root: THREE.Group; throat: THREE.Object3D; x: number; z: number; tx: number; tz: number; state: "rest" | "jump" | "away"; t: number; croak: number }
/** Caracoles y escarabajos: van a lo suyo, y el caracol se esconde si te acercas mucho. */
export interface Crawler { root: THREE.Group; body: THREE.Object3D; x: number; z: number; y: number; snail: boolean; seed: number; hide: number; loop: number }
interface Fish { way: Waterway; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; at: number; speed: number; side: number; seed: number }

const SEEN = 13;
const BUGS = ["#f08a4b", "#f7cf5b", "#8fb8e8", "#e88fb0", "#fff4e2", "#b79be0"];
const BIRDS = [["#5f8fc0", "#f4e3c4"], ["#d9664a", "#f7e2c6"], ["#7a9a58", "#f2e7b8"], ["#8a6a52", "#efe0ca"]];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class Wildlife {
  readonly flyers: Flyer[] = [];
  readonly frogs: Frog[] = [];
  readonly fish: Fish[] = [];
  readonly crawlers: Crawler[] = [];
  private trash: Array<{ dispose: () => void }> = [];
  private group = new THREE.Group();
  private perches: THREE.Vector3[] = [];
  private song = 3;
  private wind = 9;
  gust = 0;

  constructor(private host: WildHost) {
    this.group.userData.dynamic = true;
    host.world.add(this.group);
    const { furniture } = host.level;
    const ball = this.keep(new THREE.SphereGeometry(1, 10, 8));
    const wing = this.keep(new THREE.CircleGeometry(1, 10).translate(1, 0, 0).rotateX(-Math.PI / 2));
    const beak = this.keep(new THREE.ConeGeometry(1, 1, 8).rotateX(Math.PI / 2));
    const lambert = (color: string, both = false) => this.keep(new THREE.MeshLambertMaterial({ color, side: both ? THREE.DoubleSide : THREE.FrontSide }));
    const part = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, p: number[], s: number[]) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(p[0], p[1], p[2]);
      mesh.scale.set(s[0], s[1], s[2]);
      parent.add(mesh);
      return mesh;
    };
    const dark = lambert("#2b2222");
    const pair = (root: THREE.Object3D, y: number, size: [number, number], material: THREE.Material) => [0, Math.PI].map((turn) => {
      const hinge = new THREE.Group();
      hinge.position.y = y;
      hinge.rotation.y = turn;
      part(hinge, wing, material, [0, 0, 0], [size[0], 1, size[1]]);
      root.add(hinge);
      return hinge;
    });

    // Mariposas y mariquitas sobre las rocas.
    const wings = BUGS.map((color) => lambert(color, true));
    const rocks = furniture.filter((f) => f.kind === "rock" && Math.abs(f.x) < 30);
    rocks.slice(0, 14).forEach((rock, r) => {
      for (let i = 0; i < 1 + (r % 2); i++) {
        const root = new THREE.Group();
        part(root, ball, dark, [0, 0.03, 0], [0.018, 0.018, 0.05]);
        const home = new THREE.Vector3(rock.x + (i ? 0.14 : -0.06), rock.h * 1.05, rock.z + (i ? 0.1 : -0.04));
        this.addFlyer(root, pair(root, 0.04, [0.055, 0.05], wings[(r + i * 3) % wings.length]), home, false, r * 7 + i);
      }
    });

    // Pájaros en las copas de los árboles.
    const orange = lambert("#f0a23c");
    const trees = furniture.filter((f) => f.kind === "tree");
    this.perches = trees.map((f) => new THREE.Vector3(f.x, f.h + 0.1, f.z));
    for (let i = 0; i < Math.min(9, trees.length); i++) {
      const [coat, belly] = BIRDS[i % BIRDS.length].map((color) => lambert(color));
      const root = new THREE.Group();
      part(root, ball, coat, [0, 0.1, 0], [0.085, 0.085, 0.12]);
      part(root, ball, belly, [0, 0.085, 0.035], [0.07, 0.07, 0.09]);
      part(root, ball, coat, [0, 0.21, 0.07], [0.07, 0.07, 0.07]);
      part(root, beak, orange, [0, 0.2, 0.16], [0.022, 0.022, 0.06]);
      part(root, ball, coat, [0, 0.12, -0.15], [0.03, 0.014, 0.075]);
      for (const s of [-1, 1]) part(root, ball, dark, [s * 0.045, 0.225, 0.122], [0.012, 0.014, 0.01]);
      const perch = Math.floor((i + 0.5) * trees.length / 9) % trees.length;
      this.addFlyer(root, pair(root, 0.13, [0.1, 0.06], coat), this.perches[perch].clone(), true, i * 3 + 1, perch);
    }

    // Ranas en la orilla, mirando al agua.
    const green = lambert("#79a84a");
    const pale = lambert("#dfe8a6");
    const ways = host.ways ?? [CAMP_RIVER];
    for (let i = 0; i < 90 && this.frogs.length < 13; i++) {
      const way = ways[i % ways.length];
      const p = host.ways ? way.at((i * 0.381966 % 1) * way.length) : riverAt((i * 0.381966 % 1) * RIVER_LENGTH);
      const inner = host.ways || p.z < -10 ? (i % 2 ? 1 : -1) : -1;
      // La izquierda de la corriente da al campamento.
      const nx = Math.cos(p.facing) * -inner;
      const nz = -Math.sin(p.facing) * -inner;
      const x = p.x + nx * (p.width / 2 + 0.42);
      const z = p.z + nz * (p.width / 2 + 0.42);
      if (Math.abs(x) > host.level.width / 2 || z < northEdge(host.level) || z > southEdge(host.level)) continue;
      if (host.blocked(x, z, 0.16) || furniture.some((f) => (f.kind === "bridge" || f.kind === "crossing" || f.kind === "stones") && Math.hypot(f.x - x, f.z - z) < 4)) continue;
      if (this.frogs.some((f) => Math.hypot(f.x - x, f.z - z) < 5)) continue;
      const root = new THREE.Group();
      part(root, ball, green, [0, 0.07, 0], [0.1, 0.07, 0.12]);
      part(root, ball, green, [0, 0.125, 0.07], [0.085, 0.055, 0.07]);
      const throat = part(root, ball, pale, [0, 0.085, 0.1], [0.055, 0.04, 0.05]);
      for (const s of [-1, 1]) {
        part(root, ball, green, [s * 0.05, 0.18, 0.08], [0.032, 0.034, 0.032]);
        part(root, ball, dark, [s * 0.055, 0.185, 0.108], [0.016, 0.02, 0.01]);
        part(root, ball, green, [s * 0.1, 0.04, -0.04], [0.04, 0.035, 0.085]);
      }
      this.group.add(root);
      this.frogs.push({ root, throat, x, z, tx: p.x + nx * p.width * 0.2, tz: p.z + nz * p.width * 0.2, state: "rest", t: 0, croak: rand(2, 12) });
    }

    this.addCrawlers(part, ball, lambert);

    // Siluetas de peces.
    const shape = new THREE.Shape();
    shape.moveTo(0.24, 0);
    shape.quadraticCurveTo(0.08, 0.11, -0.13, 0.02);
    shape.lineTo(-0.25, 0.09);
    shape.lineTo(-0.21, 0);
    shape.lineTo(-0.25, -0.09);
    shape.lineTo(-0.13, -0.02);
    shape.quadraticCurveTo(0.08, -0.11, 0.24, 0);
    const outline = this.keep(new THREE.ShapeGeometry(shape, 8).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2));
    for (let i = 0; i < 11; i++) {
      const mat = this.keep(new THREE.MeshBasicMaterial({ color: "#1f5670", transparent: true, opacity: 0, depthWrite: false }));
      const mesh = new THREE.Mesh(outline, mat);
      mesh.renderOrder = 1;
      mesh.scale.setScalar(rand(0.8, 1.5));
      this.group.add(mesh);
      const way = ways[i % ways.length];
      this.fish.push({ way, mesh, mat, at: (i / 11) * way.length, speed: rand(0.5, 1.1) * (i % 3 ? 1 : -1), side: rand(-0.3, 0.3), seed: i * 1.7 });
    }
  }

  /** Bichos del suelo, junto a rocas, troncos y flores. */
  private addCrawlers(part: (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, p: number[], s: number[]) => THREE.Mesh, ball: THREE.BufferGeometry, lambert: (color: string) => THREE.Material) {
    const homes = this.host.level.furniture.filter((f) => (f.kind === "rock" || f.kind === "log" || f.kind === "flower") && Math.abs(f.x) < this.host.level.width / 2 - 2);
    const flesh = lambert("#e8cfa2");
    const shells = ["#d98a6b", "#b9784a", "#e0b264"].map(lambert);
    const swirl = lambert("#9a5a38");
    const wings = ["#2f6f5c", "#7a3b6b", "#c1452f", "#33507a"].map(lambert);
    const dark = lambert("#2b2222");
    const step = Math.max(1, Math.floor(homes.length / 20));
    for (let i = 0; i < Math.min(20, homes.length); i++) {
      const home = homes[i * step];
      const snail = home.kind !== "flower" || i % 3 === 0;
      const root = new THREE.Group();
      const body = new THREE.Group();
      root.add(body);
      if (snail) {
        part(body, ball, flesh, [0, 0.02, 0.02], [0.03, 0.02, 0.1]);
        part(body, ball, flesh, [0, 0.05, 0.1], [0.024, 0.036, 0.026]);
        for (const s of [-1, 1]) part(body, ball, flesh, [s * 0.014, 0.1, 0.115], [0.005, 0.026, 0.005]);
        part(root, ball, shells[i % 3], [0, 0.075, -0.015], [0.042, 0.062, 0.062]);
        for (const s of [-1, 1]) part(root, ball, swirl, [s * 0.036, 0.075, -0.012], [0.012, 0.03, 0.03]);
      } else {
        part(body, ball, wings[i % 4], [0, 0.034, -0.012], [0.038, 0.03, 0.055]);
        part(body, ball, dark, [0, 0.028, 0.045], [0.026, 0.02, 0.022]);
        part(body, ball, dark, [0, 0.055, -0.012], [0.003, 0.012, 0.05]);
        for (const s of [-1, 1]) for (const z of [-0.035, 0, 0.032]) part(body, ball, dark, [s * 0.046, 0.012, z], [0.022, 0.006, 0.006]);
      }
      const a = i * 2.4;
      const r = home.kind === "rock" ? home.w * 0.62 + 0.12 : home.kind === "log" ? home.d * 0.5 + 0.16 : 0.42;
      this.group.add(root);
      root.scale.setScalar(1.25);
      this.crawlers.push({ root, body, x: home.x, z: home.z, y: 0.045, snail, seed: a, hide: 0, loop: r });
    }
  }

  private crawl(dt: number, time: number) {
    const { player } = this.host;
    for (const c of this.crawlers) {
      const pace = c.snail ? 0.035 : 0.34;
      // Avanza un rato y se para otro.
      const go = time * pace + c.seed + Math.sin(time * (c.snail ? 0.3 : 1.3) + c.seed) * (c.snail ? 0.04 : 0.24);
      const x = c.x + Math.cos(go) * c.loop;
      const z = c.z + Math.sin(go) * c.loop;
      const d = Math.hypot(x - player.x, z - player.z);
      c.root.visible = d < SEEN;
      if (!c.root.visible) continue;
      c.root.position.set(x, c.y, z);
      c.root.rotation.y = -go;
      if (c.snail) {
        c.hide += ((d < 0.75 ? 1 : 0) - c.hide) * Math.min(1, dt * 5);
        c.body.scale.set(1, 1 - c.hide * 0.5, 1 - c.hide * 0.75);
      }
    }
  }

  private keep<T extends { dispose: () => void }>(item: T): T {
    this.trash.push(item);
    return item;
  }

  private addFlyer(root: THREE.Group, wings: THREE.Object3D[], home: THREE.Vector3, bird: boolean, seed: number, perch = -1) {
    root.position.copy(home);
    root.rotation.y = seed * 1.9;
    this.group.add(root);
    this.flyers.push({ root, wings, home, from: home.clone(), to: home.clone(), state: "rest", t: 0, wait: rand(8, 26), bird, seed, perch });
  }

  private near(x: number, z: number, range: number) {
    const d = Math.hypot(this.host.player.x - x, this.host.player.z - z);
    return d >= range ? 0 : (1 - d / range) ** 1.3;
  }

  private takeOff(f: Flyer, scared: boolean) {
    const { player } = this.host;
    f.state = "fly";
    f.t = 0;
    f.from.copy(f.root.position);
    const away = Math.atan2(f.home.x - player.x, f.home.z - player.z) + rand(-0.7, 0.7);
    if (f.bird) {
      // A otro árbol, no muy lejos y nunca hacia quien lo asustó.
      const taken = new Set(this.flyers.map((o) => o.perch));
      const options = this.perches.map((p, i) => ({ p, i, d: p.distanceTo(f.home) }))
        .filter((o) => !taken.has(o.i) && o.d > 3 && o.d < 16 && (!scared || Math.hypot(o.p.x - player.x, o.p.z - player.z) > 4));
      const next = options[Math.floor(Math.random() * options.length)];
      if (next) { f.perch = next.i; f.home.copy(next.p); }
      f.to.copy(f.home);
    } else f.to.set(f.home.x + Math.sin(away) * 2.6, 2.4, f.home.z + Math.cos(away) * 2.6);
    this.host.sound("flutter", this.near(f.from.x, f.from.z, 6) * (f.bird ? 1 : 0.45));
  }

  update(dt: number, time: number) {
    this.crawl(dt, time);
    const { host } = this;
    const { player } = host;
    const night = host.isNight();
    const busy = host.busy();
    for (const f of this.flyers) {
      const { root } = f;
      const distance = Math.hypot(root.position.x - player.x, root.position.z - player.z);
      root.visible = f.state !== "away" && !(night && !f.bird) && distance < SEEN;
      f.t += dt;
      let flap = 0.12 + Math.sin(time * 1.6 + f.seed) * 0.1;
      if (f.state === "rest") {
        if (f.bird) {
          // Da saltitos y gira la cabeza.
          const hop = Math.max(0, Math.sin(time * 1.3 + f.seed * 5) - 0.92) * 1.2;
          root.position.set(f.home.x, f.home.y + hop, f.home.z);
          root.rotation.y += Math.sin(time * 0.7 + f.seed * 3) > 0.97 ? dt * 5 : 0;
          flap = 1.35;
        } else flap = 0.35 + Math.abs(Math.sin(time * 1.4 + f.seed)) * 0.95;
        if (distance < (f.bird ? 1.9 : 1.55)) this.takeOff(f, true);
        else if (f.t > f.wait && !night) { f.wait = rand(14, 34); this.takeOff(f, false); }
      } else if (f.state === "fly") {
        const span = f.bird ? Math.max(1.1, f.from.distanceTo(f.to) / 5) : 1.6;
        const k = Math.min(1, f.t / span);
        const e = k * k * (3 - 2 * k);
        const px = root.position.x;
        const pz = root.position.z;
        root.position.lerpVectors(f.from, f.to, e);
        root.position.y += Math.sin(k * Math.PI) * (f.bird ? 1.1 : 0.3);
        if (!f.bird) {
          root.position.x += Math.sin(f.t * 9 + f.seed) * 0.16;
          root.position.z += Math.cos(f.t * 7 + f.seed) * 0.16;
        }
        root.rotation.y = Math.atan2(root.position.x - px, root.position.z - pz);
        flap = Math.sin(f.t * (f.bird ? 34 : 26)) * 0.95;
        if (k >= 1) { f.state = f.bird ? "rest" : "away"; f.t = 0; }
      } else if (f.t > 11 && Math.hypot(f.home.x - player.x, f.home.z - player.z) > 4) {
        f.state = "rest";
        f.t = 0;
        root.position.copy(f.home);
      }
      for (const wing of f.wings) wing.rotation.z = flap;
    }

    for (const frog of this.frogs) {
      const { root } = frog;
      const distance = Math.hypot(frog.x - player.x, frog.z - player.z);
      root.visible = frog.state !== "away" && distance < SEEN;
      frog.t += dt;
      if (frog.state === "rest") {
        root.position.set(frog.x, 0.09, frog.z);
        root.rotation.set(0, Math.atan2(frog.tx - frog.x, frog.tz - frog.z), 0);
        if (distance < 1.5) {
          frog.state = "jump";
          frog.t = 0;
          host.sound("croak", 0.5);
          continue;
        }
        frog.croak -= dt;
        const puff = frog.croak < 0.5 ? Math.abs(Math.sin(frog.croak * 12)) : 0;
        frog.throat.scale.set(0.055 + puff * 0.035, 0.04 + puff * 0.035, 0.05 + puff * 0.03);
        if (frog.croak <= 0) {
          frog.croak = night ? rand(4, 11) : rand(9, 24);
          if (!busy) host.sound("croak", this.near(frog.x, frog.z, 8) * 0.8);
        }
      } else if (frog.state === "jump") {
        const k = Math.min(1, frog.t / 0.42);
        root.position.set(frog.x + (frog.tx - frog.x) * k, 0.09 + Math.sin(k * Math.PI) * 0.55, frog.z + (frog.tz - frog.z) * k);
        root.rotation.x = -0.6 + k * 1.3;
        if (k < 1) continue;
        frog.state = "away";
        frog.t = 0;
        host.sound("plop", 0.6);
        host.ripple(frog.tx, frog.tz, 0.8);
        for (let i = 0; i < 9; i++) host.water.spawn(frog.tx, 0.14, frog.tz, rand(-0.7, 0.7), rand(1, 2.2), rand(-0.7, 0.7), 0.6, 0xdff6fb, 0.08, 0.05, 0.9);
      } else if (frog.t > 16 && distance > 5) { frog.state = "rest"; frog.t = 0; }
    }

    for (const f of this.fish) {
      // Huyen de quien se asoma y a ratos bajan al fondo y no se ven.
      const p = f.way.at(f.at);
      const close = Math.hypot(p.x - player.x, p.z - player.z);
      f.at += dt * f.speed * (close < 2.4 ? 3.2 : 1);
      f.mesh.visible = close < SEEN;
      if (!f.mesh.visible) continue;
      const wave = Math.sin(time * 0.5 + f.seed) * 0.12 + f.side;
      f.mesh.position.set(p.x + Math.cos(p.facing) * wave * p.width, 0.101, p.z - Math.sin(p.facing) * wave * p.width);
      f.mesh.rotation.y = p.facing + (f.speed < 0 ? Math.PI : 0) + Math.sin(time * (5 + Math.abs(f.speed) * 3) + f.seed) * 0.16;
      f.mat.opacity = Math.max(0, Math.min(0.42, Math.sin(time * 0.23 + f.seed * 2.3) * 0.7 + 0.12));
      if (f.mat.opacity > 0.4 && Math.random() < dt * 0.03) { host.ripple(f.mesh.position.x, f.mesh.position.z, 0.7); host.sound("plop", this.near(p.x, p.z, 7) * 0.4); }
    }

    // Cantos: de día pájaros; de noche grillos.
    this.song -= dt;
    if (this.song <= 0) {
      this.song = night ? rand(1.6, 4) : rand(2.5, 7);
      if (!busy) {
        if (night) host.sound("cricket", rand(0.25, 0.55));
        else {
          const singers = this.flyers.filter((f) => f.bird && f.state === "rest");
          const best = Math.max(0, ...singers.map((f) => this.near(f.root.position.x, f.root.position.z, 12)));
          host.sound("chirp", best);
        }
      }
    }

    // Viento: una racha de vez en cuando, con hojas que cruzan la vista.
    this.wind -= dt;
    this.gust = Math.max(0, this.gust - dt);
    if (this.wind <= 0) {
      this.wind = rand(20, 42);
      this.gust = 4.2;
      host.sound("gust", busy ? 0.4 : 0.8);
    }
    if (this.gust > 0.6 && Math.random() < dt * 9) {
      const x = player.x + rand(-7, 3);
      const z = player.z + rand(-5, 5);
      host.puffs.spawn(x, rand(0.7, 2.2), z, rand(1.9, 3), rand(-0.35, 0.25), rand(-0.3, 0.3), rand(1.4, 2.2), [0x8fae5a, 0xd9a24a, 0xb5743c][Math.floor(rand(0, 3))], 0.1, 0.08, 0.95);
    }
  }

  dispose() {
    this.group.removeFromParent();
    for (const item of this.trash) item.dispose();
    this.trash = [];
  }
}
