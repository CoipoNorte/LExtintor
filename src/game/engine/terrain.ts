import * as THREE from "three";
import type { Waterway } from "../world/waterways";
import type { WildMap } from "../world/wildPlaces";
import { CAMP_RIVER, Stream, lakeDisc } from "../world/waterways";
import { CORE, LAND_PATHS, MEADOW, brookStreams, inMeadow } from "../world/campLands";
import { Coast } from "../world/coast";
import { Wildlife } from "../actors/wildlife";
import { audio } from "../audio/audio";
import { biomeOf } from "../world/biomes";
import { blocksPoint } from "../world/geometry";
import { getScenario } from "../world/scenarios";
import { groundPatches, groundRandom } from "../world/surfaces";
import { paintLayer } from "../furniture/wildFurniture";
import { riverRibbon } from "../world/river";
import { System } from "./system";

/** Exteriores: suelo, costa, río y vida silvestre. */
export class Terrain extends System {
  /**
   * Suelo del escenario: tierra, manchas de hierba y un sendero de piedras que
   * sigue el recorrido en S. Todo se hornea en el batch estático.
   */
  buildScenarioGround() {
    const def = getScenario(this.g.scenarioId!);
    if (!def) return;
    const b = this.g.builder;
    const g = this.g.levelGroup;
    const { width, depth } = this.g.level;
    // Los caminos del centro acaban donde siempre; los de fuera siguen desde ahí.
    const coreW = CORE.w;
    const coreD = CORE.d;
    const rng = groundRandom(this.g.level.seed);
    const ground = def.ground;
    // Cada capa de suelo tiene una altura única por elemento: así ninguna cara
    // queda coplanar con otra y el pasto deja de parpadear (z-fighting).
    const patches = groundPatches(width, depth, rng, this.g.level.centerZ);
    // La Pradera es más verde: otros tonos, manchas mayores y menos tierra.
    if (this.g.level.meadow) b.flat(g, 0, 0.0135, MEADOW.z, MEADOW.w, MEADOW.d, "#84854f");
    let from = g.children.length;
    const paint = (layer: number) => { paintLayer(g, from, layer); from = g.children.length; };
    patches.grass.forEach((p, i) => { const lush = inMeadow(p.z); b.cylinder(g, p.x, 0.020 + i * 0.00005, p.z, p.r * (lush ? 1.25 : 1), 0.008, lush ? i % 3 ? "#7a9650" : "#688544" : i % 3 === 0 ? ground.grassDark : ground.grass); });
    paint(0);
    patches.dirt.forEach((p, i) => { const lush = inMeadow(p.z); if (!lush || i % 2) b.cylinder(g, p.x, 0.041 + i * 0.00004, p.z, p.r * (lush ? 0.8 : 1), 0.007, lush ? "#7d6d48" : ground.dirtDark); });
    paint(1);
    // Explanada del centro seguro: plaza de piedra con losas y caminos de
    // piedra hacia los arcos, la casona y la carpa de salida.
    const cx = def.center.x;
    const cz = def.center.z;
    b.cylinder(g, cx, 0.060, cz, def.center.radius * 0.6, 0.008, "#9c9382");
    b.cylinder(g, cx, 0.0615, cz, def.center.radius * 0.6 - 0.35, 0.008, "#ada391");
    let stoneLayer = 0;
    const stoneY = () => 0.067 + stoneLayer++ * 0.00001;
    const plazaRings = [1.2, 2.4, 3.6, 4.7];
    plazaRings.forEach((rad, ringIndex) => {
      const count = 6 + ringIndex * 4;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ringIndex * 0.3;
        const sx = cx + Math.cos(a) * rad + (rng() - 0.5) * 0.12;
        const sz = cz + Math.sin(a) * rad + (rng() - 0.5) * 0.12;
        b.cylinder(g, sx, stoneY(), sz, 0.3 + rng() * 0.12, 0.006, (i + ringIndex) % 2 ? "#b6ab97" : "#a49a86");
      }
    });
    paint(2);
    const ring: Array<[number, number]> = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ring.push([cx + Math.cos(a) * 6.4, cz + Math.sin(a) * 6.4]);
    }
    // Sendero en anillo alrededor del centro y caminos anchos a los bordes
    // del norte, oeste y este. Al sur, los caminos llevan a los puentes del río.
    const spokes: Array<[number, number]> = [
      [cx, cz + 8], [cx, coreD / 2 - 2.9],
      [cx - 8, cz], [-coreW / 2 + 2.6, cz],
      [cx + 8, cz], [coreW / 2 - 2.6, cz],
    ];
    const trails: Array<Array<[number, number]>> = [...LAND_PATHS, ...(this.g.level.meadow?.paths ?? [])].flatMap((line) => line.slice(1).map((p, i): Array<[number, number]> => [line[i], p]));
    const bridgeX = [-15, 0, 15];
    const riverZ = -14;
    for (const bx of bridgeX) {
      // Los caminos a los puentes salen del arco sur, no del centro: así no
      // cruzan la casona ni las mesas de las esquinas.
      trails.push([[cx, -8], [bx, -10.4]]);
      trails.push([[bx, riverZ - 3.5], [bx, -coreD / 2 + 2]]);
      trails.push([[bx, -coreD / 2 + 2], [bx - 8, -coreD / 2 + 2.6]]);
      trails.push([[bx, -coreD / 2 + 2], [bx + 8, -coreD / 2 + 2.6]]);
    }
    // Senderos de los puentes de cuerda, en los extremos del río.
    for (const bx of [-29.2, 29.2]) {
      const inward = bx < 0 ? 7 : -7;
      trails.push([[bx, 0], [bx, -8]]);
      trails.push([[bx, -8], [bx, riverZ + 2.9]]);
      trails.push([[bx, riverZ - 2.9], [bx, -coreD / 2 + 2]]);
      trails.push([[bx, -coreD / 2 + 2], [bx + inward, -coreD / 2 + 2.6]]);
    }
    const lines: Array<Array<[number, number]>> = [
      ...ring.map((p, i): Array<[number, number]> => [p, ring[(i + 1) % ring.length]]),
      ...spokes.map((p): Array<[number, number]> => [[cx, cz], p]),
      ...trails,
      [[cx + 2.6, cz + 4.8], [cx + 4.3, cz + 5.4]],
      [[cx + 4.3, cz + 5.4], [cx + 6.1, cz + 5.6]],
      [[cx - 2.6, cz - 2.0], [cx, cz - 2.8]],
    ];
    for (const [a, c] of lines) {
      const [ax, az] = a;
      const [bx, bz] = c;
      const dist = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.round(dist / 0.9));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = ax + (bx - ax) * t + (rng() - 0.5) * 0.22;
        const z = az + (bz - az) * t + (rng() - 0.5) * 0.22;
        b.cylinder(g, x, stoneY(), z, 0.42 + rng() * 0.16, 0.006, ground.path);
      }
    }
    paint(3);
  }

  /** El río entero en una sola cinta cerrada: orilla, agua, fondo y dos capas de ondas. */
  /** El mar, donde lo hay. */
  coast: Coast | null = null;
  buildRiver() {
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    if (!def) return;
    let seed = (this.g.level.seed ^ 0x9e3779b1) >>> 0;
    const rng = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ (t + Math.imul(t ^ (t >>> 14), 61 | t));
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const { meadow } = this.g.level;
    const wild = this.g.level.wild ?? this.g.level.outside;
    const streams = wild?.streams.map((s) => new Stream(s)) ?? [...brookStreams(), ...(meadow?.streams ?? []).map((s) => new Stream(s))];
    const lakes = meadow ? [meadow.lake, ...(meadow.ponds ?? [])] : [];
    const ribbon = (pad: number, y: number, mat: THREE.Material, order = 0) => {
      const shapes = wild ? [...streams.map((s) => s.ribbon(pad, y)), ...[wild.lake, ...(wild.ponds ?? [])].map((l) => lakeDisc(l, pad, y))] : [riverRibbon(pad, y), ...streams.map((s) => s.ribbon(pad, y - 0.0015)), ...lakes.map((l) => lakeDisc(l, pad, y))];
      for (const geo of shapes) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = order;
        mesh.userData.dynamic = true;
        mesh.receiveShadow = !(mat instanceof THREE.MeshBasicMaterial);
        this.g.levelGroup.add(mesh);
        this.g.levelDisposables.push(geo);
      }
      this.g.levelDisposables.push(mat);
    };
    const paint = (color: string) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
    // Junto al mar, la orilla es de arena mojada y roca clara, no de barro.
    const coastal = !!wild?.sea;
    // Río abajo de todo: verde por los abonos y negro por el aceite.
    const toxic = this.g.scenarioId === "basural";
    const { bed } = wild ?? {};
    if (bed) {
      const mat = paint(biomeOf(this.g.scenarioId).bed);
      for (const geo of [...bed.streams.map((s) => new Stream(s).ribbon(0.5, 0.082)), ...[bed.lake, ...(bed.ponds ?? [])].map((l) => lakeDisc(l, 0.5, 0.082))]) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.userData.dynamic = true;
        mesh.receiveShadow = true;
        this.g.levelGroup.add(mesh);
        this.g.levelDisposables.push(geo);
      }
      this.g.levelDisposables.push(mat);
    }
    ribbon(0.34, 0.086, paint(coastal ? "#d3b176" : toxic ? "#3a3a26" : "#7d6a48"));
    ribbon(0.16, 0.09, paint(coastal ? "#a99b86" : toxic ? "#6f8a2f" : "#6b5839"));
    for (const [pad, y, color] of (coastal ? [[0, 0.094, "#3fa9c4"], [-0.34, 0.098, "#5fc6cd"]] : toxic ? [[0, 0.094, "#5f7f2a"], [-0.5, 0.098, "#1d231a"]] : [[0, 0.094, "#3f86a6"], [-0.34, 0.098, "#4b9cbd"]]) as Array<[number, number, string]>) {
      const mat = paint(color);
      mat.defines = { MIRROR: "" };
      this.g.hasWater = true;
      ribbon(pad, y, mat);
      if (this.g.level.outside) this.g.riverPaint.push({ mat, clear: new THREE.Color(color) });
    }
    {
      for (let layer = 0; layer < 2; layer++) {
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 128;
        const ctx = canvas.getContext("2d")!;
        ctx.clearRect(0, 0, 256, 128);
        const streaks = layer === 0 ? 9 : 7;
        for (let i = 0; i < streaks; i++) {
          const sy = 14 + rng() * 100;
          const sx = rng() * 256;
          const len = 30 + rng() * 58;
          const thick = 3 + rng() * 4;
          ctx.fillStyle = layer === 0 ? "rgba(214,244,250,0.75)" : "rgba(158,224,240,0.62)";
          for (const ox of [sx - 256, sx, sx + 256]) {
            ctx.beginPath();
            ctx.ellipse(ox, sy, len / 2, thick / 2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        for (let i = 0; i < 6; i++) {
          const sy = 10 + rng() * 108;
          const sx = rng() * 256;
          ctx.fillStyle = "rgba(240,252,255,0.8)";
          for (const ox of [sx - 256, sx, sx + 256]) {
            ctx.beginPath();
            ctx.ellipse(ox, sy, 5 + rng() * 6, 1.6, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: layer === 0 ? 0.9 : 0.6,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        ribbon(-0.24, 0.104 + layer * 0.004, mat, 2 + layer);
        this.g.levelDisposables.push(tex);
        this.g.riverFlow.push({ mat, speed: layer === 0 ? 1.7 : 1.0 });
      }
    }
  }

  /** Cursos de agua del sitio: el río del campamento, o arroyos y lago. */
  waterways(): Waterway[] {
    const { meadow } = this.g.level;
    const wild = this.g.level.wild ?? this.g.level.outside;
    const ways = (map: WildMap): Waterway[] => [...map.streams.map((s) => new Stream(s)), ...[map.lake, ...(map.ponds ?? [])].map(({ x, z, r }): Waterway => {
      const loop = r * 0.66;
      return { length: loop * Math.PI * 2, at: (d) => { const a = d / loop; return { x: x + Math.cos(a) * loop, z: z + Math.sin(a) * loop, facing: -a, width: r * 0.68 }; } };
    })];
    return wild ? ways(wild) : [CAMP_RIVER, ...brookStreams(), ...(meadow ? ways(meadow) : [])];
  }

  createWildlife(): Wildlife {
    return new Wildlife({
      ways: this.g.level.wild || this.g.level.outside || this.g.level.brooks ? this.waterways() : undefined,
      level: this.g.level, world: this.g.levelGroup, player: this.g.player, puffs: this.g.puffs, water: this.g.water,
      blocked: (x, z, r) => blocksPoint(this.g.colliders, x, z, r),
      ripple: (x, z, size) => { this.g.ripples.push({ x, z, y: 0.12, age: 0, size }); },
      sound: (name, volume) => audio.nature(name, volume),
      isNight: () => this.g.sky?.night ?? this.g.night,
      busy: () => this.g.scenarioWaveActive || this.g.fires.length > 0,
    });
  }
}
