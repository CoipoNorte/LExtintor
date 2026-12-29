import * as THREE from "three";
import { Ride } from "../rules/ride";
import { SCARES, Traffic, ZEBRA_THANKS } from "../sites/traffic";
import { audio } from "../audio/audio";
import { heroInfo } from "../actors/hero";
import { SEAT_RISE } from "./constants";
import { System } from "./system";

/** Vehículos: subirse, pasear y el tránsito de la calle. */
export class Roads extends System {
  /** Paseo en marcha: noria o carrusel. */
  ride: Ride | null = null;
  board(f: { x: number; z: number }): boolean {
    const { player } = this.g, at = new THREE.Vector3();
    const group = this.g.spinners.find((o) => o.userData.ride && Math.hypot(o.getWorldPosition(at).x - f.x, at.z - f.z) < 0.4);
    if (!group) return false;
    this.ride = new Ride(group, player);
    const spot = this.ride.at();
    this.g.seats.lounge = { pose: "ride", time: 0, seat: spot.y + SEAT_RISE, back: { x: player.x, z: player.z }, tally: new Map(), seen: new Set(), x: f.x };
    this.g.seats.hopTo(spot.x, spot.z, spot.y + SEAT_RISE);
    player.facing = spot.facing; player.vx = player.vz = 0;
    return true;
  }
  /** Quien va montado va donde va su asiento. */
  followRide(dt: number) {
    const { ride } = this, { lounge } = this.g.seats, { player } = this.g;
    if (!ride || !lounge) return;
    const laps = ride.laps, down = ride.update(dt), spot = ride.at();
    player.x = spot.x; player.z = spot.z; player.facing = spot.facing; lounge.seat = spot.y + SEAT_RISE;
    if (ride.laps > laps) { this.g.marks.emitPopup(`${ride.laps}`, spot.x, spot.y + 1.5, spot.z, ride.laps === 1 ? "¡Una vuelta!" : "vueltas", "score"); audio.sfx("clear", 0.35); this.g.cheer = Math.max(this.g.cheer, 1); }
    if (down) this.g.seats.endLounge();
  }
  /** Bajarse cuando se pide: de la noria, solo al llegar abajo. */
  leaveLounge() {
    const { ride } = this;
    if (!ride) { this.g.seats.endLounge(); return; }
    if (ride.leaving) return;
    ride.leaving = true;
    if (ride.tall) this.g.callbacks.onToast("Ya va: la noria te deja abajo.", "info");
  }

  /** Vehículos de la calle, donde la hay. */
  traffic: Traffic | null = null;
  createTraffic(): Traffic | null {
    const plan = this.g.siteDef?.traffic;
    if (!plan) return null;
    const { player } = this.g;
    const speak = (key: string, lines: readonly string[]) => this.g.camp?.comment(heroInfo(this.g.heroId).name, this.g.chats.nextLine(key, [...lines]));
    return new Traffic({
      builder: this.g.builder, group: this.g.levelGroup, player,
      walkers: () => this.g.npcs,
      calm: () => !this.g.scenarioWaveActive && !this.g.fires.length,
      ready: () => !this.g.motion.leap && !this.g.seats.lounge && !this.g.talk.scenarioDialogue && !this.g.duel && !this.g.arcade && !this.g.camera3d.lens,
      scare: (to, from) => {
        const free = this.g.blocked(to.x, to.z, 0.3) ? this.g.nav?.nearestFree(to.x, to.z) ?? to : to;
        this.g.motion.startLeap(free);
        this.g.motion.leap!.fright = true;
        player.facing = Math.atan2(from.x - player.x, from.z - player.z);
        this.g.marks.emitPopup("¡AY!", player.x, 1.7, player.z, "¡Casi!", "score");
        speak("traffic-scare", this.traffic?.plan.zebras.length ? SCARES : SCARES.slice(0, 2));
      },
      thanks: () => speak("traffic-thanks", ZEBRA_THANKS),
      honk: (near) => audio.sfx("honk", near),
    }, plan);
  }
}
