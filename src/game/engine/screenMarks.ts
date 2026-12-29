import { Ending } from "../sites/ending";
import { FIRE_VISUALS, canExtinguish } from "../rules/extinguishers";
import { audio } from "../audio/audio";
import { liftAt } from "../look/relief";
import { BASKET_SVG, BUBBLES, FIELD_SVG, FLAME_SVG, STAIRS_SVG, WAY_SVG, clamp } from "./constants";
import type { FloatKind } from "./types";
import { System } from "./system";

/** Lo que se pinta sobre la escena: flechas, avisos y globos. */
export class ScreenMarks extends System {
  makeIndicator(kind: "fire" | "stairs" | "field" | "basket" | "way") {
    const el = document.createElement("div");
    el.className = `edge-indicator ${kind}`;
    el.innerHTML = `<span class="ei-arrow"></span><span class="ei-core">${kind === "fire" ? FLAME_SVG : kind === "field" ? FIELD_SVG : kind === "way" ? WAY_SVG : kind === "basket" ? BASKET_SVG : STAIRS_SVG}</span>`;
    el.style.display = "none";
    this.g.overlay.appendChild(el);
    return { el, arrow: el.firstElementChild as HTMLSpanElement };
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

  // ===================================================================== overlay
  updateOverlay(running: boolean) {
    const W = Math.max(1, this.g.viewW);
    const H = Math.max(1, this.g.viewH);
    // Los indicadores viven en el borde real de la pantalla. El margen evita
    // que el círculo o la flecha queden cortados por el borde.
    const pad = 36;
    const halfW = Math.max(1, W / 2 - pad);
    const halfH = Math.max(1, H / 2 - pad);
    const cx = W / 2;
    const cy = H / 2;
    const playerP = this.g.camera3d.chasing ? { x: cx, y: cy } : this.project(this.g.player.x, 0, this.g.player.z);
    // Solo se muestra sobre el foco cuando la proximidad es mínima.
    const nearDistance = 2.4;

    const placed: Array<{ x: number; y: number }> = [];
    const place = (
      ind: { el: HTMLDivElement; arrow: HTMLSpanElement },
      x: number,
      y: number,
      z: number,
      distance: number
    ) => {
      const p = this.project(x, y, z);
      const dx = p.x - playerP.x;
      const dy = p.y - playerP.y;
      const onScreen = p.x >= pad && p.x <= W - pad && p.y >= pad && p.y <= H - pad;
      const atTarget = onScreen && distance <= nearDistance;
      let px: number;
      let py: number;
      let ux = dx;
      let uy = dy;
      if (!Number.isFinite(ux) || !Number.isFinite(uy) || (Math.abs(ux) < 0.001 && Math.abs(uy) < 0.001)) {
        ux = 0;
        uy = 1;
      }
      if (atTarget) {
        px = clamp(p.x, cx - halfW, cx + halfW);
        py = clamp(p.y, cy - halfH, cy + halfH);
      } else {
        // Rayo desde el jugador hasta el objetivo, cortado con el borde de la pantalla.
        const ox = clamp(playerP.x, cx - halfW, cx + halfW);
        const oy = clamp(playerP.y, cy - halfH, cy + halfH);
        const tx = ux > 0.001 ? (cx + halfW - ox) / ux : ux < -0.001 ? (cx - halfW - ox) / ux : Infinity;
        const ty = uy > 0.001 ? (cy + halfH - oy) / uy : uy < -0.001 ? (cy - halfH - oy) / uy : Infinity;
        const k = Math.max(0, Math.min(Math.abs(tx), Math.abs(ty)));
        px = clamp(ox + ux * k, cx - halfW, cx + halfW);
        py = clamp(oy + uy * k, cy - halfH, cy + halfH);
      }
      // Nunca encima del marcador ni del mapa.
      if (py < 104 && px < 235) py = 104;
      else if (py < (this.g.scenarioId ? 80 : 205) && px > W - (this.g.scenarioId ? 130 : 185)) py = this.g.scenarioId ? 80 : 205;
      for (let i = 0; i < 6; i++) {
        const other = placed.find((q) => Math.hypot(q.x - px, q.y - py) < 40);
        if (!other) break;
        if (Math.abs(px - cx) > Math.abs(py - cy) * (W / H)) py = other.y + (py > cy ? -44 : 44);
        else px = other.x + (px > cx ? -44 : 44);
      }
      placed.push({ x: px, y: py });
      ind.el.style.display = "block";
      ind.el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      ind.arrow.style.opacity = atTarget ? "0" : "1";
      ind.arrow.style.transform = `rotate(${Math.atan2(uy, ux)}rad) translateX(23px)`;
    };

    let used = 0;
    const { waypoint: way } = this.g;
    if (running && way) {
      if (Math.hypot(way.x - this.g.player.x, way.z - this.g.player.z) < 2.6) {
        this.g.waypoint = null;
        audio.sfx("pickup", 0.6);
        if (way.name !== this.g.course.lessonWay) this.g.callbacks.onToast(`Llegaste: ${way.name}.`, "good");
      } else if (this.g.simTime - this.g.wayAt > 0.7) this.g.traceWay();
    }
    const step = this.g.waypoint?.path.find((p) => Math.hypot(p.x - this.g.player.x, p.z - this.g.player.z) > 3) ?? this.g.waypoint;
    if (running && step && !this.g.scenarioWaveActive) place(this.g.wayIndicator, step.x, 0.6, step.z, step === this.g.waypoint || Math.hypot(step.x - way!.x, step.z - way!.z) < 0.6 ? Math.hypot(step.x - this.g.player.x, step.z - this.g.player.z) : Infinity);
    else this.g.wayIndicator.el.style.display = "none";
    const lead = this.g.trips.visit ? this.g.trips.riserAhead() : this.g.trips.drill ? null : this.g.site ? this.g.site.beacon() ?? (this.g.scenarioWaveActive ? null : this.g.cares.care?.beacon() ?? null) : this.g.field.beacon;
    if (running && lead && (this.g.trips.visit || this.g.place === this.g.home)) place(this.g.fieldIndicator, lead.x, 1.7, lead.z, Math.hypot(lead.x - this.g.player.x, lead.z - this.g.player.z));
    else this.g.fieldIndicator.el.style.display = "none";
    // Canastas: se ven con las patas libres y se esconden durante cualquier actividad.
    const spreads = running && !this.g.scenarioWaveActive && !this.g.duel && !this.g.camp?.active && !this.g.reading && this.g.fires.length === 0 ? this.g.picnics().filter((p) => !p.muted) : [];
    while (this.g.basketIndicators.length < spreads.length) this.g.basketIndicators.push(this.makeIndicator("basket"));
    this.g.basketIndicators.forEach((ind, i) => {
      const at = spreads[i];
      if (at) place(ind, at.x, 0.9, at.z, Math.hypot(at.x - this.g.player.x, at.z - this.g.player.z)); else ind.el.style.display = "none";
    });
    const { beacon } = this.g.quests;
    if (running && beacon && !this.g.quests.busy) {
      const away = Math.hypot(beacon.x - this.g.player.x, beacon.z - this.g.player.z);
      // El humo lleva la llama; los recados de Flora, su propia señal, que no tapa lo que se busca.
      if (this.g.quests.smoke?.phase === "fire") place(this.g.indicators[used++], beacon.x, 0.5, beacon.z, away);
      else if (away > 2.4) place(this.g.fieldIndicator, beacon.x, 0.5, beacon.z, away);
    }
    if (running) {
      for (const fire of this.g.fires) {
        if (used >= this.g.indicators.length || fire.age < 0) continue;
        const dist = Math.hypot(fire.spawn.x - this.g.player.x, fire.spawn.z - this.g.player.z);
        place(this.g.indicators[used++], fire.spawn.x, fire.spawn.y + 0.5, fire.spawn.z, dist);
      }
    }
    for (let i = used; i < this.g.indicators.length; i++) {
      if (this.g.indicators[i].el.style.display !== "none") this.g.indicators[i].el.style.display = "none";
    }
    if (running && this.g.cleared && this.g.climbY === 0) {
      const stairsDist = Math.hypot(this.g.level.stairs.x - this.g.player.x, this.g.level.stairs.z - this.g.player.z);
      place(this.g.stairsIndicator, this.g.level.stairs.x, 0.8, this.g.level.stairs.z, stairsDist);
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
