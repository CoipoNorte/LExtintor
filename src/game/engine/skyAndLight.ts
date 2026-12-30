import * as THREE from "three";
import type { SkyClock } from "../world/dayLight";
import { SkyFx } from "../render/skyFx";
import { SkyGradient, daylightAt } from "../world/dayLight";
import { audio } from "../audio/audio";
import { buildAndes, dimAndes } from "../world/andes";
import { waterWord } from "../world/climate";
import { NIGHT_LAMPS } from "./constants";
import type { GameNpc } from "./types";
import { System } from "./system";

/** Cielo, hora, clima y luces. */
export class SkyAndLight extends System {
  updateSky(dt: number, running: boolean) {
    if (this.g.demo || !this.g.scenarioId) { if (this.g.skyFx) this.g.skyFx.group.visible = false; return; }
    if (running) {
      const turned = this.g.climate.tick(dt), sky = this.g.weather;
      if (sky.id !== this.g.lastWeather) {
        // Solo se avisa cuando de verdad cambia, y nunca encima de una charla.
        if (this.g.lastWeather && this.g.underSky && !this.g.talk.inDialogue) this.g.callbacks.onToast(`${turned ? `${turned[0].toUpperCase()}${turned.slice(1)}: ` : ""}${sky.name.toLowerCase()}. ${sky.tip}`, sky.fire > 1.3 ? "fire" : "info");
        this.g.lastWeather = sky.id;
      }
      if ((this.g.skyTick -= dt) < 0) { this.g.skyTick = 5; this.g.climate.zone(this.g.scenarioId); this.g.tintWater(); }
      if (this.g.culprit && !this.g.culprit.update(dt, this.g.simTime)) { this.g.culprit.dispose(); this.g.culprit = null; }
    }
    const open = this.g.underSky;
    if (!open && !this.g.skyFx) return;
    if (!this.g.skyFx) { this.g.skyFx = new SkyFx(this.g.mobile); this.g.skyFx.aim(this.g.weather, 0, true); this.applyLight(); }
    const fx = this.g.skyFx; if (fx.group.parent !== this.g.scene) this.g.scene.add(fx.group);
    if (!open) { fx.group.visible = false; return; }
    if (fx.aim(this.g.weather, dt)) this.applyLight();
    fx.update(running ? dt : 0, this.g.player, this.g.weather.id === "tormenta" && running, () => audio.sfx("boom", 0.35));
  }
  setSkyClock(mode: SkyClock) { this.g.day.set(mode); this.followClock(true); }
  skyHud() {
    const { now } = this.g.climate, zone = this.g.climate.zone(this.g.scenarioId!), real = this.g.day.mode === "game" ? now.hour : this.g.day.hour;
    return { clock: `${String(Math.floor(real)).padStart(2, "0")}:${String(Math.floor(real % 1 * 6) * 10).padStart(2, "0")}`, part: now.part, date: `${now.weekday}, día ${now.day} · ${now.season}`, id: this.g.weather.id, name: this.g.weather.name, tip: this.g.weather.tip, fire: this.g.weather.fire, water: Math.round(zone.water), waterWord: waterWord(zone.water), litter: Math.round(zone.litter * 100) };
  }
  /** Recoger y arreglar limpia la zona; dejarlo pasar la ensucia. */
  tollZone(litter: number, water: number) { if (this.g.scenarioId) { this.g.climate.touch(this.g.scenarioId, litter, water); this.g.tintWater(); } }
  followClock(now = false) {
    if (!now && performance.now() - this.g.dayTick < 4000) return;
    this.g.dayTick = performance.now();
    if (!this.g.skyFree) return;
    const turned = this.g.night !== this.g.day.night;
    this.g.night = this.g.day.night;
    this.applyLight();
    if (this.g.andes && (turned || this.g.andes.group.visible)) dimAndes(this.g.andes.group, this.g.night, this.g.day.light.low);
  }

  /** Día o noche: luz, cielo y farolillos. */
  applyLight() {
    if (this.g.sky) { this.g.sky.light(); return; }
    const night = this.g.night && !!this.g.scenarioId, { indoors } = this.g;
    const light = this.g.lit ? daylightAt(12.5) : this.g.skyFree ? this.g.day.light : daylightAt(night ? 23 : 13), lit = 1 - light.dark;
    // En los mapas de trabajo la luz tira siempre a su color: atardecer o neón frío.
    const mood = this.g.place === "site" ? this.g.siteDef?.light : undefined, tint = (color: THREE.Color, dusk: number, cold: number, much: number) => { if (mood) color.lerp(this.moodTint.set(mood === "dusk" ? dusk : cold), much * lit); };
    tint(light.sky, 0xffe2c4, 0xdcebff, 0.8); tint(light.sun, 0xffc48a, 0xe2eeff, 0.7); if (mood === "cold") tint(light.amb, 0xd6e6ff, 0xd6e6ff, 0.8);
    this.g.hemiLight.color.copy(light.sky);
    this.g.hemiLight.groundColor.copy(light.soil);
    const feel = this.g.underSky && this.g.skyFx ? this.g.skyFx.feel : null, cloud = Math.max(this.g.gloom, feel?.cloud ?? 0), flash = this.g.skyFx && feel ? this.g.skyFx.flash : 0;
    if (feel) { const grey = this.moodTint.set(0xb9c4cc); light.sun.lerp(grey, cloud * 0.55); for (const c of [light.top, light.low]) c.lerp(grey, Math.min(0.8, cloud * 0.55 + feel.mist * 0.35) * (0.25 + lit * 0.75)); }
    if (this.g.scene.fog instanceof THREE.Fog && this.g.skyFree) { const m = feel?.mist ?? 0; const deep = this.g.scenery.deepWoods; this.g.scene.fog.near = (deep ? 18 : 30) - m * (deep ? 8 : 16); this.g.scene.fog.far = deep ? 66 - m * 22 : (this.g.night ? 85 : 110) - m * 58; }
    this.g.hemiLight.intensity = light.hemi * (1 - cloud * 0.28) + flash * 1.6;
    this.g.ambientLight.color.copy(light.amb);
    if (indoors && night) this.g.ambientLight.color.set(0xffc98a);
    // Por la ventana ya es de noche: dentro, luz de lámpara.
    if (this.g.lit && this.g.night) { this.g.ambientLight.color.set(0xffdcae); this.g.dirLight.color.lerp(this.moodTint.set(0xffd9a0), 0.6); }
    this.g.ambientLight.intensity = light.ambient;
    this.g.dirLight.color.copy(light.sun);
    this.g.dirLight.intensity = light.beam * (1 - cloud * 0.6);
    // Bajo las araucarias el sol casi no llega, y lo que llega viene verde.
    if (this.g.air.deep) { this.g.dirLight.intensity *= 0.42; this.g.hemiLight.color.lerp(this.moodTint.set(0xb6d6a4), 0.5 * lit); this.g.hemiLight.intensity *= 0.82; this.g.ambientLight.color.lerp(this.moodTint.set(0x9cc4a0), 0.5 * lit); }
    if (this.g.skyPaint && this.g.scene.background === this.g.skyPaint.texture) { this.g.skyPaint.paint(light.top, light.low); this.g.scene.fog?.color.copy(light.low); }
    for (const npc of [...this.g.npcs, ...this.g.rangers.map((r) => r.npc)]) this.setLantern(npc, night && !indoors && !this.g.lit);
  }

  /** Tarrito de luciérnagas en la pata izquierda. */
  private readonly moodTint = new THREE.Color();
  private setLantern(npc: GameNpc, on: boolean) {
    if (!on || npc.lantern) {
      if (!on && npc.lantern) {
        npc.lantern.removeFromParent();
        npc.lantern = undefined;
      }
      return;
    }
    this.g.lanternParts ??= {
      frame: new THREE.CylinderGeometry(0.052, 0.052, 0.022, 10), glass: new THREE.SphereGeometry(0.068, 12, 10),
      wood: new THREE.MeshLambertMaterial({ color: "#7a5638" }), light: new THREE.MeshBasicMaterial({ color: "#ffe98a" }),
    };
    const { frame, glass, wood, light } = this.g.lanternParts;
    const lantern = new THREE.Group();
    const jar = new THREE.Mesh(glass, light);
    const lid = new THREE.Mesh(frame, wood);
    lid.position.y = 0.065;
    const base = new THREE.Mesh(frame, wood);
    base.position.y = -0.06;
    lantern.add(jar, lid, base);
    lantern.position.set(-0.3, 0.2, 0.14);
    npc.rig.body.add(lantern);
    npc.lantern = lantern;
  }

  animateNight(t: number) {
    const near = (x: number, z: number) => !!this.g.camera3d.lens || Math.hypot(x - this.g.player.x, z - this.g.player.z) < 9;
    for (const npc of [...this.g.npcs, ...this.g.rangers.map((r) => r.npc)]) {
      if (!npc.lantern) {
        this.setLantern(npc, !this.g.indoors && !this.g.lit);
        continue;
      }
      if (!near(npc.x, npc.z)) continue;
      const y = npc.y ?? 0;
      const pulse = 0.85 + Math.sin(t * 3 + npc.seed * 40) * 0.15;
      this.g.fx.glow(npc.x, y + 0.06, npc.z, 3.1, 0.42 * pulse, true);
      this.g.fx.glow(npc.x, y + 0.3, npc.z, 0.9, 0.34 * pulse);
    }
    for (const o of this.g.roads.traffic?.vehicles ?? []) {
      if (!near(o.x, o.z) && Math.hypot(o.x - this.g.player.x, o.z - this.g.player.z) > 18) continue;
      const [c, s] = [Math.cos(o.yaw), -Math.sin(o.yaw)];
      for (const k of [1.2, 2.6]) this.g.fx.glow(o.x + c * (o.half + k), 0.06, o.z + s * (o.half + k), 1.4 + k * 0.6, 0.42 - k * 0.09, true);
      this.g.fx.glow(o.x + c * o.half, 0.6, o.z + s * o.half, 0.9, 0.5);
    }
    if (this.g.indoors) return;
    // Faroles, escaparates y paradas: charcos de luz cálida.
    for (const f of this.g.level.furniture) {
      const lamp = NIGHT_LAMPS[f.kind];
      if (!lamp || Math.abs(f.x - this.g.player.x) > 14 || Math.abs(f.z - this.g.player.z) > 14) continue;
      const [high, wide, strong] = lamp, k = strong * (0.94 + Math.sin(t * 7 + f.x * 3) * 0.03);
      this.g.fx.glow(f.x, 0.07, f.z, wide, 0.4 * k, true); this.g.fx.glow(f.x, high, f.z, 0.9, 0.42 * k);
    }
    this.g.fx.glow(this.g.player.x, 0.06, this.g.player.z, 3.4, 0.2, true);
    // Luciérnagas sueltas: cada una da vueltas en su propio rincón del bosque.
    for (let i = 0; i < 16; i++) {
      const cell = 11;
      const ax = ((i * 5.3) % cell) + Math.sin(t * 0.5 + i * 2.1) * 0.9;
      const az = ((i * 7.9) % cell) + Math.cos(t * 0.42 + i * 1.7) * 0.9;
      const x = ax + Math.round((this.g.player.x - ax) / cell) * cell;
      const z = az + Math.round((this.g.player.z - az) / cell) * cell;
      const blink = Math.max(0, Math.sin(t * 1.7 + i * 2.4));
      this.g.fx.glow(x, 0.7 + Math.sin(t * 0.9 + i) * 0.35, z, 0.28, blink);
    }
  }

  prepareView(view: THREE.PerspectiveCamera) {
    view.aspect = this.g.viewW / this.g.viewH;
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    this.g.fx.setBillboard(view.quaternion);
    const scale = (this.g.viewH * this.g.pixelRatio) / (2 * Math.tan((view.fov * Math.PI) / 360) * 7);
    for (const pool of [this.g.water, this.g.puffs, this.g.embers, this.g.confetti]) pool.setScale(scale);
  }

  setHorizon(on: boolean) {
    if (!!this.g.scene.background === on) return;
    if (!on) {
      this.g.scene.background = null;
      this.g.scene.fog = null;
      if (this.g.horizon) this.g.horizon.visible = false;
      if (this.g.andes) this.g.andes.group.visible = false;
      this.g.fx.setBillboard(this.g.camera.quaternion);
      return;
    }
    const lab = this.g.tutorial;
    const sky = new THREE.Color(lab ? 0x17202a : this.g.sky ? (this.g.sky.night ? 0x18233c : 0x9db892) : this.g.night ? 0x1c2747 : 0xaedcec);
    this.g.scene.background = sky;
    this.g.scene.fog = new THREE.Fog(sky, this.g.scenery.deepWoods ? 18 : 30, this.g.scenery.deepWoods ? 66 : this.g.night ? 85 : 110);
    if (!lab && !this.g.sky) {
      const { top, low } = this.g.skyFree ? this.g.day.light : daylightAt(this.g.night ? 23 : 13);
      this.g.skyPaint ??= new SkyGradient();
      this.g.skyPaint.paint(top, low);
      this.g.scene.background = this.g.skyPaint.texture; this.g.scene.fog.color.copy(low);
    }
    this.g.horizon ??= new THREE.Mesh(new THREE.CircleGeometry(160, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#7f9f5c" }));
    this.g.horizon.position.y = -0.7;
    this.g.horizon.visible = !lab && !this.g.level.relief;
    this.g.scene.add(this.g.horizon);
    // La cordillera, siempre al oriente. En el cajón del Puelche ya está encima.
    if (!this.g.andes) this.g.scene.add((this.g.andes = buildAndes(true, 1)).group);
    this.g.andes.group.visible = !lab && !this.g.level.relief && !!this.g.scenarioId;
    dimAndes(this.g.andes.group, this.g.sky ? this.g.sky.night : this.g.night, this.g.skyFree ? this.g.day.light.low : undefined);
  }
}
