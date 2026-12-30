import { Ending } from "../sites/ending";
import { FIRE_VISUALS, canExtinguish } from "../rules/extinguishers";
import { audio } from "../audio/audio";
import { liftAt } from "../look/relief";
import { BASKET_SVG, BUBBLES, FIELD_SVG, FLAME_SVG, STAIRS_SVG, WAY_SVG, clamp } from "./constants";
import { inSight, onEdge, type Box } from "./edgeGuide";
import type { FloatKind } from "./types";
import { System } from "./system";

/** Una guía: su dibujo, si está posada y cuánto le falta para llegar. */
export interface Guide { el: HTMLDivElement; arrow: HTMLSpanElement; landed: boolean; near: number }

/** Lo que se pinta sobre la escena: flechas, avisos y globos. */
export class ScreenMarks extends System {
  makeIndicator(kind: "fire" | "stairs" | "field" | "basket" | "way"): Guide {
    const el = document.createElement("div");
    el.className = `edge-indicator ${kind}`;
    el.innerHTML = `<span class="ei-arrow"></span><span class="ei-core">${kind === "fire" ? FLAME_SVG : kind === "field" ? FIELD_SVG : kind === "way" ? WAY_SVG : kind === "basket" ? BASKET_SVG : STAIRS_SVG}</span>`;
    el.style.display = "none";
    this.g.overlay.appendChild(el);
    return { el, arrow: el.firstElementChild as HTMLSpanElement, landed: false, near: 0 };
  }

  /** Texto que sube sobre el lugar donde pasó algo. Se apila para no pisarse. */
  emitPopup(text: string, x: number, y: number, z: number, sub: string | undefined, kind: FloatKind) {
    const p = this.project(x, y, z);
    const live = this.g.overlay.querySelectorAll<HTMLElement>(".float-pop");
    if (live.length > 5) live[0].remove();
    let top = clamp(p.y, 90, this.g.viewH - 120);
    for (const other of live) {
      if (Math.abs(Number(other.dataset.x) - p.x) < 110 && Math.abs(Number(other.dataset.y) - top) < 40) top = Number(other.dataset.y) - 42;
    }
    const el = document.createElement("div");
    el.className = `float-pop ${kind}`;
    el.dataset.x = String(p.x);
    el.dataset.y = String(top);
    el.style.left = `${clamp(p.x, 70, this.g.viewW - 70)}px`;
    el.style.top = `${top}px`;
    const strong = document.createElement("b");
    strong.textContent = text;
    el.appendChild(strong);
    if (sub) {
      const small = document.createElement("span");
      small.textContent = sub;
      el.appendChild(small);
    }
    el.addEventListener("animationend", () => el.remove());
    this.g.overlay.appendChild(el);
  }

  private bubble: { el: HTMLElement; icon: HTMLElement; id: string } | null = null;
  /** Globo que brota sobre lo que se va a tocar, y salta de una cosa a otra. */
  private placeBubble(running: boolean) {
    const option = this.g.promptOptions.find((o) => o.id === this.g.promptChoice) ?? this.g.promptOptions[0];
    // «Levantarse» o «Bajarse» no señalan nada: el globo solo taparía la cara de quien juega.
    if (!running || !option || !option.kind || option.id === "rise" || this.g.talk.inDialogue || this.g.seats.winding || this.g.arcade) { if (this.bubble?.id) { this.bubble.id = ""; this.bubble.el.classList.remove("on"); } return; }
    if (!this.bubble) { const el = document.createElement("div"), icon = document.createElement("i"); el.className = "touch-bubble"; el.appendChild(icon); this.g.overlay.appendChild(el); this.bubble = { el, icon, id: "" }; }
    const { bubble } = this, { npc, target } = option;
    if (bubble.id !== option.id) { bubble.id = option.id; bubble.icon.textContent = BUBBLES[option.kind] ?? "✦"; bubble.el.classList.remove("on"); void bubble.el.offsetWidth; bubble.el.classList.add("on"); }
    const p = this.project(npc?.x ?? target.x, npc ? (npc.y ?? 0) + 1.32 * npc.rig.root.scale.y * Math.max(1, npc.rig.look.height) : 1.15, npc?.z ?? target.z);
    // Si alguien ya está diciendo algo, el globo cede el sitio.
    const said = [...this.g.overlay.querySelectorAll<HTMLElement>(".npc-say")].some((el) => { if (el.style.display === "none") return false; const box = el.getBoundingClientRect(), home = this.g.overlay.getBoundingClientRect(); return box.width > 0 && Math.abs(box.left + box.width / 2 - home.left - p.x) < box.width / 2 + 20 && Math.abs(box.top + box.height / 2 - home.top - p.y + 20) < 40; });
    bubble.el.style.visibility = said ? "hidden" : "visible";
    bubble.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
  }
  project(x: number, y: number, z: number) {
    y += liftAt(x, z);
    if (this.g.camera3d.chasing || this.g.flight instanceof Ending) {
      const { eye } = this.g.flight instanceof Ending ? this.g.flight : this.g.viewCam;
      this.g.tmpV.set(x, y, z).applyMatrix4(eye.matrixWorldInverse);
      // Lo que queda a la espalda se señala por abajo, a su lado.
      if (this.g.tmpV.z > -0.2) return { x: this.g.viewW * (this.g.tmpV.x < 0 ? -1 : 2), y: this.g.viewH * 2 };
      this.g.tmpV.applyMatrix4(eye.projectionMatrix);
    } else this.g.tmpV.set(x, y, z).project(this.g.camera);
    return { x: ((this.g.tmpV.x + 1) / 2) * this.g.viewW, y: ((1 - this.g.tmpV.y) / 2) * this.g.viewH };
  }

  private drawnAt = 0;
  private boxes: Box[] = [];
  private boxesAt = -Infinity;
  /** Dónde están de verdad los paneles en esta pantalla: se miden dos veces por segundo, porque se mueven y cambian de tamaño. */
  private hudBoxes(now: number): Box[] {
    if (now - this.boxesAt < 500) return this.boxes;
    this.boxesAt = now;
    const home = this.g.overlay.getBoundingClientRect();
    this.boxes = [...document.querySelectorAll<HTMLElement>("[data-hud]")].flatMap((el) => {
      const b = el.getBoundingClientRect();
      return b.width < 8 || b.height < 8 ? [] : [{ left: b.left - home.left, top: b.top - home.top, right: b.right - home.left, bottom: b.bottom - home.top }];
    });
    return this.boxes;
  }

  // ===================================================================== overlay
  updateOverlay(running: boolean) {
    const W = Math.max(1, this.g.viewW);
    const H = Math.max(1, this.g.viewH);
    const playerP = this.g.camera3d.chasing ? { x: W / 2, y: H / 2 } : this.project(this.g.player.x, 0, this.g.player.z);
    const now = performance.now(), ease = 1 - Math.exp(-Math.min(0.1, (now - this.drawnAt) / 1000) * 11), panels = running ? this.hudBoxes(now) : [];
    this.drawnAt = now;

    const placed: Array<{ x: number; y: number }> = [];
    /** Sobre lo que se ve, posada encima; si no, en el borde. `land` falso: solo marca el rumbo. */
    const place = (ind: Guide, x: number, y: number, z: number, land = true) => {
      const p = this.project(x, y, z), fresh = ind.el.style.display === "none";
      ind.landed = land && inSight(p, W, H, panels, !fresh && ind.landed);
      const edge = onEdge(playerP, p, W, H, panels);
      // Se despega y se posa de un vuelo corto, no de un salto.
      ind.near = fresh ? +ind.landed : ind.near + (+ind.landed - ind.near) * ease;
      let px = edge.x + (p.x - edge.x) * ind.near, py = edge.y + (p.y - edge.y) * ind.near;
      // Dos en el borde no se pisan; las posadas se quedan con lo suyo.
      if (ind.near < 0.5) for (let i = 0; i < 6; i++) {
        const other = placed.find((q) => Math.hypot(q.x - px, q.y - py) < 40);
        if (!other) break;
        if (Math.abs(px - W / 2) * H > Math.abs(py - H / 2) * W) py = other.y + (py > H / 2 ? -44 : 44);
        else px = other.x + (px > W / 2 ? -44 : 44);
      }
      if (ind.near < 0.5) placed.push({ x: px, y: py });
      ind.el.style.display = "block";
      ind.el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      ind.el.classList.toggle("is-landed", ind.landed);
      ind.arrow.style.transform = ind.landed ? "rotate(1.5708rad) translateX(23px)" : `rotate(${edge.angle}rad) translateX(23px)`;
    };

    let used = 0;
    const { spot: way } = this.g.way;
    if (running && way) {
      if (Math.hypot(way.x - this.g.player.x, way.z - this.g.player.z) < 2.6) {
        this.g.way.spot = null;
        audio.sfx("pickup", 0.6);
        if (way.name !== this.g.course.lessonWay && !this.g.signpost.owns(way.name)) this.g.callbacks.onToast(`Llegaste: ${way.name}.`, "good");
      } else if (this.g.simTime - this.g.way.at > 0.7) this.g.way.trace();
    }
    const step = this.g.way.spot?.path.find((p) => Math.hypot(p.x - this.g.player.x, p.z - this.g.player.z) > 3) ?? this.g.way.spot;
    if (running && step && !this.g.scenarioWaveActive) {
      // Si la meta ya se ve, se posa en ella; si no, marca la próxima esquina del camino.
      const goal = this.g.way.spot!, seen = inSight(this.project(goal.x, 1.7, goal.z), W, H, panels, this.g.wayIndicator.landed);
      if (seen) place(this.g.wayIndicator, goal.x, 1.7, goal.z); else place(this.g.wayIndicator, step.x, 0.6, step.z, false);
    }
    else this.g.wayIndicator.el.style.display = "none";
    const lead = this.g.trips.visit ? this.g.trips.riserAhead() : this.g.trips.drill ? null : this.g.site ? this.g.site.beacon() ?? (this.g.scenarioWaveActive ? null : this.g.cares.care?.beacon() ?? null) : this.g.field.beacon;
    if (running && lead && (this.g.trips.visit || this.g.place === this.g.home)) place(this.g.fieldIndicator, lead.x, 2, lead.z);
    else this.g.fieldIndicator.el.style.display = "none";
    // Canastas: se ven con las patas libres y se esconden durante cualquier actividad.
    const spreads = running && !this.g.scenarioWaveActive && !this.g.duel && !this.g.camp?.active && !this.g.reading && this.g.fires.length === 0 ? this.g.picnics().filter((p) => !p.muted) : [];
    while (this.g.basketIndicators.length < spreads.length) this.g.basketIndicators.push(this.makeIndicator("basket"));
    this.g.basketIndicators.forEach((ind, i) => {
      const at = spreads[i];
      if (at) place(ind, at.x, 1.3, at.z); else ind.el.style.display = "none";
    });
    const { beacon } = this.g.quests;
    if (running && beacon && !this.g.quests.busy) {
      const away = Math.hypot(beacon.x - this.g.player.x, beacon.z - this.g.player.z);
      // El humo lleva la llama; los recados de Flora, su propia señal, que no tapa lo que se busca.
      if (this.g.quests.smoke?.phase === "fire") place(this.g.indicators[used++], beacon.x, 1.6, beacon.z);
      else if (away > 2.4) place(this.g.fieldIndicator, beacon.x, 1.6, beacon.z);
    }
    if (running) {
      for (const fire of this.g.fires) {
        if (used >= this.g.indicators.length || fire.age < 0) continue;
        // A tiro ya se ven su letra y su barra: la guía deja mirar.
        if (fire === this.g.targetFire && this.g.targetInRange) continue;
        place(this.g.indicators[used++], fire.spawn.x, fire.spawn.y + 2.2, fire.spawn.z);
      }
    }
    for (let i = used; i < this.g.indicators.length; i++) {
      if (this.g.indicators[i].el.style.display !== "none") this.g.indicators[i].el.style.display = "none";
    }
    if (running && this.g.cleared && this.g.climbY === 0) {
      place(this.g.stairsIndicator, this.g.level.stairs.x, 1.7, this.g.level.stairs.z);
    } else if (this.g.stairsIndicator.el.style.display !== "none") {
      this.g.stairsIndicator.el.style.display = "none";
    }

    this.placeBubble(running);
    // debris clearing bar
    const clearing = this.g.promptKind === "debris" && this.g.promptDebris && this.g.promptDebris.progress > 0 && !this.g.promptDebris.cleared;
    if (clearing && this.g.promptDebris) {
      const p = this.project(this.g.promptDebris.x, 1.15, this.g.promptDebris.z);
      this.g.debrisBar.style.display = "block";
      this.g.debrisBar.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      this.g.debrisFill.style.transform = `scaleX(${clamp(this.g.promptDebris.progress, 0, 1)})`;
    } else if (this.g.debrisBar.style.display !== "none") {
      this.g.debrisBar.style.display = "none";
    }

    // Letra de la clase sobre cada fuego activo.
    let badgeUsed = 0;
    if (running) {
      for (const fire of this.g.fires) {
        if (badgeUsed >= this.g.fireBadges.length) break;
        const badge = this.g.fireBadges[badgeUsed++];
        const fv = FIRE_VISUALS[fire.fireType];
        if (badge.textContent !== fire.fireType) badge.textContent = fire.fireType;
        badge.style.background = fv.background;
        badge.style.color = fv.text;
        badge.style.display = "grid";
        const p = this.project(fire.spawn.x, fire.spawn.y + 1.45, fire.spawn.z);
        badge.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      }
    }
    for (let i = badgeUsed; i < this.g.fireBadges.length; i++) {
      if (this.g.fireBadges[i].style.display !== "none") this.g.fireBadges[i].style.display = "none";
    }

    const tf = this.g.targetFire;
    if (running && tf && this.g.targetInRange && tf.dying <= 0) {
      const okExt = canExtinguish(tf.fireType, this.g.extinguisherType);
      this.g.hpBar.classList.toggle("extinguisher-correct", okExt);
      this.g.hpBar.classList.toggle("extinguisher-wrong", !okExt);
      const p = this.project(tf.spawn.x, tf.spawn.y + 1.9, tf.spawn.z);
      this.g.hpBar.style.display = "block";
      this.g.hpBar.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      this.g.hpBar.classList.toggle("active", this.g.spraying);
      this.g.hpFill.style.transform = `scaleX(${clamp(tf.hp / tf.maxHp, 0, 1)})`;
    } else if (this.g.hpBar.style.display !== "none") {
      this.g.hpBar.style.display = "none";
    }
  }
}
