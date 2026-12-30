import { chores, type Chore } from "../rules/homeChores";
import * as THREE from "three";
import type { Estate } from "../rules/estate";
import type { FurnitureDef } from "../world/levelTypes";
import type { HomeFloor, Placed } from "../rules/home";
import { DECOR, HOME_FLOORS, HOME_LUX, HOME_LUX_UP, HOME_MAIN, PAPERS, PARTS, REP_GOAL, WINDOW_STYLES, findDecor, findPaper, home, soldBy } from "../rules/home";
import { DecorGrid, magnet } from "../rules/homeDecorator";
import { Flight } from "../render/flight";
import { HOME_PLANS, turned } from "../world/homeLevel";
import { HomeHouse, PIECE_COUNT, popAt } from "../furniture/homeHouse";
import { TOKENS, amount, tokensOf } from "../rules/tokens";
import { audio } from "../audio/audio";
import { buildFurniture } from "../furniture/furniture";
import { buzz } from "../input/pad";
import { coinsText } from "../actors/wardrobe";
import { estateById, estateOf, estates } from "../rules/estate";
import { rand } from "./constants";
import type { GameNpc, PromptOption, ScenarioDialogueOption } from "./types";
import { System } from "./system";

/** La casa propia: arreglarla, comprar y decorar. */
export class HomeKeeper extends System {
  // ------------------------------------------------------------- la cabaña
  house: HomeHouse | null = null;
  /** Mueble en las manos: se mueve con quien juega hasta que se coloca. */
  /** El mueble que se lleva en las manos. `free`: el imán aún puede girarlo; quien lo gira a mano manda. */
  ghost: { p: Placed; was: Placed | null; mesh: THREE.Group; pad: THREE.Mesh; ok: boolean; free: boolean; grid: DecorGrid; snapped: string; turnedAt?: { x: number; z: number } } | null = null;
  /** Con esto puesto, cada mueble ofrece moverse. */
  private arranging = false;
  /** Lo que un vecino vende para la cabaña: primero materiales, luego muebles. */
  homeOffers(name: string): ScenarioDialogueOption[] {
    if (!this.g.scenarioId) return [];
    const mine = tokensOf(name).map((t) => t.id);
    const list: ScenarioDialogueOption[] = name === "Anya" && home.stage !== "home" ? [{ id: "cabin:ask", label: home.stage === "call" ? "¿Querías verme?" : home.stage === "repair" ? "La cabaña: ¿qué falta?" : "La cabaña abandonada" }] : [];
    if (home.stage === "repair") for (const part of home.missing) if (mine.includes(part.token)) list.push({ id: `cabin:buy:${part.id}`, label: `${part.label} · ${amount(part.token, part.price)}` });
    const estate = estateOf(name);
    if (estate && !estates.owns(estate)) list.push({ id: `cabin:estate:${estate.id}`, label: estates.ready(estate) ? `${estate.name}: ¡listo!` : estate.name });
    if (soldBy(DECOR, mine, name).length) list.push({ id: "deco:shop", label: "Muebles para tu casa" });
    if (soldBy(PAPERS, mine, name).length) list.push({ id: "deco:papers", label: "Papel mural" });
    if (name === "Dedal") list.push({ id: "wear:racks", label: "Ver la ropa" });
    if (name === "Pitón") list.push({ id: "wear:bottles", label: "Diseños de extintor" });
    return list;
  }
  /** Diálogo de la propia casa, sin nadie enfrente. */
  private askHome(speaker: string, text: string, options: ScenarioDialogueOption[]) {
    this.g.talk.openScenarioDialogue(null, speaker, text, options);
    if (this.g.talk.scenarioDialogue) this.g.talk.scenarioDialogue.role = "¿Qué hacemos?";
    this.g.report.emitHud();
  }
  /** La puerta de la cabaña vieja. */
  openShack() {
    this.g.course.lessonDone("home");
    const { stage, missing } = home;
    const leave = { id: "close", label: "Dejarla estar" };
    if (stage !== "repair") {
      this.askHome("Cabaña abandonada", stage === "call" ? "La puerta no cede. En el buzón hay una nota nueva: «Ven a verme a la casona. Anya»." : `Tablas grises, goteras y un buzón sin cartas. La puerta no cede. Quizá Anya sepa de quién es. Reputación en el bosque: ${home.rep} de ${REP_GOAL}.`, [leave]);
      return;
    }
    if (!missing.length) { this.askHome("Cabaña abandonada", "Está todo: vigas, tejuelas, vidrios y hasta las flores. ¿Manos a la obra?", [{ id: "cabin:fix", label: "¡A repararla!" }, leave]); return; }
    this.askHome("Cabaña abandonada", `Tienes ${PARTS.length - missing.length} de ${PARTS.length} materiales. Toca uno para saber quién lo vende.`, [...missing.map((p) => ({ id: `cabin:part:${p.id}`, label: p.label })), leave]);
  }
  /** La puerta de una propiedad: se entra si es tuya; si no, cuenta qué falta. */
  openEstate(id: string) {
    const estate = estateById(id);
    if (!estate) return;
    this.g.course.lessonDone("home");
    if (estates.owns(estate)) {
      home.from = null;
      this.g.trips.travel("tent", { id: `estate-${id}`, kind: "lodge", x: 0, z: 0, w: 1, d: 1, h: 1, rot: 0, room: 0, burnable: false, variant: estate.floor });
      return;
    }
    const step = estates.step(estate);
    this.askHome(estate.name, step ? `Cerrada, por ahora. Falta: ${step.text.toLowerCase()}. ${estate.boss} guarda la llave.` : `Cerrada. ${estate.boss} guarda la llave y se la da a quien ayuda en el barrio. Confianza: ${estates.known(estate)} de ${estate.deeds}.`, [{ id: "close", label: "Volveré" }]);
  }
  /** Encargos del mandamás de la zona hasta entregar la llave. */
  private dealEstate(estate: Estate, npc: GameNpc, pay: boolean) {
    const say = (text: string, options: ScenarioDialogueOption[] = [{ id: "close", label: "¡Voy!" }]) => this.g.talk.openScenarioDialogue(npc, npc.name, text, options);
    if (estates.index(estate) < 0) {
      if (estates.known(estate) < estate.deeds) { say(`Podría haber una casa para ti en ${estate.where}. Pero primero ayuda por aquí: focos, cuidados y juegos cuentan. Llevas ${estates.known(estate)} de ${estate.deeds}.`); return; }
      if (!pay) { say(estate.pitch, [{ id: `cabin:deal:${estate.id}`, label: "¿Qué hay que hacer?" }, { id: "close", label: "Ahora no" }]); return; }
      estates.accept(estate);
      say(estate.steps[0].ask);
      return;
    }
    const step = estates.step(estate);
    if (!step) return;
    const has = step.kind === "tokens" ? this.g.purse.of(step.token!) : step.kind === "coins" ? this.g.coins.left : estates.count(estate);
    const purse = step.kind === "tokens" || step.kind === "coins";
    if (has < step.goal) { say(`${step.ask} ${purse ? "Llevas" : "Van"} ${has} de ${step.goal}.`); return; }
    if (purse && !pay) { say(step.ask, [{ id: `cabin:deal:${estate.id}`, label: `Entregar ${step.kind === "tokens" ? amount(step.token!, step.goal) : coinsText(step.goal)}` }, { id: "close", label: "Todavía no" }]); return; }
    if (step.kind === "tokens" && !this.g.purse.spend(step.token!, step.goal) || step.kind === "coins" && !this.g.coins.spend(step.goal)) return;
    const last = estates.advance(estate);
    audio.sfx(last ? "rescue" : "clear");
    this.g.cheer = Math.max(this.g.cheer, last ? 2 : 1);
    this.g.burstConfetti(this.g.player.x, 1.2, this.g.player.z, last ? 60 : 24);
    this.g.report.emitHud();
    if (last) { say(`${step.done} ${estate.keys} Está en ${estate.where}.`, [{ id: "close", label: "¡Gracias!" }]); this.g.triumph.win({ title: `¡${estate.name}, a tu nombre!`, who: estate.boss, say: "La llave es tuya. Decórala como quieras: te la ganaste." }); }
    else say(`${step.done} ${estates.step(estate)!.ask}`);
  }
  chooseHome(id: string, npc: GameNpc | null) {
    const [family, action, arg = "", more = ""] = id.split(":");
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.g.talk.openScenarioDialogue(npc, npc?.name ?? "Cabaña", text, options);
    if (family === "deco") { if (npc) this.g.shops.chooseDecor(action, arg, npc); return; }
    if (family === "wear") { if (npc) this.g.shops.chooseWear(action, arg, npc); return; }
    if (action === "estate" || action === "deal") { const estate = estateById(arg); if (estate && npc) this.dealEstate(estate, npc, action === "deal"); return; }
    if (action === "ask") {
      if (home.stage === "wait") { say(`Fue la primera casa del Centro. Un verano sin cortafuegos, y nadie volvió a cuidarla. No se la dejo a cualquiera: apaga focos, echa una mano en el bosque y hablamos. Llevas ${home.rep} de ${REP_GOAL} de reputación.`); return; }
      if (home.stage === "call") {
        home.asked = true;
        home.store();
        audio.sfx("rescue");
        say("Te he visto apagar, plantar y ayudar. El bosque también. Quiero que la cabaña vieja sea tuya, pero hay que repararla. He repartido la lista entre los vecinos: cada uno te venderá una pieza por sus emblemas. Cuando las tengas todas, ve a la puerta.");
        return;
      }
      say(home.missing.length ? `Faltan ${home.missing.length}: ${home.missing.map((p) => `${p.need} (${TOKENS[p.token].from})`).join(", ")}.` : "¡Lo tienes todo! Ve a la cabaña, que yo miro desde la ventana.");
    } else if (action === "part") {
      const part = PARTS.find((p) => p.id === arg);
      if (part) this.askHome("Cabaña abandonada", `${part.label}: cuesta ${amount(part.token, part.price)} (llevas ${this.g.purse.of(part.token)}). Pregunta por ${TOKENS[part.token].holders.slice(0, 2).join(" o ")}. Se ganan así: ${TOKENS[part.token].how}`, [{ id: "cabin:back", label: "Ver la lista" }, { id: "close", label: "Voy a por ello" }]);
    } else if (action === "back") this.openShack();
    else if (action === "buy" && npc) {
      const part = home.missing.find((p) => p.id === arg);
      if (!part) return;
      if (!this.g.purse.spend(part.token, part.price)) { say(`Te faltan ${amount(part.token, part.price - this.g.purse.of(part.token))}. ${TOKENS[part.token].how}`); return; }
      home.parts.add(part.id);
      home.store();
      audio.sfx("clear", 0.5);
      this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 24);
      say(`${part.note} ${home.missing.length ? `Te faltan ${home.missing.length} para la cabaña.` : "¡Con esto ya está todo! A la cabaña."}`);
    } else if (action === "fix") this.startWorks();
    else if (action === "win") this.dressWindow(arg, more);
    else if (action === "papers") this.askPaper();
    else if (action === "paper") {
      const floor = this.homeFloor;
      if (floor === null) return;
      if (home.rolls.has(arg)) home.papers.set(floor, arg); else home.papers.delete(floor);
      home.store();
      this.g.talk.closeScenarioDialogue();
      this.rebuildHome();
      audio.sfx("thud", 0.6);
    }
    else if (action === "take") this.liftPiece(arg);
    else if (action === "more") this.openHomeBox(Number(arg) || 0);
    else if (action === "arrange") { this.g.talk.closeScenarioDialogue(); this.decorate(!this.arranging); }

    this.g.actionCooldown = Math.max(this.g.actionCooldown, 0.25);
  }
  /** De ruina a cabaña: la cámara da la vuelta mientras cada pieza cae en su sitio. */
  private startWorks() {
    const plot = this.g.level.furniture.find((f) => f.id === "forest-home");
    if (!this.house || !plot || home.missing.length) return;
    this.g.talk.closeScenarioDialogue();
    home.fixed = true;
    home.store();
    this.house.begin();
    const { x, z } = plot;
    this.g.player.x = x - 2.4; this.g.player.z = z + 4; this.g.player.facing = Math.PI * 0.85; this.g.player.vx = this.g.player.vz = 0;
    this.g.flight = new Flight("home", [], [
      { at: 0, eye: [x - 1.5, 2.2, z + 7.5], look: [x, 0.7, z] }, { at: 0.35, eye: [x + 6.5, 4.4, z + 6], look: [x, 0.8, z] },
      { at: 0.75, eye: [x + 1.5, 6.4, z + 9], look: [x, 1.1, z] }, { at: 1, eye: [x, 2.6, z + 8.4], look: [x, 1.2, z] },
    ]);
    audio.sfx("rescue");
    this.g.report.emitHud();
  }
  tickWorks(from: number, to: number) {
    this.house?.at(to);
    const { x, z } = this.house!.group.position;
    const dust = (n: number, y: number) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; this.g.puffs.spawn(x + Math.cos(a) * 1.9, y, z + Math.sin(a) * 1.6, Math.cos(a) * 1.4, rand(0.3, 1.4), Math.sin(a) * 1.4, rand(0.6, 1.2), 0xd8c6a4, 0.3, 0.8, 0.3); } };
    if (Math.floor(to * 5) !== Math.floor(from * 5) && to > 0.8 && to < 4.6) dust(5, rand(0.2, 2.6));
    for (let i = 0; i < PIECE_COUNT; i++) { const at = popAt(i) + 0.4; if (from < at && to >= at) { audio.sfx("thud", 0.9); dust(14, i > 2 ? 2 : 0.3); } }
    const done = popAt(PIECE_COUNT - 1) + 0.6;
    if (from < done && to >= done) { audio.sfx("clear"); for (const s of [-2.4, 0, 2.4]) this.g.burstConfetti(x + s, 2.4, z + 2, 40); }
    if (to > done) this.g.cheer = Math.max(this.g.cheer, 0.2);
  }
  // Por dentro
  get homeFloor(): HomeFloor | null { const n = this.g.level.lodge; return this.g.place === "tent" && HOME_FLOORS.includes(n as HomeFloor) ? n as HomeFloor : null; }
  homeChoices(): PromptOption[] {
    const floor = this.homeFloor;
    if (floor === null) return [];
    const { player } = this.g;
    const plan = HOME_PLANS[floor];
    if (this.ghost) {
      const { p, ok, was } = this.ghost;
      const act = (id: string, label: string, name: string, run: () => void): PromptOption => ({ id: `home-ghost-${id}`, kind: "quest", label, name, target: p, run });
      return [
        act("put", ok ? "Dejar aquí" : "Aquí no cabe", "Dejar", () => this.dropPiece()), act("turn", "Girar", "Girar", () => this.turnGhost()),
        ...(was ? [act("back", "Devolver a su sitio", "Devolver", () => this.returnPiece())] : []), act("stow", "Guardar en la caja", "Guardar", () => this.stowPiece()),
      ];
    }
    const near = (p: { x: number; z: number }, r: number) => Math.hypot(p.x - player.x, p.z - player.z) < r;
    const list: PromptOption[] = [];
    for (const s of plan.stairs) if (near(s.stand, 0.75)) list.push({ id: `home-stairs-${s.to}`, kind: "door", label: s.to === HOME_LUX || s.to === HOME_LUX_UP ? s.up ? "Subir a la terraza" : "Bajar al ático" : s.to === HOME_MAIN ? "Planta principal" : s.up ? "Subir al segundo piso" : "Bajar al subterráneo", name: s.up ? "Subir" : "Bajar", target: s, run: () => this.changeFloor(s.to) });
    if (near(plan.box, 1)) list.push({ id: "home-box", kind: "quest", label: "Caja de mudanza", name: "Caja", target: plan.box, run: () => this.openHomeBox() });
    if (!this.arranging && home.placed.some((p) => p.floor === floor) && near(plan.box, 1)) list.push({ id: "home-arrange", kind: "quest", label: "Decorar", name: "Decorar", target: plan.box, run: () => this.decorate(true) });
    if (!this.arranging) {
      // Una labor a la vez, la del mueble más cercano: así no tapa lo que cada mueble ya hace.
      const reach = (f: FurnitureDef) => Math.hypot(f.x - player.x, f.z - player.z) - Math.max(f.w, f.d) / 2;
      const item = this.g.level.furniture.filter((f) => reach(f) < 0.9 && chores.of(f.kind)).sort((a, b) => reach(a) - reach(b))[0], chore = item && chores.of(item.kind);
      if (chore) list.push({ id: `chore-${chore.id}`, kind: "quest", label: chore.label, name: chore.name, target: item, run: () => this.doChore(chore) });
    }
    for (const win of plan.windows) if (near(win, 1.15)) list.push({ id: `home-window-${win.id}`, kind: "quest", label: "Cambiar la ventana", name: "Ventana", target: win, run: () => this.askWindow(win.id) });
    if (this.arranging) {
      const gap = (f: FurnitureDef) => { const t = Math.abs(Math.sin(f.rot)) > 0.7; return Math.hypot(Math.max(0, Math.abs(player.x - f.x) - (t ? f.d : f.w) / 2), Math.max(0, Math.abs(player.z - f.z) - (t ? f.w : f.d) / 2)); };
      // Sobre una alfombra, lo de encima va primero.
      const far = (f: FurnitureDef) => gap(f) + (f.kind === "homerug" ? 1 : 0);
      for (const item of this.g.level.furniture.filter((f) => f.kind !== "homefit" && gap(f) < 0.7).sort((a, b) => far(a) - far(b)).slice(0, 2)) {
        const at = Number(item.id.split("-")[2]), placed = home.placed[at];
        if (placed) list.push({ id: `home-move-${at}`, kind: "quest", label: `Mover: ${findDecor(placed.piece)!.label}`, name: "Mover", target: item, run: () => this.liftPiece(placed.piece, placed) });
      }
      if (home.boxed.length && !near(plan.box, 1)) list.push({ id: "home-more", kind: "quest", label: "Sacar otro mueble", name: "Sacar otro", target: player, run: () => this.openHomeBox() });
      list.push({ id: "home-arrange-end", kind: "quest", label: "Terminar de decorar", name: "Terminar", target: player, run: () => this.decorate(false) });
    }
    return list;
  }
  private doChore(chore: Chore) {
    const pay = chores.finish(chore.id);
    this.g.seats.makeGesture(chore.verb); audio.sfx("pickup", 0.7);
    if (pay) { this.g.coins.add(pay); this.g.marks.emitPopup(`+${pay}`, this.g.player.x, 1.7, this.g.player.z, chore.name, "score"); }
    this.g.callbacks.onToast(chore.lesson, "good");
    this.g.shops.jot({ kind: "chore", id: chore.id });
    this.g.report.emitHud();
  }
  private decorate(on: boolean) {
    this.arranging = on;
    this.g.callbacks.onToast(on ? "Modo decorar: acércate a un mueble para levantarlo. El imán lo arrima a paredes y vecinos." : "¡Qué bien quedó!", "good");
    audio.sfx("click");
    this.g.report.emitHud();
  }
  private changeFloor(to: HomeFloor) {
    if (!this.g.tent) return;
    home.from = this.homeFloor;
    this.g.trips.travel("tent", { ...this.g.tent, variant: to });
  }
  private askPaper() {
    const floor = this.homeFloor;
    if (floor === null) return;
    const now = home.papers.get(floor);
    this.askHome("Papel mural", `Para esta planta. Ahora: ${findPaper(now)?.label.toLowerCase() ?? "la pared de siempre"}.`, [
      ...PAPERS.filter((p) => home.rolls.has(p.id) && p.id !== now).map((p) => ({ id: `cabin:paper:${p.id}`, label: p.label })), ...(now ? [{ id: "cabin:paper:-", label: "La pared de siempre" }] : []), { id: "close", label: "Así está bien" },
    ]);
  }
  private askWindow(id: string) {
    const now = home.windows.get(id) ?? 0;
    this.askHome("Ventana", `Ahora: ${WINDOW_STYLES[now].toLowerCase()}. ¿Cómo la quieres?`, [...WINDOW_STYLES.map((name, i) => ({ id: `cabin:win:${id}:${i}`, label: name })).filter((_, i) => i !== now), { id: "close", label: "Así está bien" }]);
  }
  private dressWindow(id: string, style: string) {
    home.windows.set(id, Number(style) || 0);
    home.store();
    this.g.talk.closeScenarioDialogue();
    this.rebuildHome();
  }
  private openHomeBox(page = 0) {
    const { boxed } = home;
    const size = 6;
    const slice = boxed.slice(page * size, page * size + size);
    this.askHome("Caja de mudanza", boxed.length ? "¿Qué sacamos? Lo llevas en las manos: el imán lo arrima a la pared y a los demás muebles." : home.placed.length ? "Vacía: todo está puesto. Los vecinos venden más muebles por sus emblemas." : "Vacía, como la casa. Los vecinos venden muebles por sus emblemas: pregúntales.", [
      ...slice.map((d) => ({ id: `cabin:take:${d.id}`, label: home.spare(d.id) > 1 ? `${d.label} ×${home.spare(d.id)}` : d.label })),
      ...(boxed.length > size ? [{ id: `cabin:more:${(page + 1) * size < boxed.length ? page + 1 : 0}`, label: "Ver más" }] : []),
      ...(home.rolls.size ? [{ id: "cabin:papers", label: "Papel mural" }] : []),
      ...(home.placed.length ? [{ id: "cabin:arrange", label: this.arranging ? "Terminar de decorar" : "Decorar: mover muebles" }] : []),
      { id: "close", label: "Cerrar la caja" },
    ]);
  }
  /** Saca un mueble de la caja, o levanta uno ya puesto. */
  private liftPiece(piece: string, was: Placed | null = null) {
    const floor = this.homeFloor;
    const def = findDecor(piece);
    this.g.talk.closeScenarioDialogue();
    if (floor === null || !def || !was && home.spare(piece) < 1) return;
    this.clearGhost();
    if (was) { home.placed = home.placed.filter((p) => p !== was); this.rebuildHome(); }
    const p: Placed = { piece, floor, x: this.g.player.x, z: this.g.player.z, r: was?.r ?? 0 };
    const mesh = new THREE.Group();
    buildFurniture(this.g.builder, mesh, { id: `home-0-0-${piece}`, kind: def.kind, x: 0, z: 0, w: def.w, d: def.d, h: def.h, rot: 0, room: 0, burnable: false, variant: def.variant ?? 0 }, this.g.level.seed);
    mesh.rotation.y = p.r * Math.PI / 2;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(def.w + 0.1, def.d + 0.1), new THREE.MeshBasicMaterial({ color: 0x6fce6a, transparent: true, opacity: 0.45, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.05;
    mesh.add(pad);
    this.g.levelGroup.add(mesh);
    const grid = new DecorGrid(floor);
    this.g.levelGroup.add(grid.group);
    this.arranging = true;
    // Lo que ya estaba girado se respeta hasta que se acerque a otra pared.
    this.ghost = { p, was, mesh, pad, ok: false, free: true, grid, snapped: "" };
    this.moveGhost(1);
    this.g.promptChoice = null;
    audio.sfx("pickup");
    this.g.actionCooldown = 0.35;
    this.g.report.emitHud();
  }
  moveGhost(dt: number) {
    const { ghost } = this, { player } = this.g;
    if (!ghost) return;
    const { p, mesh } = ghost;
    const { w, d } = turned(p);
    const [sx, sz] = [Math.sin(player.facing), Math.cos(player.facing)];
    // Delante de quien lo lleva, con el borde a un paso.
    const reach = 0.5 + Math.min(w / 2 / Math.max(0.01, Math.abs(sx)), d / 2 / Math.max(0.01, Math.abs(sz)));
    const snap = magnet({ ...p, x: player.x + sx * reach, z: player.z + sz * reach }, home.placed, ghost.free, player);
    p.x = snap.x; p.z = snap.z; p.r = snap.r;
    ghost.ok = snap.ok;
    // Al echar a andar, el botón vuelve a ser «Dejar aquí».
    if (ghost.turnedAt && Math.hypot(player.x - ghost.turnedAt.x, player.z - ghost.turnedAt.z) > 0.35) { ghost.turnedAt = undefined; if (this.g.promptChoice === "home-ghost-turn") this.g.promptChoice = null; }
    // Un clic al engancharse a algo nuevo, no en cada paso.
    const hook = snap.guides.map((g) => `${g.axis}${g.at.toFixed(2)}`).join();
    if (hook !== ghost.snapped) { if (hook && dt < 1) { audio.sfx("click", 0.35); buzz(6); } ghost.snapped = hook; }
    const ease = 1 - Math.exp(-dt * 16), lift = 0.16 + Math.sin(performance.now() / 260) * 0.025;
    if (dt >= 1) { mesh.position.set(p.x, lift, p.z); mesh.rotation.y = p.r * Math.PI / 2; }
    mesh.position.x += (p.x - mesh.position.x) * ease; mesh.position.z += (p.z - mesh.position.z) * ease; mesh.position.y += (lift - mesh.position.y) * ease;
    mesh.rotation.y = this.g.angleLerp(mesh.rotation.y, p.r * Math.PI / 2, ease);
    ghost.pad.position.y = 0.055 - mesh.position.y;
    ghost.grid.update(snap, Math.max(w, d) / 2);
    (ghost.pad.material as THREE.MeshBasicMaterial).color.setHex(snap.ok ? 0x6fce6a : 0xe0503f);
  }
  turnGhost() {
    const { ghost } = this;
    if (!ghost) return;
    ghost.p.r = (ghost.p.r + 1) % 4;
    ghost.free = false;
    ghost.turnedAt = { x: this.g.player.x, z: this.g.player.z };
    audio.sfx("thud", 0.5);
    // Girar varias veces seguidas no obliga a volver a elegirlo.
    this.g.promptChoice = "home-ghost-turn";
    this.g.actionCooldown = 0.12;
  }
  private returnPiece() {
    const was = this.ghost?.was;
    if (!was) return;
    this.clearGhost();
    home.placed.push(was);
    this.rebuildHome();
    audio.sfx("thud");
  }
  private stowPiece() {
    this.clearGhost();
    home.store();
    audio.sfx("pickup");
    this.g.callbacks.onToast("Guardado en la caja de mudanza.", "good");
    this.g.report.emitHud();
  }
  private dropPiece() {
    const { ghost } = this;
    if (!ghost) return;
    if (!ghost.ok) { audio.sfx("thud", 0.6); this.g.callbacks.onToast("No cabe: choca con algo o tapa un paso (zonas naranjas).", "info"); return; }
    home.placed.push({ ...ghost.p });
    home.store();
    this.clearGhost();
    this.rebuildHome();
    audio.sfx("thud", 1);
    for (let i = 0; i < 10; i++) { const a = i * 0.63; this.g.puffs.spawn(ghost.p.x + Math.cos(a) * 0.5, 0.1, ghost.p.z + Math.sin(a) * 0.5, Math.cos(a), 0.5, Math.sin(a), 0.5, 0xe8d8b8, 0.16, 0.5, 0.3); }
  }
  private clearGhost() {
    const { ghost } = this;
    if (!ghost) return;
    this.ghost = null;
    ghost.grid.dispose();
    ghost.pad.geometry.dispose(); (ghost.pad.material as THREE.Material).dispose();
    ghost.mesh.removeFromParent();
  }
  /** Vuelve a montar la planta sin mover a nadie. */
  private rebuildHome() {
    if (this.homeFloor === null || !this.g.tent) return;
    const { x, z, facing } = this.g.player;
    this.g.trips.changePlace("tent", this.g.tent);
    Object.assign(this.g.player, { x, z, facing });
    this.g.camera3d.updateCamera(0, true);
    this.g.report.emitHud();
  }
}
